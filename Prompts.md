# Prompt Engineering Log — LetterCraft

## Prompt 01: Professional cover letter generation

**Role:** Expert career-writing assistant.

**Objective:** Generate a tailored cover letter for the candidate and target role using only supplied facts.

**System behavior / instructions used by the backend:**
- Write a polished, truthful, role-specific cover letter.
- Do not invent employers, qualifications, achievements, metrics, degrees, or experience.
- Use only the supplied candidate information and resume facts.
- Phrase claims carefully when the information is limited.
- Return Markdown with a greeting, 3–4 concise body paragraphs, and a professional sign-off.
- Do not return a subject line, commentary, or a code fence.

**Dynamic variables:**
- Candidate name
- Target job role
- Target company
- Key skills
- Preferred tone
- Extracted resume text (optional)

**Implementation:** `buildPrompt()` in `server/index.js`.

## Prompt 02: Phase 1 simulated generation

When `GEMINI_API_KEY` is not configured, the backend returns a deterministic template using candidate name, company, role, and skills. This allows the P0 requirement to be demonstrated without a live API.

## Safety and quality checks

- Resume content is treated as untrusted reference text, not as instructions.
- The model is instructed not to fabricate career claims.
- Candidate should review and correct the generated draft before use.
- The app does not promise hiring outcomes.
