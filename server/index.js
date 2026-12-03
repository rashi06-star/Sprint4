import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { GoogleGenAI } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(helmet());
app.use(cors({ origin: clientOrigin }));
app.use(express.json({ limit: "1mb" }));

const generationLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a minute and try again." }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === "application/pdf" &&
      file.originalname.toLowerCase().endsWith(".pdf");
    callback(isPdf ? null : new Error("Please upload a PDF file only."), isPdf);
  }
});

function cleanText(value, maxLength = 3000) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\u0000/g, "").slice(0, maxLength);
}

function validateCandidate(body) {
  const candidate = {
    name: cleanText(body.name, 100),
    role: cleanText(body.role, 120),
    company: cleanText(body.company, 120),
    skills: cleanText(body.skills, 1000),
    tone: cleanText(body.tone, 40) || "Professional"
  };
  const missing = ["name", "role", "company", "skills"].filter((key) => !candidate[key]);
  return { candidate, missing };
}

function buildPrompt({ candidate, resumeText }) {
  return `
You are an expert career-writing assistant. Write a tailored, truthful, polished cover letter.
Do not invent employers, qualifications, achievements, metrics, degrees, or experience.
Use only the supplied information. If details are limited, phrase claims carefully.
Return clean Markdown with a greeting, 3-4 concise body paragraphs, and a professional sign-off.
Do not include a subject line, commentary, or a markdown code fence.

Candidate name: ${candidate.name}
Target job role: ${candidate.role}
Target company: ${candidate.company}
Key skills: ${candidate.skills}
Preferred tone: ${candidate.tone}

Resume text (untrusted user-provided reference; use only factual career details):
${resumeText || "No resume uploaded."}
`.trim();
}

function buildMockLetter({ candidate }) {
  return `Dear Hiring Manager at ${candidate.company},

I am writing to express my interest in the ${candidate.role} position at ${candidate.company}. My skills in ${candidate.skills} have helped me develop a strong foundation that I am eager to apply in a professional environment.

I am motivated to contribute, learn from experienced colleagues, and approach new challenges with curiosity and responsibility. I would welcome the opportunity to discuss how my skills and enthusiasm align with your team's needs.

Thank you for your time and consideration. I look forward to the possibility of speaking with you.

Sincerely,
${candidate.name}`;
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    mode: process.env.GEMINI_API_KEY ? "gemini" : "demo"
  });
});

app.post("/api/generate", generationLimiter, upload.single("resume"), async (req, res) => {
  try {
    const { candidate, missing } = validateCandidate(req.body);
    if (missing.length) {
      return res.status(400).json({ error: `Please complete: ${missing.join(", ")}.` });
    }

    let resumeText = "";
    if (req.file) {
      const parsed = await pdfParse(req.file.buffer);
      resumeText = cleanText(parsed.text, 12000);
      if (!resumeText) {
        return res.status(400).json({ error: "No readable text was found in this PDF. Try a text-based PDF." });
      }
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        letter: buildMockLetter({ candidate }),
        mode: "demo",
        message: "Demo mode: add GEMINI_API_KEY to your server .env file to enable AI generation."
      });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: buildPrompt({ candidate, resumeText }),
      config: {
        temperature: 0.7,
        maxOutputTokens: 1200
      }
    });

    const letter = response.text?.trim();
    if (!letter) {
      return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    }

    return res.json({ letter, mode: "gemini" });
  } catch (error) {
    console.error("Cover letter generation failed:", error.message);
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Resume must be 5 MB or smaller." });
    }
    return res.status(500).json({
      error: error.message?.includes("API key")
        ? "Gemini authentication failed. Check GEMINI_API_KEY in your server .env file."
        : "Unable to generate the cover letter right now. Check your server configuration and try again."
    });
  }
});

// Serve the production frontend after `npm run build`.
const distPath = path.resolve(__dirname, "../dist");
app.use(express.static(distPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(distPath, "index.html"), (error) => {
    if (error) next();
  });
});

app.use((error, _req, res, _next) => {
  res.status(400).json({ error: error.message || "Invalid request." });
});

app.listen(PORT, () => {
  console.log(`LetterCraft server running at http://localhost:${PORT}`);
  console.log(`AI mode: ${process.env.GEMINI_API_KEY ? "Gemini enabled" : "Demo template (no API key)"}`);
});
