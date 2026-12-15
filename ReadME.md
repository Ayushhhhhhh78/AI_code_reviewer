# AI Code Reviewer

A lightweight web application built with **Node.js**, **Express**, **EJS**, **HTML5/CSS3**, **Vanilla JavaScript**, **Zod**, and the **Google Gemini API (`@google/genai`)** that reviews source code snippets or uploaded files and returns structured findings along with a refactored version of the code.

## Features

- **Structured Code Review Output:** Returns an overall score (`1–10`), a concise summary, severity-tagged issue cards (`High`, `Medium`, `Low`), and a refactored code block.
- **Categories & Focus Modes:** Analyzes `Bug`, `Security`, `Performance`, and `Readability` issues across focus modes (`All`, `Security`, `Performance & Bugs`).
- **Multi-Language Support:** Supports Auto-detect, JavaScript, TypeScript, Python, C/C++, Java, HTML/CSS, and SQL.
- **Built-in Samples & File Upload:** Includes one-click sample snippets (`Off-by-One Bug`, `SQL Injection`, `Clean Code`) and client-side file upload via the browser `FileReader` API.
- **Input & Output Validation:** Uses **Zod** schemas to validate incoming requests (including a 12,000-character limit) and enforce structured JSON responses from Gemini.
- **Resilient API Calls & UX Shortcuts:** Includes retry/fallback handling for transient `503`/`429` responses, syntax highlighting via Highlight.js, one-click code copying, `Tab` indentation, and `Ctrl + Enter` to run a review.

## Tech Stack

- **Backend:** Node.js (ES Modules), Express.js, dotenv
- **Templating & Frontend:** EJS, HTML5, CSS3, Vanilla JavaScript, Highlight.js (CDN)
- **AI & Validation:** `@google/genai` (`gemini-3.5-flash-lite`), Zod

## Project Structure

```text
ai-code-reviewer/
├── .env
├── .gitignore
├── package.json
├── server.js
├── views/
│   └── index.ejs
└── public/
    ├── app.js
    └── style.css
```

## Setup & Installation

1. **Install dependencies:**

```bash
npm install
```

2. **Create a `.env` file in the project root:**

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3000
```

3. **Start the server:**

```bash
npm start
```

4. **Open in browser:**

Visit `http://localhost:3000`.

## API Endpoints

- `GET /` — Renders the EJS interface with supported languages and review focus options.
- `POST /api/review` — Accepts `{ code, language, focus }`, validates input with Zod, requests a structured JSON review from Gemini, validates the response schema, and returns the result as JSON.
