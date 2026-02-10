# Lookback

A voice-first daily work summarizer for professionals. Record what you did today, and AI turns it into clean bullet points for your next standup.

## Features

- **Voice or text input** - Record or type your daily updates
- **AI-powered** - Automatically extracts bullet points from your input
- **Three guided questions** - Walk through your day, to-dos, and highlights
- **Calendar view** - Browse past entries by date
- **Weekly/Monthly summaries** - Generate rollups from your daily entries
- **Export** - Copy to clipboard or download as text

## Tech Stack

- **Frontend**: Next.js, TypeScript, Tailwind CSS
- **Backend**: Python, FastAPI
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI Whisper (transcription) + GPT (processing)

## Setup

```bash
# Backend
cd backend
cp .env.example .env  # Add your API keys
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend
cd frontend
cp .env.local.example .env.local  # Add your config
npm install
npm run dev
```

## Demo Mode

Run the frontend without a backend to explore the UI:

```bash
cd frontend
npm run dev  # No .env.local needed
```

Open http://localhost:3000 and login with any email/password.
