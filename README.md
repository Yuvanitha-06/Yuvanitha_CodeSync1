# CodeSync — Real-Time Collaborative Coding Platform

A full-stack app: sign up with email verification, log in, get a "Welcome back!" or
"Welcome to CodeSync!" popup, pick from 10+ language workspaces, write code with syntax
highlighting + live hints, run/compile it, keep a daily coding streak, create/join a
room with a shareable code, collaborate in real time, and see how many people are online.
Everything (users, streaks, rooms, saved code) is stored in MongoDB.

```
Yuvan_training_project/
├── backend/     Node.js + Express + MongoDB (Mongoose) + Socket.io API
└── frontend/    Plain HTML/CSS/JS client (CodeMirror editor, no build step)
```

## 1. Backend setup

```
cd backend
npm install
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Where to get it |
|---|---|
| `MONGO_URI` | Create a free cluster at https://www.mongodb.com/cloud/atlas, click "Connect" → "Drivers" to copy the connection string. Or use a local Mongo: `mongodb://127.0.0.1:27017/codesync` |
| `JWT_SECRET` | Any long random string |
| `SMTP_*` / `EMAIL_FROM` | Gmail works: enable 2FA on the account, then create an "App Password" and use that as `SMTP_PASS` |
| `JUDGE0_*` | Sign up at https://rapidapi.com/judge0-official/api/judge0-ce (free tier), copy your RapidAPI key |

Then run it:

```
npm run dev
```

You should see:
```
MongoDB connected: <your-cluster-host>
CodeSync server running on port 5000
```

## 2. Frontend setup

The frontend is plain HTML/CSS/JS — no build tools needed. In VS Code:

1. Open the `frontend` folder.
2. Install the **Live Server** extension (if you don't have it).
3. Right-click `index.html` → **Open with Live Server**. It should open at `http://localhost:5500`.

`frontend/js/config.js` already points at `http://localhost:5000/api` (the backend) and
`http://localhost:5000` (the Socket.io server) — matching the backend's default `PORT=5000`
and `CLIENT_URL=http://localhost:5500`. If you change either port, update both places.

## 3. Using the app

1. Sign up → check your inbox for the 6-digit code → verify → you'll see the
   "Welcome to CodeSync!" popup.
2. Log out and log back in any time → you'll see "Welcome back!" instead.
3. Pick a language from the left sidebar (Java, C, C++, Python, JavaScript, SQL, HTML,
   CSS, React, Node.js), write code, hit **Run**.
   - C, C++, Java, Python, JavaScript/Node, SQL are compiled/executed via Judge0 and the
     output (and a record of the run) is saved to MongoDB.
   - HTML, CSS, React render instantly in the live preview panel in your browser.
4. Get one successful run in a day → your streak count goes up, stored per-user in MongoDB.
5. Click **Create room** to get a 6-character room code with a **Copy** button, or enter
   someone else's code under **Join** — edits, language switches, and run output sync
   between everyone in the room live via Socket.io.
6. The "online" pill in the top bar shows how many people currently have the app open.

## Notes / things you'll likely want to change

- Judge0's free RapidAPI tier has a request-per-day limit — fine for testing, upgrade
  for production traffic.
- `LANGUAGE_MAP` in `backend/utils/judge0.js` pins specific Judge0 language IDs; check
  https://ce.judge0.com for the current IDs if a language stops matching.
- The syntax "correction" while typing is CodeMirror's live syntax highlighting plus
  word/keyword autocomplete — for deeper linting (e.g. real compiler-level error
  squiggles) you'd wire up language servers per-language, which is a bigger addition.
