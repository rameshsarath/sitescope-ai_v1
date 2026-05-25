# SiteScope AI — Documentation

> AI-powered website intelligence analyzer. Enter a company URL, get a structured business intelligence report.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [File-by-File Breakdown](#3-file-by-file-breakdown)
4. [Data Flow](#4-data-flow)
5. [Errors Encountered & Fixes](#5-errors-encountered--fixes)
6. [Environment Variables](#6-environment-variables)
7. [Deployment (Vercel)](#7-deployment-vercel)
8. [Adding New Features](#8-adding-new-features)

---

## 1. Architecture Overview

```
User (Browser) → Next.js App → API Route → Firecrawl (crawl website)
                                    ↓
                               Ollama Cloud API (LLM analysis)
                                    ↓
                               JSON report → Dashboard UI → PDF export
```

**Stack:**
- **Frontend**: Next.js 16 (App Router), React 19, TailwindCSS v4, Framer Motion
- **Backend**: Next.js API routes (no separate server)
- **Crawling**: Firecrawl via `@mendable/firecrawl-js`
- **LLM**: Ollama Cloud API (`gpt-oss:120b`)
- **PDF**: jsPDF (programmatic, no html2canvas)

**Key design decisions:**
- All state is client-side React state (no database, no auth — MVP)
- PDF is generated programmatically with jsPDF (not html2canvas) to avoid CORS/canvas-tainting issues
- API keys are server-side only (Next.js API routes), never exposed to the browser

---

## 2. Project Structure

```
src/
  app/
    api/
      analyze/route.ts        — POST /api/analyze (crawl + LLM)
      generate-pdf/route.ts   — POST /api/generate-pdf (stub — client-side PDF)
    layout.tsx                — Root layout (fonts, Toaster, suppressHydrationWarning)
    page.tsx                  — Main page (hero, input, dashboard, PDF download)
    globals.css               — Tailwind v4 styles
  components/
    URLInput.tsx              — URL input + progress bar
    LoadingState.tsx          — Animated 3-step loading (crawl → analyze → generate)
    SectionCard.tsx           — Reusable card wrapper for report sections
    ReportDashboard.tsx       — Full BI report display grid
    PDFButton.tsx             — Sticky download PDF button
  lib/
    firecrawl.ts              — Firecrawl SDK: homepage scrape + priority page discovery
    ollama.ts                 — Ollama Cloud API client (native /api/chat endpoint)
    prompts.ts                — System + user prompt templates for LLM
    parser.ts                 — Safe JSON parser with type coercion and fallbacks
    pdf.ts                    — Date formatter utility
  types/
    report.ts                 — TypeScript interfaces (BusinessReport, etc.)
.env.example                  — Template for environment variables
.env.local                    — Local API keys (gitignored)
```

---

## 3. File-by-File Breakdown

### 3.1 Types — `src/types/report.ts`

```typescript
interface ProductService { name: string; purpose: string; businessValue: string }
interface BusinessType   { type: string; confidence: string }
interface TargetCustomers { industries: string[]; jobTitles: string[]; geographies: string[] }
interface BusinessReport {
  companyName, website, logo, tagline?,
  businessType, description,
  whoTheyServe: string[],
  productsServices: ProductService[],
  problemsSolved: string[],
  targetCustomers: TargetCustomers
}
interface AnalyzeResponse { success: boolean; report?: BusinessReport; error?: string }
type LoadingStep = "idle" | "crawling" | "analyzing" | "generating" | "complete"
```

This is the single source of truth for the report shape. The LLM prompt (`prompts.ts`) is designed to produce JSON matching this shape, and the parser (`parser.ts`) safely coerces whatever the LLM returns into it.

---

### 3.2 Firecrawl — `src/lib/firecrawl.ts`

**What it does:**
1. Scrapes the homepage with `formats: ["markdown", "links"]`
2. Extracts internal links from the response
3. Scores links by priority patterns (`about`, `services`, `products`, `solutions`, `company`, etc.)
4. Ignores low-value pages (`blog`, `careers`, `privacy`, `terms`, etc.)
5. Scrapes up to 5 priority pages in parallel (`Promise.allSettled`)
6. Combines all content, strips scripts/styles, truncates to 30k chars

**Key details:**
- The Firecrawl SDK v4 returns `Document` directly, not wrapped in `{ success, data }`. This is different from v3. The `scrapeUrl()` method returns a `Document` object with `.markdown` and `.links` properties — no `.success` field.
- Priority pages are scored: +2 for matches, -1 for ignored patterns, sorted descending, top 5 selected.
- `Promise.allSettled` ensures one failing page doesn't crash the entire crawl.

**If Firecrawl API changes in the future**, check the return type of `scrapeUrl()` and update the property access accordingly.

---

### 3.3 Ollama — `src/lib/ollama.ts`

**What it does:**
Sends the system prompt + user prompt (with scraped content) to the Ollama Cloud API and returns the raw JSON string response.

**Endpoint:** `POST https://ollama.com/api/chat`

**Request shape (native Ollama format, NOT OpenAI-compatible):**
```json
{
  "model": "gpt-oss:120b",
  "messages": [{ "role": "system", "content": "..." }, { "role": "user", "content": "..." }],
  "format": "json",
  "options": { "temperature": 0.3 },
  "stream": false
}
```

**Response shape:**
```json
{
  "message": { "content": "{ \"companyName\": \"...\", ... }" },
  "done": true
}
```

**Important differences from OpenAI API:**
- Base URL is `https://ollama.com` (not `https://api.ollama.com`)
- Native chat endpoint is `/api/chat` (not `/v1/chat/completions`)
- JSON mode uses `"format": "json"` (not `"response_format": { "type": "json_object" }`)
- Model names are like `gpt-oss:120b`, not `qwen3` (which doesn't exist on Ollama Cloud)
- Response is at `data.message.content` (not `data.choices[0].message.content`)
- Has a 120s timeout via `AbortController`

---

### 3.4 Prompts — `src/lib/prompts.ts`

Two exports:
- `SYSTEM_PROMPT` — Sets the LLM persona as an expert business analyst
- `buildUserPrompt(content)` — Injects scraped content into a structured prompt requesting JSON

The prompt explicitly lists every field the LLM must fill, including examples of expected values. This is critical for getting consistent JSON output across different companies.

---

### 3.5 Parser — `src/lib/parser.ts`

**Why it exists:** LLMs are unpredictable. They might:
- Return strings instead of arrays
- Return `null` instead of an empty array
- Use different key names (e.g., `product` instead of `name`)
- Wrap JSON in markdown code blocks

This parser is defensive:
- `safeString()` — Coerces any value to string, returns default on failure
- `safeArray()` — Wraps non-arrays to empty array, maps items to strings
- `safeObject()` — Wraps non-objects to default empty object
- `parseProductsServices()` — Handles both string arrays and object arrays, falls back to alternate key names (`product`, `service`, `value`)
- `parseReport()` — Combines all safe-* functions, always returns a valid `BusinessReport` (never throws)

---

### 3.6 Analyze API Route — `src/app/api/analyze/route.ts`

**Flow:**
1. Validate URL (must have a `.` at minimum)
2. Auto-prepend `https://` if missing
3. Call `crawlWebsite()` → returns scraped markdown
4. Validate content length (must be > 50 chars)
5. Call `analyzeWithOllama()` with prompts
6. Parse JSON from LLM response (with regex fallback for code-block-wrapped JSON)
7. Call `parseReport()` to coerce into the expected shape
8. Return `{ success: true, report }`

**Error states handled:**
| Scenario | HTTP | Message |
|---|---|---|
| Invalid URL | 400 | "Please enter a valid website URL." |
| Crawl failure | 500 | "Unable to crawl website. Please check the URL and try again." |
| Empty content | 422 | "Not enough website data found." |
| LLM failure | 500 | "AI analysis failed. Please try again." |
| JSON parse failure | 500 | "AI analysis failed. Please try again." |
| Generic error | 500 | "An unexpected error occurred. Please try again." |

`maxDuration = 120` is set for Vercel (functions timeout at 10s by default).

---

### 3.7 Main Page — `src/app/page.tsx`

This is the client-side orchestration layer. Two main callbacks:

**`handleAnalyze(url)`**:
1. Sets `loadingStep = "crawling"` — calls `/api/analyze`
2. Sets `loadingStep = "analyzing"` — waiting for response
3. Sets `loadingStep = "generating"` — brief delay for UX
4. Renders `<ReportDashboard>` with the report
5. Shows `toast.success/error` for feedback

**`handleDownloadPDF()`**:
Builds a PDF programmatically using jsPDF. No html2canvas — the text is rendered directly with jsPDF's text API:
- Header with company name + timestamp
- Section headings with underlines
- Body text with auto-word-wrap (`splitTextToSize`)
- Bullet lists for arrays
- Auto page breaks based on content height calculation
- Footer with generation timestamp

---

### 3.8 Components

**URLInput** (`src/components/URLInput.tsx`):
- Controlled input with Globe icon
- Submit button with loading spinner
- 3-step progress bar (3 animated segments under the input)

**LoadingState** (`src/components/LoadingState.tsx`):
- Framer Motion animated 3-step vertical list
- Icons: Search → Brain → FileText
- Completed steps dim, current step pulses with spinner

**SectionCard** (`src/components/SectionCard.tsx`):
- Reusable card with title, optional icon, border, shadow
- Title is uppercase with tracking
- Used for all 6 report sections

**ReportDashboard** (`src/components/ReportDashboard.tsx`):
- Top card: logo (with fallback), company name, website, business type badge with confidence dot, tagline
- Grid: Description (full width), Who They Serve, Problems Solved, Products/Services (2-col), Target Industries, Target Customers
- Empty states: shows "No data available" for empty arrays
- The `report-dashboard` id is used by the PDF generation

**PDFButton** (`src/components/PDFButton.tsx`):
- Sticky top-right button with FileDown icon
- Shows loading spinner while generating

---

### 3.9 Layout — `src/app/layout.tsx`

- Geist Sans + Geist Mono fonts from Next.js
- `suppressHydrationWarning` on `<body>` — required because browser extensions (like cz-shortcut) inject attributes into the DOM that don't match the server-rendered HTML
- `<Toaster>` from react-hot-toast — dark theme, bottom-center

---

## 4. Data Flow

```
1. USER enters "stripe.com" and clicks "Analyze Company"
                     │
2. POST /api/analyze { url: "https://stripe.com" }
                     │
3. firecrawl.ts: scrapeUrl("stripe.com", ["markdown", "links"])
   │  → gets homepage markdown + all internal links
   │  → filters for priority pages (about, products, etc.)
   │  → scrapes up to 5 priority pages concurrently
   │  → combines content, strips scripts, truncates at 30k chars
                     │
4. ollama.ts: POST https://ollama.com/api/chat
   │  model: "gpt-oss:120b"
   │  messages: [system prompt, user prompt with scraped content]
   │  format: "json"
   │  → returns JSON string in data.message.content
                     │
5. parser.ts: parseReport(JSON.parse(llmResponse))
   │  → safely coerces to BusinessReport type
                     │
6. Response: { success: true, report: BusinessReport }
                     │
7. Frontend renders ReportDashboard with report data
                     │
8. USER clicks "Download PDF"
   → jsPDF builds PDF programmatically
   → pdf.save("Stripe-analysis.pdf")
```

---

## 5. Errors Encountered & Fixes

### Error 1: Hydration Mismatch — `cz-shortcut-listen="true"` on `<body>`

**Symptom:** React hydration warning — server `<body>` had no `cz-shortcut-listen` attribute, but client did.

**Cause:** A browser extension (commonly "cz shortcut" or similar) injects `cz-shortcut-listen="true"` into the `<body>` element. React's hydration compares server HTML to client DOM and flags the mismatch.

**Fix:** Add `suppressHydrationWarning` to the `<body>` tag in `layout.tsx`:
```tsx
<body className="min-h-full font-sans" suppressHydrationWarning>
```

---

### Error 2: AI Analysis Failed — Model `qwen3` Not Found

**Symptom:** Every analysis attempt returned "AI analysis failed. Please try again."

**Diagnosis:**
1. Tested API directly with `curl` → `{"error": "model 'qwen3' not found"}`
2. Listed available models via `GET https://ollama.com/api/tags`
3. Found that `qwen3` doesn't exist on Ollama Cloud. Available models include `gpt-oss:120b`, `gemma3:*`, `qwen3-coder:480b`, etc.

**Fix:** Changed the default model from `qwen3` to `gpt-oss:120b` in both `.env.local` and `src/lib/ollama.ts`.

---

### Error 3: OpenAI API Format Incompatible with Ollama Cloud

**Symptom:** Even with a valid model, requests failed silently.

**Cause:** The original code used OpenAI-compatible format:
- Endpoint: `https://api.ollama.com/v1/chat/completions`
- Format: `response_format: { type: "json_object" }`
- Response parsing: `data.choices[0].message.content`

Ollama Cloud's native API uses:
- Endpoint: `https://ollama.com/api/chat`
- Format: `format: "json"`
- Response parsing: `data.message.content`

**Fix:** Rewrote `src/lib/ollama.ts` to use the native Ollama Cloud API format.

---

### Error 4: PDF Generation Failed — html2canvas CORS/Taint

**Symptom:** "Failed to generate PDF" toast, console error from html2canvas.

**Cause:** html2canvas with `useCORS: true` tries to proxy external images (company logos/favicons). If CORS headers aren't set on the image origin, the canvas becomes "tainted" and `toDataURL()` throws a `SecurityError`.

**Fix:** Replaced the html2canvas-based approach entirely with programmatic PDF generation using jsPDF's text API. The PDF is built by directly rendering text, sections, and bullet points — no DOM capture needed.

**Trade-off:** The PDF no longer visually matches the dashboard UI (no rounded cards, shadows, etc.), but it's reliable, fast, and produces clean consultant-style reports.

---

### Error 5: Firecrawl SDK v4 Type Changes

**Symptom:** TypeScript build error: `Property 'success' does not exist on type 'Document'`

**Cause:** The `@mendable/firecrawl-js` v4 SDK changed the API. In v3, `scrapeUrl()` returned `{ success: true, data: Document }`. In v4, it returns `Document` directly — no wrapping.

**Fix:** Removed all `.success` and `.data.` property access. Now accesses `homepageResult.markdown` and `homepageResult.links` directly.

---

## 6. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `FIRECRAWL_API_KEY` | Yes | — | Firecrawl API key (starts with `fc-`) |
| `OLLAMA_API_KEY` | Yes | — | Ollama Cloud API key (from ollama.com/settings/keys) |
| `OLLAMA_MODEL` | No | `gpt-oss:120b` | Ollama model name for analysis |

**.env.local** is gitignored (the `.gitignore` has `.env*` pattern).
**.env.example** is committed as a template.

When deploying to Vercel, these must be set in the project's Environment Variables settings.

---

## 7. Deployment (Vercel)

### Prerequisites
- GitHub repo with the code pushed
- Vercel account (vercel.com)

### Steps
1. Go to https://vercel.com/new
2. Import your GitHub repo (`rameshsarath/sitescope-ai_v1`)
3. Vercel auto-detects Next.js — no build config needed
4. Add Environment Variables:
   - `FIRECRAWL_API_KEY` = `fc-...`
   - `OLLAMA_API_KEY` = `b57a1...`
   - `OLLAMA_MODEL` = `gpt-oss:120b`
5. Click **Deploy**

### Post-deployment checks
- The `maxDuration = 120` is set on the analyze API route — this gives enough time for crawling + LLM (Vercel Hobby plan has 10s default, Pro has 60s+)
- If you hit timeout errors on Vercel, upgrade to Pro or reduce the crawl depth

---

## 8. Adding New Features

### 8.1 Adding a new field to the report

1. **`src/types/report.ts`** — Add the field to `BusinessReport` interface
2. **`src/lib/prompts.ts`** — Add the field to `buildUserPrompt()` so the LLM knows to include it
3. **`src/lib/parser.ts`** — Add safe extraction logic in `parseReport()`
4. **`src/components/ReportDashboard.tsx`** — Add a `<SectionCard>` for the new field
5. **`src/app/page.tsx`** — Add the section to the PDF generation in `handleDownloadPDF()`

### 8.2 Adding a new API route

Follow the pattern in `src/app/api/analyze/route.ts`:
```typescript
export const maxDuration = 120;  // if long-running
import { NextRequest, NextResponse } from "next/server";
export async function POST(request: NextRequest) {
  // ... handle request
  return NextResponse.json({ success: true, ... });
}
```

### 8.3 Switching to a different LLM provider

1. Create a new file (e.g., `src/lib/openai.ts`) following the same pattern as `ollama.ts`
2. In `src/lib/ollama.ts`, swap the implementation — or create a factory function that selects the provider based on env vars

### 8.4 Adding authentication (V2)

- Use NextAuth.js or Clerk
- Protect the analyze API route with middleware
- Store reports per user — add a database (Postgres via Prisma, or SQLite for simple use)

### 8.5 Adding report history (V2)

- Add a simple SQLite/Postgres database
- Create a `reports` table matching the `BusinessReport` shape
- Save reports after generation
- List past reports in the dashboard

### 8.6 Multi-page PDF with html2canvas (if CORS is fixed)

If you control the logo image domain (or load logos server-side), re-enable html2canvas:
```typescript
const canvas = await html2canvas(element, {
  scale: 2,
  useCORS: true,      // only if all external assets set CORS headers
  allowTaint: false,   // prevents tainted canvas errors
  backgroundColor: "#ffffff",
});
```
Then crop the canvas into A4 slices and add each slice as an image to jsPDF.

---

## Quick Reference: Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| next | 16.2.6 | Framework |
| react / react-dom | 19.2.4 | UI library |
| @mendable/firecrawl-js | ^4.25.0 | Website crawling |
| jspdf | ^4.2.1 | PDF generation |
| lucide-react | ^1.16.0 | Icons |
| framer-motion | ^12.40.0 | Loading animations |
| react-hot-toast | ^2.6.0 | Toast notifications |
| tailwindcss | ^4 | CSS framework |

---

## V2 Feature Ideas (from PRD)

- Multi-company comparison
- Competitor analysis
- Lead scoring
- CRM export
- LinkedIn enrichment
- AI-generated outreach
- Company classification tags
- Report history
- User authentication
- Vector search
- Semantic crawling
