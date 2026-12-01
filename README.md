# Medora AI – Bilingual AI Medical Assistant & Personal Health Monitor

Medora AI is a privacy-first, bilingual (**Hindi, English & Hinglish**) AI Medical Assistant built with **Next.js, TypeScript, Tailwind CSS, Ollama (Llama 3), MongoDB, and Neural Voice Synthesis**.

---

## Core Modules

1. **AI Voice Medical Assistant (`/assistant`)**
   - Powered by locally running **Ollama (`llama3`)** with token-by-token streaming.
   - Two-way **Speech-to-Text (STT)** & **Neural Text-to-Speech (TTS)** supporting Hindi, English, and mixed Hinglish (`hi-IN-SwaraNeural` & `en-IN-NeerjaExpressiveNeural`, with offline macOS & browser fallback).
   - Supports voice interruption (barge-in) while AI is speaking.

2. **Automatic Health Tracking & Health Logs (`/health`)**
   - Automatically extracts symptoms, duration, frequency, explicit severity, medications with dosage, allergies, conditions, lifestyle notes, and vital signs (Blood Pressure, Pulse, Blood Glucose, Temperature, SpO2, Weight) directly from conversations.
   - Deduplicates recent turns while preserving historical records, and supports manual entry, editing/confirmation (`PATCH`), and deletion (`DELETE`).

3. **Health Analysis & Patterns (`/analytics`)**
   - Tracks recurring symptoms and severity changes over time (`improving` / `worsening` / `stable`).
   - Aggregates medication history, allergies, conditions, concerning clinical patterns, and follow-up suggestions.
   - Clearly distinguishes observational insights from medical diagnoses.

4. **User Authentication & Persistent Database**
   - NextAuth credentials authentication with `bcryptjs` password hashing and per-user `userId` data isolation in MongoDB.

5. **Emergency SOS (`/sos`)**
   - One-click native device dialer integration (`tel:112` default for India, configurable emergency number).

---

## Running Medora AI on a New System

Follow these steps to set up and run the project on another computer (macOS, Windows, or Linux).

### Step 1: Install Required Software

Make sure these 4 tools are installed on the new system:
1. **Git** — [git-scm.com](https://git-scm.com/)
2. **Node.js (v20+ LTS)** — [nodejs.org](https://nodejs.org/)
3. **Python (3.10+)** — [python.org](https://www.python.org/) (for Neural Hindi/English voice output)
4. **Ollama** — [ollama.com](https://ollama.com/) (for local Llama 3 inference)
5. **MongoDB** — Local MongoDB Community Server on port `27017` **or** a MongoDB Atlas connection string

---

### Step 2: Clone the Repository

```bash
git clone https://github.com/FaizanWritesCodes/MedoraAI.git
cd MedoraAI
```

---

### Step 3: Install Dependencies

```bash
# 1. Install Node.js & Next.js dependencies
npm install

# 2. Install Python Neural TTS package (for natural Hindi, Hinglish & English voice)
pip3 install edge-tts
```

---

### Step 4: Setup Ollama & Pull Models

Download **Llama 3.2 (3B)** for fast real-time voice conversations and **Llama 3 (8B)** for balanced mode:

```bash
ollama pull llama3.2:3b
ollama pull llama3
ollama serve
```

> **Note:** On macOS/Windows desktop Ollama, launching the Ollama app automatically starts the server on `http://127.0.0.1:11434`.

---

### Step 5: Start MongoDB

If using a local MongoDB instance on port `27017`:

```bash
mkdir -p .mongodb_data
mongod --dbpath ./.mongodb_data --port 27017
```

*(If you use MongoDB Atlas instead, skip this step and set your Atlas URI in `.env.local` below.)*

---

### Step 6: Create `.env.local`

Because `.env.local` is excluded from Git for security, create a `.env.local` file in the project root directory with the following variables:

```env
# MongoDB connection string (local or MongoDB Atlas)
MONGODB_URI="mongodb://127.0.0.1:27017/medora"

# NextAuth session encryption secret (replace with any strong random string)
AUTH_SECRET="change-this-to-a-strong-random-secret"

# Set to "true" to require login/registration, or "false" for local single-user demo mode
ENABLE_AUTH=false
```

---

### Step 7: Start the Application

```bash
npm run dev -- --port 3000
```

Open your browser (Google Chrome or Safari recommended for voice input) and visit:
- **Home:** `http://localhost:3000`
- **Dashboard:** `http://localhost:3000/dashboard`
- **AI Voice Assistant:** `http://localhost:3000/assistant`
- **Health Logs & Tracker:** `http://localhost:3000/health`
- **Health Analysis:** `http://localhost:3000/analytics`
- **Emergency SOS:** `http://localhost:3000/sos`

---

## Troubleshooting & Notes

- **Voice Recognition (STT):** Grant microphone permission in Chrome or Safari. Brave browser may block Web Speech recognition due to built-in privacy restrictions.
- **Voice Output (TTS):** Requires internet access for Microsoft Neural Voices (`edge-tts`). If offline, macOS automatically falls back to built-in `say` (`Lekha` / `Rishi`), and Windows/Linux fall back to browser `speechSynthesis`.
- **Database Persistence:** All health logs and user records persist in MongoDB independently of Ollama restarts. If the primary `MONGODB_URI` is unreachable, the app automatically attempts local fallback at `mongodb://127.0.0.1:27017/medora`.
- **Production Build:** Run `npm run build && npm run start` for production deployment.
