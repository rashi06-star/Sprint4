# LetterCraft — AI Cover Letter Generator

A full-stack SaaS-style cover letter generator built with React, Vite, Node.js, Express, and Google Gemini.

## Features

- Candidate name, job role, target company, skills, and tone form
- Phase 1 fallback template works without an API key
- Gemini-powered generation through a **server-side** API route
- Optional PDF resume upload and text extraction
- Markdown output rendered as readable paragraphs
- Copy-to-clipboard and reset actions
- Loading, validation, error, and success states
- Helmet security headers, CORS allowlist, request rate limiting, upload size/type validation
- `.env` is excluded from Git

## Requirements

- Node.js 20 or newer
- npm
- A Gemini API key for AI mode (optional; demo mode works without it)

## Run locally

1. Extract this project folder.
2. Open a terminal in the project directory.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create your local environment file:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS/Linux**
   ```bash
   cp .env.example .env
   ```

5. Open `.env` and set your own key:

   ```env
   GEMINI_API_KEY=your_private_key_here
   GEMINI_MODEL=gemini-3.8-flash
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   ```

   Leave `GEMINI_API_KEY` blank to use the working demo-template mode.

6. Start frontend and backend together:

   ```bash
   npm run dev
   ```

7. Open http://localhost:5173

## Production build

```bash
npm run build
npm start
```

The Express server serves the generated `dist` frontend and `/api` endpoints. Set `CLIENT_ORIGIN` to the deployed frontend origin if frontend and backend are hosted separately; configure the host's environment variables in its secret manager.

## API

### `GET /api/health`

Returns server status and whether Gemini is configured. Does not reveal the key.

### `POST /api/generate`

Accepts `multipart/form-data` fields:

- `name` (required)
- `role` (required)
- `company` (required)
- `skills` (required)
- `tone` (optional)
- `resume` (optional PDF, max 5 MB)

Returns `{ letter, mode }`, where `mode` is `gemini` or `demo`.

## Security notes

- Never put the Gemini key in React code, `VITE_*` variables, source control, screenshots, or `Prompts.md`.
- The key is read only by the Node server from `process.env.GEMINI_API_KEY`.
- `.gitignore` excludes `.env` and other `.env.*` files while allowing `.env.example`.
- Resume PDFs are held in memory for the request and are not written to disk or retained by this app.
- Do not upload confidential or sensitive documents to a demo deployment.
- Add authentication, durable abuse prevention, privacy disclosures, and a production file-scanning strategy before exposing this publicly.

## Troubleshooting

- **Demo mode shown:** add a valid key to `.env`, save, and restart the server.
- **Gemini error:** verify key access, API availability, quota, and `GEMINI_MODEL` in Google AI Studio.
- **PDF has no readable text:** the parser supports text-based PDFs; scanned-image PDFs need OCR, which is not included.
- **Port in use:** change `PORT` in `.env` and update the Vite proxy in `vite.config.js` if needed.

## Suggested QA checklist

- [ ] Required fields block empty submissions.
- [ ] Demo mode generates a letter with no key configured.
- [ ] Gemini mode works with a valid server-side key.
- [ ] Loading state appears during generation.
- [ ] Copy button copies the generated letter.
- [ ] Non-PDF uploads are rejected.
- [ ] PDFs larger than 5 MB are rejected.
- [ ] Text-based PDF content influences the generated letter.
- [ ] `.env` is not staged or committed.
- [ ] Production build completes successfully.

## License

Educational project starter. Review dependency licenses before commercial distribution.
# Sprint4
