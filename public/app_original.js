let currentChatId = null;
const chatListEl = document.getElementById('chatList');

const messagesEl = document.getElementById("messages");
const chatTitleEl = document.getElementById("chatTitle");

const newChatBtn = document.getElementById("newChatBtn");
const composer = document.getElementById("composer");
const textEl = document.getElementById("text");
const imagesEl = document.getElementById("images");
const sendBtn = document.getElementById("sendBtn");


function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[c]));
}



function renderMessage({role,content}){
    const div = document.createElement('div');
    div.className = `msg ${role}`
    div.innerHTML = `<div class='role'>${escapeHtml(role)}</div>
                    <div class='content'>${escapeHtml(content|| "")}</div>`;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;


}

function clearMessages(){
    messagesEl.innerHTML="";
}

async function api(path,options){
    const res = await fetch (path,options);
    if(!res.ok){
        const text = await res.text().catch(()=>"");
        throw new Error(text || `HTTP ${res.status}`);

    }
    return res.json();
}


async function loadChats(){
    const chats = await api('/api/chats');
    chatListEl.innerHTML = "";

    chats.forEach(chat=>{
        const item = document.createElement('div');
        item.classList.add("chatItem");

        item.textContent = chat.title;
        item.onclick = () => openChat(chat.id);
        if (chat.id==currentChatId) item.classList.add('active');
        chatListEl.appendChild(item);
    });

}

async function openChat(chatId){
    const data = await api(`/api/chats/${chatId}`);
    currentChatId = chatId;
    chatTitleEl.textContent = data.chat.title;
    clearMessages();
    data.messages.forEach(m => renderMessage(m));

    await loadChats();
}

newChatBtn.onclick = async () => {
  const chat = await api("/api/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "New chat" })
  });
  await loadChats();
  await openChat(chat.id);
};

composer.onsubmit = async (e) => {
  e.preventDefault();
  if (!currentChatId) return alert("Create or select a chat first.");

  const text = textEl.value.trim();
  const files = Array.from(imagesEl.files || []);

  if (!text && files.length === 0) return;

  // show user message immediately
  renderMessage({ role: "user", content: text || "(image)" });

  // disable UI
  sendBtn.disabled = true;

  try {
    const fd = new FormData();
    fd.append("text", text);
    files.forEach(f => fd.append("images", f));

    const result = await api(`/api/chats/${currentChatId}/message`, {
      method: "POST",
      body: fd
    });

    renderMessage({ role: "assistant", content: result.assistant });

    // reset inputs
    textEl.value = "";
    imagesEl.value = "";

    // refresh chat title if auto-titled
    await openChat(currentChatId);
  } catch (err) {
    alert(err.message || "Error");
  } finally {
    sendBtn.disabled = false;
  }
};

// initial load
loadChats().catch(console.error);

