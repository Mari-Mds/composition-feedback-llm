# Composition Feedback: AI-Powered CEFR Evaluator

![Composition Feedback demo](composition-feedback.gif)

A tool for English teachers to evaluate student compositions against the Common European Framework of Reference (A1-C2). Paste a composition, pick the expected level, and get structured feedback ready to share with the student.

Built to explore prompt engineering, structured LLM output, and a lightweight full-stack Docker setup.

---

## What it does

The evaluator reads the composition and produces:

- **Level alignment:** whether the writing actually matches the expected CEFR level, with a plain-language justification
- **Motivational feedback:** specific encouragement grounded in what the student genuinely did well
- **Strengths:** concrete things to keep doing
- **Corrections:** every mistake flagged with the original phrase, the fix, the error type (grammar / spelling / word choice / ...), and a didactic explanation the student can learn from
- **Areas to improve:** level-appropriate next steps, not generic advice
- **Suggested rewrite:** a fully corrected version that keeps the student's own voice

---

## Tech stack

| Layer | What |
|---|---|
| Frontend | Vanilla HTML / CSS / JS, served by nginx |
| Backend | Python, FastAPI, httpx |
| LLM | Any model via [OpenRouter](https://openrouter.ai) |
| Infrastructure | Docker Compose, no local installs needed |

The backend sends a carefully engineered system prompt to the LLM and enforces a strict JSON output schema. The frontend renders that JSON into a readable, sectioned report.

---

## Running it locally

```bash
git clone <this-repo>
cd composition-feedback-llm

cp .env.example .env
# Fill in OPENROUTER_API_KEY and OPENROUTER_MODEL in .env

docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080), click **Load example** to see a seeded B1 composition, then hit **Evaluate**.