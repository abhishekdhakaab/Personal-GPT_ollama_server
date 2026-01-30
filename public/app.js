let currentChatId = null;

const chatListEl = document.getElementById("chatList");
const messagesEl = document.getElementById("messages");
const chatTitleEl = document.getElementById("chatTitle");
const statusBadge = document.getElementById("statusBadge");

const emptyStateEl = document.getElementById("emptyState");
const emptyNewChatBtn = document.getElementById("emptyNewChatBtn");

const newChatBtn = document.getElementById("newChatBtn");
const renameBtn = document.getElementById("renameBtn");

const composer = document.getElementById("composer");
const textEl = document.getElementById("text");
const imagesEl = document.getElementById("images");
const sendBtn = document.getElementById("sendBtn");
const fileChipText = document.getElementById("fileChipText");
const charCountEl = document.getElementById("charCount");


const sidebar = document.getElementById("sidebar");
const openSidebarBtn = document.getElementById("openSidebarBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");


function escapeHtml(s) {
  return (s || "").toString().replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[c]));
}

function nowTime() {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function setStatus(text, tone = "ghost") {
  statusBadge.textContent = text;
  statusBadge.className = `badge ${tone === "ghost" ? "ghost" : ""}`.trim();
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function clearMessages() {


  messagesEl.innerHTML = "";
  if (emptyStateEl) messagesEl.appendChild(emptyStateEl);
}

function showEmptyState(show) {
  if (!emptyStateEl) return;
  emptyStateEl.style.display = show ? "grid" : "none";
}

function renderMessage({ role, content, created_at }, opts = {}) {
  const row = document.createElement("div");
  row.className = "msgRow";

  const avatar = document.createElement("div");
  avatar.className = `avatar ${role}`;
  avatar.textContent = role === "user" ? "🙂" : role === "assistant" ? "✨" : "⚙";

  const bubble = document.createElement("div");
  bubble.className = `bubble ${role}`;

  const header = document.createElement("div");
  header.className = "bubbleHeader";

  const roleEl = document.createElement("div");
  roleEl.className = "role";
  roleEl.textContent = role;

  const timeEl = document.createElement("div");
  timeEl.className = "time";
  timeEl.textContent = created_at ? new Date(created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : nowTime();

  header.appendChild(roleEl);
  header.appendChild(timeEl);

  const body = document.createElement("div");
  body.className = "contentText";
  body.innerHTML = escapeHtml(content || "");

  bubble.appendChild(header);
  bubble.appendChild(body);



  if (role === "user") {
    row.appendChild(bubble);
    row.appendChild(avatar);
  } else {
    row.appendChild(avatar);
    row.appendChild(bubble);
  }

  messagesEl.appendChild(row);

  if (!opts.noScroll) scrollToBottom();
  showEmptyState(false);
  return row;
}

function renderTyping() {
  const row = document.createElement("div");
  row.className = "msgRow";
  row.id = "typingRow";

  const avatar = document.createElement("div");
  avatar.className = "avatar assistant";
  avatar.textContent = "✨";

  const bubble = document.createElement("div");
  bubble.className = "bubble assistant";

  const header = document.createElement("div");
  header.className = "bubbleHeader";
  header.innerHTML = `<div class="role">assistant</div><div class="time">${nowTime()}</div>`;

  const body = document.createElement("div");
  body.className = "contentText";
  body.innerHTML = `<span class="typing">Thinking <span class="dots"><span></span><span></span><span></span></span></span>`;

  bubble.appendChild(header);
  bubble.appendChild(body);

  row.appendChild(avatar);
  row.appendChild(bubble);
  messagesEl.appendChild(row);
  scrollToBottom();
  showEmptyState(false);
}

function removeTyping() {
  const el = document.getElementById("typingRow");

  if (el) el.remove();
}


async function api(path, options) {
  const res = await fetch(path, options);


  if (!res.ok) {
    const text = await res.text().catch(() => "");

    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}


async function loadChats() {
  const chats = await api("/api/chats");
  chatListEl.innerHTML = "";

  chats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "chatItem";

    if (chat.id === currentChatId) item.classList.add("active");

    const title = document.createElement("div");
    title.className = "chatItemTitle";
    title.textContent = chat.title || "Untitled";

    const meta = document.createElement("div");
    meta.className = "chatItemMeta";
    meta.textContent = (chat.summary || "").slice(0, 70) || "No summary yet";

    item.appendChild(title);


    item.appendChild(meta);

    item.onclick = async () => {
      await openChat(chat.id);
      closeSidebar(); 
    };

    chatListEl.appendChild(item);
  });
}

async function openChat(chatId) {
  const data = await api(`/api/chats/${chatId}`);
  currentChatId = chatId;

  chatTitleEl.textContent = data.chat.title || "Untitled";
  clearMessages();

  if (!data.messages || data.messages.length === 0) {
    showEmptyState(true);

  } else {
    showEmptyState(false);
    data.messages.forEach(m => renderMessage(m, { noScroll: true }));
    scrollToBottom();
  }

  await loadChats();
  setStatus("Ready", "ghost");
}

async function createNewChat() {
  const chat = await api("/api/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "New chat" })
  });
  await loadChats();
  await openChat(chat.id);
}

async function renameCurrentChat() {
  if (!currentChatId) return alert("Select a chat first.");
  const currentTitle = chatTitleEl.textContent || "New chat";
  const next = prompt("Rename chat:", currentTitle);

  if (!next || !next.trim()) return;


  await api(`/api/chats/${currentChatId}`, {
    method: "PATCH",

    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: next.trim() })
  });

  await openChat(currentChatId);
}


