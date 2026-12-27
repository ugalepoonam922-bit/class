# ClassRescue

A web app for college timetable coordinators to handle teacher and room disruptions safely.

- **Gemini API** (`gemini-helium` via `@google/genai`, configurable via `GEMINI_MODEL`) ONLY parses the coordinator's message into JSON: `{ type, name, fromTime, toTime, needsClarification, question }`.
- **Deterministic plain TypeScript code** (`src/lib/scheduler.ts`) finds affected classes, enforces lab rules, checks for teacher/room/class double-bookings, proposes same-time replacements or approval-required period moves, remembers all earlier unavailability, repairs broken previous fixes, flags impossible cases without inventing teachers or rooms, and generates a WhatsApp-style student notice.
- **Demo Auth**: `/login` (`admin` / `admin123`, shown on screen) protects `/dashboard` and `/api/parse` with an HttpOnly HMAC-signed session cookie.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your server-side Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   SESSION_SECRET=replace-with-a-random-32-char-secret
   ```
3. Run unit tests:
   ```bash
   npm test
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000/login](http://localhost:3000/login).

## Deploy on Vercel

1. Push this repository to GitHub / GitLab / Bitbucket and import it into Vercel.
2. Add environment variables in Vercel Project Settings:
   - `GEMINI_API_KEY` (required, server-side only)
   - `SESSION_SECRET` (recommended, random 32+ character string)
   - `GEMINI_MODEL` (optional, defaults to `gemini-helium`)
3. Deploy — Next.js App Router and Edge middleware work out of the box.
