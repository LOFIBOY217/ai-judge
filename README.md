# AI Judge

A web application that uses AI to automatically evaluate human-annotated answers. Import labeling data, configure different AI judges (Claude, GPT, etc.), and let them decide whether each answer is a pass, fail, or inconclusive. Then browse and filter the results.

## Quick Start

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open http://localhost:5173 in your browser.

## Environment Variables

Create a `.env.local` file in the project root:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

VITE_ANTHROPIC_API_KEY=your_claude_api_key
VITE_OPENAI_API_KEY=your_openai_api_key
```

- Supabase is required — all data is stored there
- AI keys are optional — only configure the ones you plan to use

## Features

### 1. Import Submissions

Upload a JSON file or paste JSON directly. The format matches `test_input.json` — each submission includes an ID, queue, questions, and user answers. Data is persisted in Supabase, so it survives page refreshes.

### 2. AI Judges

Create multiple AI judges, each with:
- **Name** — to tell them apart
- **Model** — Claude Sonnet 4, GPT-4o, GPT-4.1, etc.
- **System Prompt / Rubric** — evaluation criteria the AI follows
- **Active toggle** — inactive judges won't appear in the assignment list

### 3. Queue Management

On this page you can:
- Select a queue
- Assign judges to each question (checkbox per judge)
- Click **Save Assignments** to persist the configuration
- Click **Run AI Judges** to start the evaluation

A progress bar shows planned / completed / failed counts. Each evaluation calls the real AI API (Claude or GPT), gets a pass/fail/inconclusive verdict with reasoning, and stores it in the database.

Rate-limited requests (HTTP 429) are automatically retried with exponential backoff.

### 4. Results

Three combinable filters on the left sidebar:
- **By Judge** (multi-select)
- **By Question** (multi-select)
- **By Verdict** (pass / fail / inconclusive)

Above the table you'll see the current pass rate (e.g. "42% pass of 120 evaluations").

The table shows each evaluation's Submission ID, question, judge name, verdict (color-coded), AI reasoning, and timestamp.

## Supported AI Models

| Model | Provider |
|-------|----------|
| Claude Sonnet 4 | Anthropic |
| GPT-4o | OpenAI |
| GPT-4o Mini | OpenAI |
| GPT-4.1 | OpenAI |
| GPT-4.1 Mini | OpenAI |
| Gemini 1.5 Pro | Google (not yet implemented) |

## Project Structure

```
src/
  pages/           — Four pages: import, judge management, queue assignment, results
  hooks/           — Custom hooks that extract data logic from pages
  components/      — Navbar, page container, and other shared components
  lib/
    supabase.ts    — Database connection
    api-clients.ts — AI SDK initialization
    model-config.ts— Model registry and provider mapping
    services/      — Database operations (one file per table)
    ai/            — AI call logic (request, parse, retry)
    orchestration/ — Evaluation orchestration (fetch data → call AI → save result)
  types/           — TypeScript type definitions
```

Design principle: pages only render UI, data loading and business logic live in hooks, database operations live in services, and AI calls / evaluation orchestration are each independent. Each layer has a clear responsibility, so changing one part doesn't affect the rest.

## Tech Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Database**: Supabase (managed PostgreSQL)
- **AI**: Anthropic SDK + OpenAI SDK
- **Routing**: React Router

## Bonus Features

### 1. File Attachments

You can attach images (PNG, JPG, GIF, WebP) or PDF files to individual questions on the Import page. During evaluation, these attachments are automatically sent to the AI judge via vision APIs:
- **Anthropic (Claude)**: Uses native multimodal message format with base64 image/document blocks
- **OpenAI (GPT)**: Uses `image_url` content blocks with base64-encoded data

Attachments are stored in Supabase Storage (bucket: `attachments`). You need to create this bucket in your Supabase dashboard before using this feature.

### 2. Prompt Field Selection

When creating or editing an AI judge, you can choose which fields are sent to the AI:
- **Question Text** — the question itself
- **Question Type** — single choice, multiple choice, free form
- **User Answer** — the user's response

For example, you can uncheck "User Answer" to test whether the AI can answer correctly on its own without seeing the user's response. This config is stored per judge, so different judges can see different information.

### 3. Pass Rate Chart

Above the results table, a horizontal stacked bar chart shows pass (green) / fail (red) / inconclusive (yellow) proportions per judge. It updates in real time as you change the filters.

## Error Handling

- Missing API key? Checked before running evaluations — you'll get a clear error message
- AI returned invalid JSON? Parse error with details
- Rate limited (429)? Automatic retry with exponential backoff, up to 5 attempts
- Network or server error? Specific error message displayed

## Trade-offs

- **Supabase instead of localStorage**: The spec explicitly says not to use localStorage. Supabase gives us a ready-made PostgreSQL without needing a custom backend.
- **Browser-direct AI API calls**: Uses `dangerouslyAllowBrowser: true`. In production this should go through a backend proxy, but for a demo it's the simplest approach.
- **No user authentication**: This is a single-user internal tool demo. Adding auth would add unnecessary complexity.
- **Inline styles instead of CSS modules**: Although Tailwind is installed, inline styles are used throughout for visual consistency and easy per-component inspection.
- **Serial evaluation**: Each evaluation has a 300ms delay between calls to avoid hitting rate limits. Could be made concurrent but would trigger rate limits more easily.
