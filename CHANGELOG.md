# 📜 Changelog

All notable changes to Manu Companion will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-12-08

### 🎉 Initial Release

#### Added
- **Manu Character System** — Adorable 2D mascot with SVG implementation
- **11 Emotion States**: Happy, Excited, Sad, Angry, Surprised, Curious, Thinking, Sarcastic, Sleepy, Shy, Confident
- **Animation Engine** — Auto-blink (3-7s cycles), eye tracking, smooth state transitions
- **Chrome Manifest V3 Extension** — Background service worker, content script, popup, settings
- **Shadow DOM Chat Panel** — Isolated UI that won't conflict with webpage styles
- **Draggable Avatar** — Drag Manu anywhere; position persists in chrome.storage.local
- **xAI Grok Integration** — Secure Node.js backend proxy for xAI API
- **Local Conversation Memory** — Persistent history in chrome.storage.local
- **Clear History** — One-click conversation reset
- **Settings Page** — Backend URL, model, avatar size, reduced motion, theme, welcome message
- **Security** — Origin validation, rate limiting, input validation, API key protection
- **Accessibility** — Reduced motion support, keyboard navigation (Enter to send)

#### Backend
- Node.js HTTP server (no external dependencies)
- Health check endpoint (`/health`)
- Chat endpoint (`/chat`) with validation, retry, and error handling
- IP-based rate limiter
- Input sanitization and validation

#### Extension
- Manifest V3 compliant
- Minimal permissions (storage, activeTab, scripting)
- Protected page exclusion (chrome://, about:, etc.)
- Popup with backend status
- Options page for configuration

#### Testing
- Backend unit tests (validator, rateLimiter)
- Extension unit tests (emotion states, animation states)

#### Documentation
- README.md with complete setup instructions
- ROADMAP.md with future plans
- CHANGELOG.md (this file)

---

## [Unreleased] — v1.1.0 Planning

### Planned
- Animated sprite sheet integration (PNG frames from expression sheet)
- Streaming responses from xAI
- Conversation context compression
- High contrast mode
- Screen reader ARIA labels
- Quick actions (summarize, translate, explain)

---

## Upgrade Guide

### From Pre-1.0.0
This is the initial stable release. No migration needed.

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution guidelines.