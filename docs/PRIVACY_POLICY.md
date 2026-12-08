# Privacy Policy — Manu Companion

**Effective Date:** December 8, 2026

Manu Companion ("the Extension") is an AI browser and coding companion. We respect your privacy and collect the minimum data necessary to operate.

## 1. Data Stored Locally
- **Settings & Preferences:** Backend URL, optional model override, theme (`auto`/`dark`/`light`), avatar size, position, reduced motion, global enabled state, and per-site hidden domains are stored locally in `chrome.storage.local`.
- **Conversation History:** Messages you type and assistant replies are stored locally in `chrome.storage.local` so your chat persists across tabs. You can clear your history at any time from the chat panel or Settings page.

## 2. Data Transmitted
- When you send a message in the Manu chat panel, your recent conversation messages (up to 20 messages) are sent via HTTPS (`POST /chat`) to your configured backend proxy (`https://manu-companion-backend.vercel.app` by default), which forwards the prompt to the configured LLM provider to generate a response.
- **No automatic page scraping:** Manu Companion does **not** read, collect, or transmit webpage contents, browsing history, cookies, passwords, or form inputs.
- **No tracking or ads:** We do not use analytics, ad trackers, or sell/share user data with third parties.

## 3. Contact
For privacy questions or deletion requests, please open an issue in the project repository.
