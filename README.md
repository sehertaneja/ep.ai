# Zio Report Generator

A small web app to turn an **iRhythm Zio Monitor Final Report** (PDF) into a
formatted summary report. Upload a PDF, pick a canned prompt from the dropdown
(**Summary Report** / **Other Report**) or type your own free-text prompt, and
an LLM generates the output.

By default it uses **OpenAI** (`gpt-4o`). You can switch to **Gemini** by setting
`LLM_PROVIDER=gemini` in your `.env` — no code changes needed.

## How it works

1. You upload a Zio Monitor PDF.
2. You pick a report type from the dropdown (this fills an **editable** prompt
   box) or type your own prompt.
3. The PDF + prompt are sent to Gemini, which returns the structured report and
   3-sentence summary.

The canned prompt (see `prompts.py`) is engineered with the exact output
template and a worked example, so **any similar Zio report produces the same
output format**.

## Run it locally

Requires Python 3.10+.

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Set your API key
cp .env.example .env
#   then edit .env and paste your OpenAI key (get one at
#   https://platform.openai.com/api-keys)

# 3. Start the app
python app.py
```

Open http://localhost:5000 in your browser.

## Sending it to someone else

The easiest option for a non-technical user is to **deploy it to a free host and
share the URL** — they just open the link, upload a PDF, and click Generate. The
API key lives on the server, so they never have to configure anything.

This repo is deployment-ready (see `Procfile`). Good free hosts:

- **Render** (https://render.com): New Web Service → connect repo → set
  `GEMINI_API_KEY` env var → deploy.
- **Google Cloud Run** / **Railway**: similar; run with the `Procfile`.

## ⚠️ Privacy / PHI note

These reports contain **protected health information (PHI)**. Sending them to a
third-party API (OpenAI or Gemini) and hosting them online has privacy and HIPAA
implications. For testing, use anonymized/sample PDFs. Before using real patient
data, review a privacy-safe setup (e.g. a HIPAA-eligible cloud / BAA, or a
local-only deployment).

## Configuration

Environment variables:

| Variable         | Default             | Purpose                              |
| ---------------- | ------------------- | ------------------------------------ |
| `LLM_PROVIDER`   | `openai`            | `openai` or `gemini`                 |
| `OPENAI_API_KEY` | (required for openai) | Your OpenAI API key                |
| `OPENAI_MODEL`   | `gpt-4o`            | Which OpenAI model to use            |
| `GEMINI_API_KEY` | (required for gemini) | Your Google Gemini API key         |
| `GEMINI_MODEL`   | `gemini-flash-latest` | Which Gemini model to use          |
| `MAX_UPLOAD_MB`  | `25`                | Max PDF upload size                  |
| `PORT`           | `5000`              | Port the server listens on           |

## Project layout

```
app.py            Flask backend (routes + Gemini call)
prompts.py        Canned prompt + dropdown presets
templates/        HTML
static/           CSS + JS
requirements.txt  Python dependencies
Procfile          For deployment (gunicorn)
```
