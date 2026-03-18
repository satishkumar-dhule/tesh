# DevPrep Content Generator

Automatically generates study content for channels with low item counts using free LLMs.

## Setup

1. Add `OPENAI_API_KEY` to your GitHub repository secrets
   - Works with [OpenRouter](https://openrouter.ai) free tier: get a key at openrouter.ai
   - Or any OpenAI-compatible API (together.ai, groq, fireworks, etc.)

2. Optionally set `OPENAI_BASE_URL` (defaults to `https://openrouter.ai/api/v1`)

3. Optionally set `MODEL` (defaults to `meta-llama/llama-3.3-70b-instruct:free`)

## GitHub Actions

The workflow runs **daily at 3 AM UTC** and can also be triggered manually:

- **Auto mode**: detects channels with fewer than 5 items, generates 1 item for the lowest
- **Manual trigger**: choose specific channel, content type, and count

## Local Usage

```bash
cd content-gen
npm install

# Auto-detect lowest channel and generate 1 item
OPENAI_API_KEY=your-key node generate-content.mjs

# Generate a coding challenge for JavaScript
TARGET_CHANNEL=javascript CONTENT_TYPE=coding OPENAI_API_KEY=your-key node generate-content.mjs

# Generate a flashcard for AWS SAA
TARGET_CHANNEL=aws-saa CONTENT_TYPE=flashcard OPENAI_API_KEY=your-key node generate-content.mjs
```

## Supported Free Models (via OpenRouter)

- `meta-llama/llama-3.3-70b-instruct:free` (default)
- `google/gemma-3-27b-it:free`
- `deepseek/deepseek-r1:free`
- `mistralai/mistral-7b-instruct:free`

## Content Types

| Type | File | Min threshold |
|------|------|---------------|
| `question` | `src/data/questions.ts` | 5 |
| `flashcard` | `src/data/flashcards.ts` | 5 |
| `exam` | `src/data/exam.ts` | 5 |
| `voice` | `src/data/voicePractice.ts` | 5 |
| `coding` | `src/data/coding.ts` | 5 |
