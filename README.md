# InterviewIQ.AI

Practice interviews that talk back. An AI interviewer asks questions out loud, listens to your answers, asks follow-up
"why" questions, scores you, and helps you prepare with DSA plans, company-style rounds, a resume builder and a portfolio builder.

## Features

- **Interviews:** HR, Technical, DSA mock tests (explain + code + defend), and domain interviews (Machine Learning, Agentic AI, Generative AI, System Design and more). Quick mode or a full 1-hour interview with an overall timer.
- **Voice:** the AI speaks each question (ElevenLabs, with a free Edge voice as backup). You can answer by speaking (Whisper) or typing.
- **Scoring:** confidence, communication and correctness out of 10 for every answer, plus feedback and a report. DSA and domain questions get a follow-up question that is scored too.
- **Company rounds:** Amazon, Google, Microsoft and service-company style processes. Pass a round (6/10) to unlock the next: aptitude test, DSA, DP, behavioral.
- **DSA Sheets:** Starter / Core / Master sheets, plans of 30, 100, 180, 365 or custom days, pattern-wise study, daily targets, catch-up, spaced revision (3, 7, 21 days), notes. A problem counts as solved only after your explanation is checked.
- **Daily DSA challenge** with a practice streak.
- **Resume Builder** for a target role (shows missing skills separately), **Resume Tailor** for a job description, and a **Portfolio Builder** from your resume and GitHub.
- **Dashboard** with stats, recent scores, scheduled interviews, in-app reminders (bell icon), and an insights card that shows your strongest and weakest skill, your average by interview type, and the DSA patterns to practise.
- **Reports:** reopen the report of any past interview from History, see your answers, and download it as a PDF.
- **Settings:** choose a female or male AI interviewer (video and voice), set default role and experience, turn on browser alerts, connect GitHub, export all your data, or delete your account.

## Requirements

- Node.js 20 or newer (22 recommended)
- A MongoDB database (local or MongoDB Atlas)
- A Firebase project with Google sign-in enabled
- An OpenRouter API key

## Setup

```bash
# 1. Server
cd server
cp .env.example .env      # then fill in the values
npm install
npm run dev               # http://localhost:8000

# 2. Client (in a second terminal)
cd client/vite-project
cp .env.example .env      # then fill in the values
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173 and sign in with Google.

## Environment variables (server)

| Variable | Needed | What it does |
|---|---|---|
| `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` | yes | basic server settings |
| `FIREBASE_PROJECT_ID` | yes | verifies Google sign-in |
| `OPENROUTER_API_KEY` | yes | the AI that writes questions and scores answers |
| `GROQ_API_KEY` | for voice input | Whisper speech to text (free tier). Without it the mic is disabled. `OPENAI_API_KEY` also works |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | optional | a better AI voice. Create the key with the Text to Speech permission only, and set a credit limit |
| `TTS_PROVIDER` | optional | `auto` (default) or `edge` to always use the free voice |
| `GITHUB_TOKEN` | optional | raises GitHub's 60 requests/hour limit |
| `APP_TIMEZONE` | optional | when a "day" starts for streaks and reminders (default `Asia/Kolkata`) |
| `CREDITS_ENABLED` | optional | `false` while testing. `true` charges credits per interview |

Client: `VITE_FIREBASE_APIKEY` (required), `VITE_SERVER_URL` (optional).

## Good to know

- **Voice fallbacks:** if ElevenLabs fails or runs out of credits the free Edge voice takes over, and ElevenLabs is paused for an hour. The free Edge voice uses an unofficial route, so it could stop working one day.
- **Code is not run.** The AI reads your explanation and code and scores them. It is practice for explaining, not a test-case judge.
- **Questions are AI-written.** Company rounds follow the typical shape of each process. They are not real company questions.
- **Reminders are in-app only.** They show in the bell, and as browser pop-ups while the site is open in a tab if you turn on browser alerts. Email or phone push reminders need extra services.
- **Rate limits:** the endpoints that call AI or voice services are limited per user (for example 15 interview starts and 200 voice requests per 10 minutes), so one user cannot use up your credits. The counts are kept in the server's memory, which suits a single server.
- **Privacy:** resume PDFs are read and deleted. Voice recordings are held in memory only and sent to the speech service. Resume text is stored with your interviews.
- **Keep secrets private.** Never commit `.env`. Create a new key if one is ever exposed.

## Project structure

```
server/   Express + MongoDB API (controller/, route/, models/, services/, config/, data/)
client/vite-project/   React app (src/pages, src/components, src/utils)
```
