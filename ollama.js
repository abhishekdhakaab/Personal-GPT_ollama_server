const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const MODEL  = process.env.OLLAMA_MODEL || 'qwen3:0.6b';

async function ollamaChat({messages}){
    const res = await fetch(`${OLLAMA_BASE}/api/chat`,{
        method : 'POST',
        headers: { "Content-Type": "application/json" },

        body : JSON.stringify({
            model : MODEL,
            messages,
            stream : false
        })

    })
    if(!res.ok){
        const text = await res.text().catch(() => "");
        throw new Error(`Ollama /api/chat failed: ${res.status} ${text}`);

    }
    const data = await res.json();
    return data?.message?.content ?? "";


}


export async function generateAssistantReply({systemPrompt, chatSummary, recentMessages, userText, imageBase64List}){
    const messages =[];
    if (systemPrompt){
        messages.push({ role: "system", content: systemPrompt });


    }
    if (chatSummary && chatSummary.trim().length > 0) {

        messages.push({
            role:'system',
            content:`Conversation summary (memory). Use this as context:\n${chatSummary}`
    });
    };

    for (const m of (recentMessages || [])){
        if (m.role ==='user'){
            const msg = {role:'user',content:m.content};
            if(m.images?.length) msg.images = m.images;
            messages.push(msg);
        }
        
        
        else{
            messages.push({role:m.role, content:m.content})

    }
    }
    const userMsg = {role : 'user', content: userText || ""};
    if(imageBase64List?.length) userMsg.images = imageBase64List;
    messages.push(userMsg);
    const assistant = await ollamaChat({messages});
    return assistant;
    
        
}
export async function summarizeChat({systemPrompt, oldSummary, recentMessages}){
    const messages = [
        {role:'system', content: systemPrompt || "You are a helpful assistant."},
        {
            role:'system',
            content : 
                "You are updating a running conversation summary. " +
                "Keep it short, factual, and useful for future context. " +
                "Include: user preferences, decisions, important facts, and open tasks. " +
                "Do NOT include fluff. Aim for <= 1200 characters."

        },
    ];
    if (oldSummary && oldSummary.trim()){
        messages.push({
            role:'user',
            content: `Existing summary:\n${oldSummary}`

        })

    }
    const transcript = recentMessages
    .map(m => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

    messages.push({
        role:'user',
        content:`Update the summary based on the latest messages:\n\n${transcript}\n\nReturn ONLY the updated summary text.`
    })
    const updated = await ollamaChat({messages});
    return updated.trim();
}

