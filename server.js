import express from 'express';
import multer from 'multer';
import path from 'path';
import {fileURLToPath} from 'url'

import {
  createChat,
  listChats,
  getChat,
  renameChat,
  addMessage,
  getMessages,
  getRecentMessages,
  updateChatSummary
} from "./db.js";

import { generateAssistantReply, summarizeChat } from "./ollama.js";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename)
const app = express();

const upload = multer({storage:multer.memoryStorage()})

app.use(express.json({ limit: "25mb" }));

app.use(express.static(path.join(__dirname,'public')))

const SYSTEM_PROMPT = process.env.SYSTEM_PROMPT || "you are a helpful agent you are polite and concise and correct in your answer";

app.get('/api/chats',(req,res)=>{
    res.json(listChats())
})

app.post('/api/chats',(req,res)=>{
    const title = (req.body?.title || "New chat").toString();

    const chat = createChat(title);
    res.json(chat);
})


app.get("/api/chats/:id", (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid chat id" });

  const chat = getChat(id);
  if (!chat) return res.status(404).json({ error: "Chat not found" });

  const messages = getMessages(id);
  res.json({ chat, messages });
});


app.patch('/api/chats/:id', (req,res)=>{
    const id = Number(req.params.id);
    const chat = getChat(id);
    if(!chat) return res.status(404).json({error:'Chat not found.'});
    const title = (req.body?.title || "").toString().trim();
    if (!title) return res.status(400).json({error:'Title Required'});
    res.json(renameChat(id,title));
})

// Send message (supports text + multiple images)
app.post('/api/chats/:id/message', upload.array('images',8), async (req,res)=>{
    try{
        const chatId = Number(req.params.id);
        if (!Number.isFinite(chatId)) return res.status(400).json({ error: "Invalid chat id" });

        const chat = getChat(chatId);
        if(!chat) return res.status(404).json({error:'Chat not found'});
        const files = req.files || [];
        const imageBase64List = files.map(f => f.buffer.toString("base64"));

        const textRaw = req.body?.text;
        const text = (typeof textRaw === "string" ? textRaw : "").trim();
        const userContent = text.length > 0 ? text : (imageBase64List.length ? "[image]" : "");

        addMessage({
        chatId,
        role: "user",
        content: userContent,
        images: imageBase64List
        });
        const recent = getRecentMessages(chatId,12);
        const assistantText = await generateAssistantReply({
            systemPrompt: SYSTEM_PROMPT,
            chatSummary: chat.summary,
            recentMessages: recent,
            userText : text,
            imageBase64List
        })
        addMessage({
            chatId,
            role:"assistant",
            content:assistantText,
            images:[]
        })
        const recentForSummary = getRecentMessages(chatId,16);
        const newSummary = await summarizeChat({
            systemPrompt: SYSTEM_PROMPT,
            oldSummary : chat.summary,
            recentMessages:recentForSummary
        });
        updateChatSummary(chatId, newSummary);

        const currentChat = getChat(chatId);
        if (currentChat.title === "New chat") {

            const autoTitle = (text || "New chat").slice(0, 40).trim() || "New chat";

            renameChat(chatId, autoTitle);
        }
        res.json({
            assistant: assistantText,
            summary:newSummary
        });


        
    }
    catch(err){
        console.log(err);
        res.status(500).json({error:err?.message || "Server Error"});
    }
});

const PORT = process.env.PORT || 3000
app.listen(PORT ,() =>{
      console.log(`Web app running: http://localhost:${PORT}`);
  console.log(`Using Ollama model: ${process.env.OLLAMA_MODEL || "llava"}`);
})