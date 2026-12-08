<div align="center">

![Manu Companion Banner](docs/assets/manu-banner.svg)

<br />

# 🤖 Manu Companion (`Manu Nova`)

**Your Apple Liquid Glass AI Browser & Coding Mascot — _Smart. Sassy. Always Here._**

[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg?style=for-the-badge)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Extension-MV3_v1.3.0_(All_Browsers)-3b82f6.svg?style=for-the-badge&logo=googlechrome&logoColor=white)](extension/manifest.json)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B_Zero_Deps-10b981.svg?style=for-the-badge&logo=nodedotjs&logoColor=white)](backend/package.json)
[![Vercel Deployed](https://img.shields.io/badge/Backend-Vercel_Serverless-000000.svg?style=for-the-badge&logo=vercel&logoColor=white)](https://manu-companion-backend.vercel.app/health)
[![Tests Passing](https://img.shields.io/badge/Tests-49%2F49_Passing-06b6d4.svg?style=for-the-badge)](#testing)

[Features](#-features) •
[Meet Manu Nova](#-meet-manu-nova) •
[Architecture](#%EF%B8%8F-architecture) •
[Quick Start](#-quick-start) •
[Chrome Web Store](#-chrome-web-store-packaging) •
[Security](#-security--privacy)

</div>

---

## ✨ What Makes Manu Companion Special?

Most browser AI extensions are boring sidebars. **Manu Companion** brings a living, expressive **Apple Liquid Glass** mascot right onto any webpage — built specifically for **developers, learners, and everyday browsing**.

- **💎 Apple Liquid Glass UI/UX**: Frosted `backdrop-filter: blur(28px) saturate(185%)` panels with specular rim highlights, adaptive **Auto / Dark / Light Glass** themes, and zero CSS leakage via a closed **Shadow DOM**.
- **🧑‍💻 Built for Coding Chats**: Pure-DOM Markdown renderer with **syntax-highlighted fenced code blocks**, language pills, one-click **Copy**, auto-expanding multi-line composer (`Shift+Enter` for newlines), and quick developer prompt chips (**Explain**, **Find Bugs**, **Refactor**, **Write Tests**).
- **🎭 11 Live Mascot Emotions**: Manu Nova reacts to your conversation in real time — synced across both the **draggable floating mascot** (with arms, hands, legs, and boots) and the **live mini-mascot inside the chat header**.
- **👁️ Alive Motion Engine**: Smooth cursor eye-tracking (`requestAnimationFrame`-throttled), natural 3–6.5s auto-blink cycle, viewport-smart chat anchoring (never clips off-screen), and full `prefers-reduced-motion` support.
- **🎛️ Instant On/Off & Per-Site Controls**: Pause Manu globally from the extension popup, or hide Manu on specific domains in one click from the chat header or Settings.
- **🎙️ Voice Replies & Mic Input**: Speaks replies aloud with mouth-synced animation (skipping raw code syntax), per-message replay (`🔊`), Web Audio chimes, customizable volume/speed/language (`en-US`, `en-IN`, `hi-IN`, `en-GB`), and hands-free Mic input.
- **🌐 Cross-Browser Support**: Works across **Chrome, Brave, Microsoft Edge, Opera, Vivaldi, Arc**, and **Firefox** (`dist/` builds dedicated Chromium + Firefox packages).
- **⚡ Zero-Dependency Serverless Backend**: Pure Node.js HTTP & Vercel Serverless proxy supporting **Groq** (`openai/gpt-oss-120b` auto-detected) and **xAI Grok** (`https://api.x.ai/v1`), keeping API keys completely off the browser.

---

## 🎨 Meet Manu Nova

<div align="center">

![Manu Nova Concept & Expression Sheet](docs/assets/manu-nova-sheet.jpg)

*Manu Nova — Frosted pearl capsule shell, bioluminescent violet-to-cyan crest, obsidian OLED visor, articulated arms/legs, and floating `</>` coding spark.*

</div>

### 11 Expressive Emotion States

| Emotion | Trigger / Mood | Visor & Pose |
| :--- | :--- | :--- |
| 😄 **Happy** | Friendly replies & greetings | Glowing `^ ^` crescent eyes, big smile, arms raised |
| 🤩 **Excited** | High-energy responses | Bright sky-blue crescent eyes, wide grin, cheering pose |
| 🤔 **Thinking** | Waiting for AI / analyzing | Shimmering visor code lines, raised brow, hand-to-chin |
| 😎 **Confident** | Code blocks & solutions | Shimmering visor code lines, confident grin |
| 😏 **Sarcastic** | Witty comebacks | Violet half-lidded eyes, asymmetric brow, smirk |
| 🧐 **Curious** | Questions & exploration | Tilted brow, attentive eyes, inquisitive pose |
| 😲 **Surprised** | Unexpected results | Wide glowing eyes, `O` mouth, raised arms |
| 🥺 **Shy** | Clearing chat history | Bright rosy cheeks, tucked arms, soft smile |
| 😢 **Sad** | Network or backend errors | Droopy blue eyes, frown, lowered arms |
| 😠 **Angry** | Intense/frustrated tone | Furrowed brows, narrowed crimson eyes |
| 😴 **Sleepy** | Rest / low-energy mood | Relaxed `- -` closed eye arcs |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Page["Webpage (Shadow DOM UI)\ncontent.js + mascot.js + markdown.js + styles.js"]
    BG["MV3 Service Worker\nbackground.js (chrome-extension:// Origin)"]
    Store["chrome.storage.local\nSettings & Chat History"]
    Vercel["Backend Proxy\nVercel Serverless / Local Node.js"]
    LLM["Groq / xAI API\n(API Key Secured on Server)"]

    Page <-->|"chrome.runtime.sendMessage"| BG
    BG <--> Store
    BG -->|"HTTPS POST /chat + GET /health"| Vercel
    Vercel -->|"Origin Check + Rate Limit + Validation"| LLM
```

<details>
<summary><strong>📁 Project Directory Structure</strong></summary>

```text
ManuCompanion/
├── backend/                          # Zero-dependency Node.js + Vercel Serverless proxy
│   ├── api/index.js                  # Vercel serverless entrypoint
│   ├── vercel.json                   # Vercel rewrites (/health, /chat -> /api/index.js)
│   ├── .vercelignore                 # Excludes .env, tests, node_modules from upload
│   ├── .env.example                  # Backend configuration template
│   ├── package.json                  # Node >= 20 test & start scripts
│   ├── src/
│   │   ├── config.js                 # Env loader + Groq/xAI auto-detection + Manu prompt
│   │   ├── server.js                 # Router, strict CORS, 1MB body parser, request handler
│   │   ├── routes/
│   │   │   ├── health.js             # GET /health (status & model info, no secrets)
│   │   │   └── chat.js               # POST /chat (origin check, rate limit, retries)
│   │   └── utils/
│   │       ├── rateLimiter.js        # Sliding-window IP rate limiter
│   │       └── validator.js          # Strict origin allowlist, model & payload validation
│   └── tests/                        # 37 automated backend unit & HTTP tests
├── extension/                        # Chrome Manifest V3 Extension (v1.1.0)
│   ├── manifest.json                 # Minimal permissions (storage) + production host
│   ├── background.js                 # Service worker API proxy & settings migration
│   ├── content.js                    # Closed Shadow DOM controller, drag, blink, eye-track
│   ├── components/
│   │   ├── mascot.js                 # Manu Nova SVG + 11-emotion engine + tag parser
│   │   ├── markdown.js               # Safe DOM markdown & syntax-highlighted code blocks
│   │   ├── styles.js                 # Apple Liquid Glass Shadow DOM stylesheet
│   │   └── voice.js                  # TTS voice replies, Mic STT, and Web Audio chimes
│   ├── popup.html / popup.js         # Master ON/OFF switch, per-site hide, live health
│   ├── settings.html / settings.js   # Backend URL, model, theme, avatar size, hidden sites
│   ├── assets/icons/                 # 16, 48, 128 PNG & SVG icons
│   └── tests/content.test.js         # 9 automated extension component & manifest tests
├── docs/
│   ├── assets/                       # README banner & Manu Nova showcase sheet
│   ├── CHROME_WEB_STORE.md           # Store upload & ALLOWED_ORIGINS checklist
│   └── PRIVACY_POLICY.md             # Privacy disclosure for Chrome Web Store
├── scripts/
│   ├── generate-icons.js             # Pure-Node Manu Nova SVG & PNG icon generator
│   ├── package-extension.js          # Builds dist/manu-companion-v1.1.0.zip for CWS
│   └── install.ps1                   # Windows PowerShell setup helper
├── eslint.config.js                  # ESLint v9 flat configuration
├── ROADMAP.md
├── CHANGELOG.md
└── SECURITY.md
```

</details>

---

## 🚀 Quick Start

### Option 1: Use the Hosted Vercel Backend (Fastest)

The extension comes pre-configured to connect to the production Vercel deployment (`https://manu-companion-backend.vercel.app`).

1. Clone the repository:
   ```bash
   git clone https://github.com/rudrakhairnar16-bit/ManuCompanion.git
   cd ManuCompanion
   ```
2. Open Chrome → `chrome://extensions` → enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `extension/` folder.
4. Open the **Manu Companion** popup to verify **Backend: Online (Ready)**, open any `http://` or `https://` tab, and click **Manu Nova** to start coding!

> **Note:** If your local unpacked Extension ID differs from the pre-configured ID on Vercel, copy your Extension ID from the popup and add it to `ALLOWED_ORIGINS` in your Vercel project settings.

---

### Option 2: Run Your Own Backend (Local or Vercel)

1. Configure environment variables:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
   Edit `backend/.env` with your **Groq** (`gsk_...`) or **xAI** (`xai-...`) API key and extension origin:
   ```env
   XAI_API_KEY=your_api_key_here
   ALLOWED_ORIGINS=chrome-extension://YOUR_EXTENSION_ID_HERE
   ```
   *(Groq `gsk_*` keys automatically route to `https://api.groq.com/openai/v1` with `openai/gpt-oss-120b`; xAI keys route to `https://api.x.ai/v1`.)*
2. Start locally:
   ```powershell
   npm start
   # Server: http://127.0.0.1:8787  |  Health: http://127.0.0.1:8787/health
   ```
   Or deploy to your own Vercel account:
   ```powershell
   vercel --prod --cwd backend
   ```

---

## 📦 Cross-Browser Packaging (Chrome, Brave, Edge, Firefox)

Build clean, submission-ready packages for **all browsers** (excluding tests and dev artifacts):

```powershell
node scripts/package-extension.js
# Outputs:
#   dist/manu-companion-chromium-v1.3.0.zip (+ unpacked folder)
#   dist/manu-companion-firefox-v1.3.0.zip  (+ unpacked folder)
```

See **[CHROME_WEB_STORE.md](docs/CHROME_WEB_STORE.md)** and **[PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md)** for Chrome Web Store, Edge Add-ons, Brave, and Firefox AMO instructions.

---

## 🧪 Testing

```powershell
# Backend unit, route, and HTTP server tests (38 tests)
cd backend
npm test

# Extension mascot, markdown, voice, styles, and manifest tests (11 tests)
cd ..\extension
node --test tests/content.test.js
```

---

## 🔒 Security & Privacy

| Control | Implementation |
| :--- | :--- |
| **API Key Isolation** | Stored exclusively on the backend (`backend/.env` / Vercel Encrypted Env); never shipped in extension code |
| **Strict Origin Allowlist** | Exact `ALLOWED_ORIGINS` matching (`chrome-extension://<id>`); requests pass through `background.js` so pages cannot spoof extension origins |
| **XSS-Safe Rendering** | Pure-DOM node creation (`createTextNode` / `textContent`) for chat messages and highlighted code blocks — no raw `innerHTML` on AI/user text |
| **Prompt Protection** | Client `system` role messages are rejected (`400`); personality prompt is injected server-side |
| **Rate Limiting & Limits** | Sliding-window per-IP rate limiting (edge `x-real-ip` aware on Vercel), 1 MB body cap, 2000-char message cap, and 20-message context cap |
| **Minimal Permissions** | Extension only requests `storage` and `activeTab` (for per-site toggle in popup) and never scrapes webpage contents |

See [SECURITY.md](SECURITY.md) for the full vulnerability reporting policy.

---

## 📖 Configuration Reference

| Variable | Default | Description |
| :--- | :--- | :--- |
| `XAI_API_KEY` | *(required)* | Groq (`gsk_*`) or xAI (`xai-*`) API key |
| `XAI_MODEL` | Auto (`openai/gpt-oss-120b` / `grok-beta`) | Default chat completion model |
| `XAI_API_BASE_URL` | Auto (`api.groq.com` / `api.x.ai`) | OpenAI-compatible upstream API base URL |
| `ALLOWED_ORIGINS` | *(required)* | Comma-separated allowed `chrome-extension://` origins |
| `ALLOW_ANY_EXTENSION_ORIGIN` | `false` | Dev-only escape hatch (`false` in production) |
| `TRUST_PROXY` | Auto (`true` on Vercel) | Reads `x-real-ip` / `x-forwarded-for` behind a reverse proxy |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window in milliseconds |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | Maximum requests per IP per window |
| `REQUEST_TIMEOUT_MS` | `30000` | Upstream LLM request timeout in milliseconds |
| `MAX_MESSAGE_SIZE` | `2000` | Max characters per chat message |
| `MAX_CONTEXT_MESSAGES` | `20` | Max conversation history messages accepted per request |

---

## 🗺️ Roadmap & Contributing

- View upcoming milestones in [ROADMAP.md](ROADMAP.md) and release history in [CHANGELOG.md](CHANGELOG.md).
- Contributions are welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

<div align="center">

**Built with ❤️ for developers who want an AI companion with real personality.**

⭐ Star this repo if **Manu Nova** leveled up your browser!

</div>
