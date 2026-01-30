# Ollama Chat — a local ChatGPT-style app

I made this project because at some point we all wish we had a decent machine and could just run our **own Gemini / ChatGPT-like environment locally**.

Public AI models like Gemini and GPT are great, but they come with constraints — limits, filters, policies, usage caps, and the general feeling that you’re not really in control. I wanted something that feels like a normal app I can open and use anytime, but runs **entirely on my own machine**, with **my own rules**.

This project gives me a private, local AI environment where I can:
- create multiple chats (like ChatGPT)
- keep my chat history forever
- send text and images
- experiment freely without worrying about restrictions
- use it the same way I’d use any other app

Everything runs locally using Ollama.

---

## Screenshot

Add a screenshot of the app UI and name it `screenshot.png`.  
Place it in the project root (same folder as `server.js`).

![Screenshot](./screenshot.png)

---

## Tech stack

- **Node.js + Express** — backend API
- **Plain HTML + vanilla JavaScript** — frontend (no frameworks)
- **Ollama** — local AI model (multimodal)
- **SQLite** — persistent storage for chats, messages, and summaries

---

## Features

- ChatGPT-style UI
- Create and switch between multiple chats
- Text + image input (multimodal)
- Per-chat running summary stored in the database
- Chat history stored forever in SQLite
- Fully local & private (no cloud calls)

---

## Requirements

- **Node.js** (v18+ recommended)
- **Ollama** installed on your machine
- A **multimodal Ollama model** (example: `llava`)

---

## Setup

### 1) Install dependencies

```bash
npm install
```

### 2) Start Ollama

In a separate terminal:

```bash
ollama serve
```

Pull a model (example):

```bash
ollama pull llava
```

If you want to use a different model:

```bash
export OLLAMA_MODEL=llava
```

---

## Run the application

```bash
npm start
```

Open your browser and go to:

```
http://localhost:3000
```

---

## How it works (high level)

- The frontend sends text + images to the Node.js backend
- Images are converted to base64 and stored in SQLite
- Messages are sent to Ollama using its `/api/chat` endpoint
- Each chat has a running **summary** that gets updated automatically
- That summary is injected back into Ollama to preserve long-term context

---

## Data & persistence

- All data is stored locally in `data.sqlite`
- Chats, messages, images, and summaries are preserved across restarts
- No external services are used once Ollama is running

---

## Project structure

```
ollama-chat/
  server.js        # Express server
  db.js            # SQLite database logic
  ollama.js        # Ollama API wrapper
  data.sqlite      # Local database (created automatically)
  public/
    index.html     # UI layout
    styles.css     # UI styling
    app.js         # Frontend logic
```

---

## Why I built this

I wanted an AI assistant that feels like **my own app**, not a website I’m borrowing.  
This is about ownership, privacy, and freedom to experiment — all running on hardware I already have.

If you have a decent machine, there’s no reason not to run something like this locally.

---

## License

Do whatever you want with it.