function autosizeTextarea() {
  textEl.style.height = "auto";
  textEl.style.height = Math.min(textEl.scrollHeight, 180) + "px";
}

textEl.addEventListener("input", () => {
  autosizeTextarea();
  charCountEl.textContent = textEl.value.length ? `${textEl.value.length} chars` : "";
});


textEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {

    e.preventDefault();
    composer.requestSubmit();
  }
});



composer.addEventListener("dragover", (e) => {
  e.preventDefault();


});
composer.addEventListener("drop", (e) => {
  e.preventDefault();
  const files = Array.from(e.dataTransfer.files || []).filter(f => f.type.startsWith("image/"));
  if (!files.length) return;


  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  
  imagesEl.files = dt.files;
  updateFileChip();
});

imagesEl.addEventListener("change", updateFileChip);

function updateFileChip() {
  const n = imagesEl.files?.length || 0;
  fileChipText.textContent = n ? `${n} image${n === 1 ? "" : "s"} selected` : "Add images";
}


function openSidebar() { sidebar.classList.add("open"); }



function closeSidebar() { sidebar.classList.remove("open"); }

openSidebarBtn?.addEventListener("click", openSidebar);
closeSidebarBtn?.addEventListener("click", closeSidebar);


newChatBtn.onclick = createNewChat;
emptyNewChatBtn.onclick = createNewChat;
renameBtn.onclick = renameCurrentChat;

composer.onsubmit = async (e) => {
  e.preventDefault();
  if (!currentChatId) return alert("Create or select a chat first.");

  const text = textEl.value.trim();
  const files = Array.from(imagesEl.files || []);
  if (!text && files.length === 0) return;


  renderMessage({ role: "user", content: text || "(image)", created_at: new Date().toISOString() });
  renderTyping();




  sendBtn.disabled = true;
  setStatus("Thinking…", "ghost");

  try {
    const fd = new FormData();


    fd.append("text", text);
    files.forEach(f => fd.append("images", f));

    const result = await api(`/api/chats/${currentChatId}/message`, {
      method: "POST",
      body: fd
    });

    removeTyping();
    renderMessage({ role: "assistant", content: result.assistant, created_at: new Date().toISOString() });


    textEl.value = "";
    imagesEl.value = "";
    updateFileChip();
    autosizeTextarea();

    setStatus("Ready", "ghost");


    await openChat(currentChatId);
  } catch (err) {
    removeTyping();
    setStatus("Error", "ghost");
    alert(err.message || "Error");
  } finally {
    sendBtn.disabled = false;
  }
};


(async function init() {
  updateFileChip();
  autosizeTextarea();
  setStatus("Ready", "ghost");
  await loadChats();
  showEmptyState(true);
})();
