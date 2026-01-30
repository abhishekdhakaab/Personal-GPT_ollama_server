import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always create/open DB next to db.js (project folder)
const dbPath = path.join(__dirname, "data.sqlite");
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function initSchema() {
  const schema = [
    `
    CREATE TABLE IF NOT EXISTS chats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT 'New chat',
      summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user','assistant','system')),
      content TEXT NOT NULL,
      images_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
    );
    `,
    `
    CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
    `
  ];

  const tx = db.transaction(() => {
    for (const s of schema) db.exec(s);
  });

  tx();

  // Debug: prove schema exists
  const tables = db
    .prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`)
    .all()
    .map(r => r.name);

  console.log("SQLite DB path:", dbPath);
  console.log("SQLite tables:", tables.join(", ") || "(none)");
}

initSchema();

export function createChat(title='New chat'){
    const stmt = db.prepare(`INSERT INTO chats (title) VALUES (?)`);
    const info = stmt.run(title);
    return getChat(info.lastInsertRowid);
    
}
export function getChat(chatId) {
  const id = Number(chatId);
  if (!Number.isFinite(id)) return null;
  return db.prepare(`SELECT * FROM chats WHERE id = ?`).get(id);
}



export function listChats(){
    return db.prepare(`SELECT * FROM chats ORDER BY updated_at DESC`).all();
}
    
export function renameChat(chatId, title){
    
    db.prepare(`UPDATE chats SET title=?, updated_at = datetime('now') WHERE id=?`).run(title,chatId);
    return getChat(chatId);
}

export function updateChatSummary(chatId, summary) {
  db.prepare(
    `UPDATE chats SET summary = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(summary, chatId);
  return getChat(chatId);
}


export function touchChat(chatId){
    db.prepare(`UPDATE chats SET updated_at = datetime('now') WHERE id = ? `).run(chatId);
}
export function addMessage({ chatId, role, content, images = [] }) {
  const safeContent = (typeof content === "string") ? content : "";
  db.prepare(
    `INSERT INTO messages (chat_id, role, content, images_json)
     VALUES (?, ?, ?, ?)`
  ).run(chatId, role, safeContent, JSON.stringify(images));
  touchChat(chatId);
}

export function getMessages(chatId){
    const rows = db.prepare(`
        SELECT id, chat_id, role, content,images_json,created_at FROM messages WHERE chat_id =? ORDER BY id ASC`).all(chatId);
    return rows.map(r =>({
        ...r,
        images:JSON.parse(r.images_json || '[]')
    }));
}


export function getRecentMessages(chatId, limit = 12) {
  const rows = db.prepare(
    `SELECT id, chat_id, role, content, images_json, created_at
     FROM messages
     WHERE chat_id = ?
     ORDER BY id DESC
     LIMIT ?`
  ).all(chatId, limit);

  return rows.reverse().map(r => ({
    ...r,
    images: JSON.parse(r.images_json || "[]")
  }));
}

