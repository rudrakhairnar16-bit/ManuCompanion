# 🤖 Manu Companion

[![GitHub stars](https://img.shields.io/github/stars/rudrakhairnar16-bit/ManuCompanion?style=social)](https://github.com/rudrakhairnar16-bit/ManuCompanion/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/rudrakhairnar16-bit/ManuCompanion?style=social)](https://github.com/rudrakhairnar16-bit/ManuCompanion/network/members)
[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue.svg)](https://chrome.google.com/webstore)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![xAI Grok](https://img.shields.io/badge/xAI-Grok-blue.svg)](https://x.ai/api)

**Manu** — Your Personality-Driven AI Browser Companion. Smart. Sassy. Always Here.

A Chrome Manifest V3 browser extension featuring an animated mascot with 11 emotion states, a Shadow DOM chat interface, local conversation memory, and xAI Grok integration.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🎭 **11 Emotion States** | Happy, Excited, Sad, Angry, Surprised, Curious, Thinking, Sarcastic, Sleepy, Shy, Confident |
| 👁️ **Eye Tracking** | Manu's eyes follow your cursor |
| 👀 **Auto-Blink** | Natural blinking cycle |
| 🖱️ **Draggable Avatar** | Drag Manu anywhere on screen; position persists |
| 💬 **Shadow DOM Chat** | Isolated chat panel that won't conflict with page styles |
| 🧠 **xAI Grok Integration** | Secure backend proxy to xAI API |
| 💾 **Local Memory** | Conversation history stored in chrome.storage.local |
| 🔒 **Secure** | API key never in extension; origin validation; rate limiting |
| ♿ **Accessibility** | Reduced motion support, keyboard navigation |
| 🎨 **Customizable** | Avatar size, theme, reduced motion, welcome message |

---

## 🏗️ Architecture

```
ManuCompanion/
├── backend/                    # Node.js xAI API proxy
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── server.js           # HTTP server
│   │   ├── config.js           # Configuration loader
│   │   ├── routes/
│   │   │   ├── health.js       # Health check endpoint
│   │   │   └── chat.js         # Chat proxy with validation & retry
│   │   ├── utils/
│   │   │   ├── rateLimiter.js  # IP-based rate limiting
│   │   │   └── validator.js    # Input validation & sanitization
│   │   └── tests/
│   │       ├── validator.test.js
│   │       └── rateLimiter.test.js
│   └── tests/
├── extension/                  # Chrome Manifest V3 Extension
│   ├── manifest.json
│   ├── background.js           # Service worker
│   ├── content.js              # Content script (injects Manu UI)
│   ├── popup.html/js           # Extension popup
│   ├── settings.html/js        # Settings page
│   ├── styles/
│   │   └── manu.css            # Injected styles
│   ├── components/
│   ├── assets/
│   │   ├── icons/              # Extension icons
│   │   └── manu/               # Manu character assets
│   └── tests/
│       └── content.test.js
├── docs/
├── README.md
├── ROADMAP.md
└── CHANGELOG.md
```

---

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/rudrakhairnar16-bit/ManuCompanion.git
cd ManuCompanion
```

### 2. Configure the Backend

```powershell
# Copy environment template
cd backend
Copy-Item .env.example .env
notepad .env
```

Edit `.env` and set:
```
XAI_API_KEY=your_xai_api_key_here
XAI_MODEL=grok-beta
ALLOWED_ORIGINS=chrome-extension://YOUR_EXTENSION_ID
```

> ⚠️ **Never commit `.env`**. Your API key stays on your backend only.

### 3. Start the Backend

```powershell
cd backend
npm install
node src/server.js
```

The server runs at `http://127.0.0.1:8787`
Health check: `http://127.0.0.1:8787/health`

### 4. Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `extension` folder from this project
5. Copy the **Extension ID** shown on the card
6. Paste it into `ALLOWED_ORIGINS` in `backend/.env`
7. Restart the backend

### 5. Use Manu

- Open any HTTP/HTTPS webpage
- Manu appears in the bottom-right corner
- **Drag** Manu to reposition
- **Click** Manu to open chat
- Type messages and press Enter
- Use the gear icon in chat for settings

---

## 🧪 Testing

### Backend Tests

```powershell
cd backend
npm test
```

### Extension Tests

```powershell
cd extension
node --test tests/
```

### Manual Checks

- [ ] Extension loads without errors
- [ ] Manu avatar appears on webpages
- [ ] Dragging works and position persists
- [ ] Chat panel opens/closes
- [ ] Messages send and receive
- [ ] Clear history works
- [ ] Settings save correctly
- [ ] Backend health endpoint responds

---

## 🔒 Security

| Measure | Implementation |
|---------|---------------|
| API Key | Stored only in backend `.env`, never in extension |
| Origin Validation | Backend only accepts configured extension origins |
| Rate Limiting | IP-based, configurable window and max requests |
| Input Validation | Message size limits, role validation, sanitization |
| CSP | Restrictive Content Security Policy |
| Storage | `chrome.storage.local` (not encrypted — clear history available) |

---

## 📖 Configuration Reference

### Backend `.env` Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `XAI_API_KEY` | (required) | Your xAI API key |
| `XAI_MODEL` | `grok-beta` | xAI model to use |
| `XAI_API_BASE_URL` | `https://api.x.ai/v1` | xAI API base URL |
| `PORT` | `8787` | Backend server port |
| `HOST` | `127.0.0.1` | Backend bind host |
| `ALLOWED_ORIGINS` | (required) | Comma-separated list of allowed extension origins |
| `ALLOW_ANY_EXTENSION_ORIGIN` | `false` | Dev only — allow any extension |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window in ms |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | Max requests per window |
| `REQUEST_TIMEOUT_MS` | `30000` | Request timeout in ms |
| `MAX_MESSAGE_SIZE` | `2000` | Max message character length |
| `MAX_CONTEXT_MESSAGES` | `20` | Max conversation context messages |

---

## 🗺️ Roadmap

See [ROADMAP.md](./ROADMAP.md) for the full project roadmap.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

---

## 🙏 Acknowledgments

Built with the **Everything Claude Code (ECC)** framework — skills, agents, and workflows for AI-powered development.

**Manu** — More than a chatbot. A true companion. ❤️
>>>>>>> ce1eeba (feat: initial release — Manu Companion AI browser extension)
