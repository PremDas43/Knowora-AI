# Knowora AI

Turn company knowledge into a public chatbot that answers **only** from that knowledge.

Next.js (App Router) · MongoDB (Mongoose) · Gemini · TanStack Query + Axios · cookie based auth · Nodemailer OTP

## Quick start

```bash
pnpm install
# edit .env.local (demo values are already there, replace them)
pnpm dev
pnpm typecheck   # recommended once after installing
```

Replace these values in `.env.local`:

| Variable | What to put |
| --- | --- |
| `MONGODB_URI` | Your MongoDB / Atlas connection string |
| `GEMINI_API_KEY` | Key from https://aistudio.google.com/apikey |
| `AUTH_SECRET` | 32+ random characters (`openssl rand -base64 48`) |
| `SMTP_*` | Your SMTP account. Leave `SMTP_HOST` empty in development and OTP codes are printed in the terminal |
| `CONTACT_TO_EMAIL` | Inbox for the landing page contact form |

## How it works

**Auth.** Register -> OTP email (Nodemailer) -> verify -> logged in. Passwords use bcrypt. The OTP is stored as an HMAC, expires in 10 minutes, allows 5 attempts and has a 60 second resend cooldown. Sessions are a signed JWT in an `httpOnly` cookie plus a `Session` row in MongoDB, so logout and password reset really revoke access. Forgot password also uses an emailed OTP. The browser calls the API with Axios and `withCredentials: true`. Server components use `fetch` (`lib/server/server-fetch.ts`).

**Route protection (`proxy.ts`).** Signed out visitors cannot open `/dashboard/*`. Signed in users are redirected away from `/login`, `/register`, `/verify-otp`, `/forgot-password` and `/reset-password`. The dashboard layout also confirms the session still exists in the database.

**RAG pipeline.**
1. Knowledge text or an uploaded PDF / DOCX / TXT / MD is read **in memory** (the file is never saved).
2. Text is split into overlapping chunks (`lib/rag/chunker.ts`).
3. Gemini embeds each chunk (`gemini-embedding-001`, 768 dims) and only chunks + vectors go to MongoDB.
4. A visitor question is embedded and the closest chunks are retrieved. Anything under `RAG_MIN_SCORE` is dropped.
5. If nothing relevant is found, a fixed "I couldn't find that" reply is returned **without calling the model**.
6. Otherwise Gemini gets a strict prompt: answer only from the context, say `NOT_FOUND` otherwise, ignore instructions hidden in the context or message. A `NOT_FOUND` answer is replaced with the friendly fallback and logged as an unanswered question, which the dashboard shows as knowledge gaps.

Answers stream as NDJSON and the browser reveals them with a smooth typewriter effect (`components/chat/use-chat-stream.ts`). Streaming uses `fetch` because Axios cannot stream in browsers.

**Logo.** Uploaded with `multipart/form-data`, resized and converted to WebP with `sharp`, and shrunk until the whole base64 data URL is under 10 KB. It is saved on the user document. The public chat header shows the logo, or the company name if there is none, linking to the company website.

## Scaling vector search

By default similarity is computed in Node for the company's own chunks, which works on any MongoDB. For large knowledge bases create an Atlas Vector Search index on the `chunks` collection and set `MONGODB_VECTOR_INDEX` to its name:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" },
    { "type": "filter", "path": "userId" }
  ]
}
```

## Notes

- Rate limiting is in memory (one server). Use Redis if you run several instances.
- Models are configurable with `GEMINI_CHAT_MODEL` and `GEMINI_EMBEDDING_MODEL`. Changing the embedding model requires re-adding knowledge.
