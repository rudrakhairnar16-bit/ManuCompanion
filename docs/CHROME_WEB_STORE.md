# Browser Store & Multi-Browser Distribution Guide — Manu Companion

Run the cross-browser packager from the project root:
```powershell
node scripts/package-extension.js
```
This builds ready-to-submit bundles for **all major browsers**:
- **Chromium (Chrome, Brave, Edge, Opera, Vivaldi, Arc)**:
  - Store ZIP: `dist/manu-companion-chromium-v1.2.0.zip`
  - Unpacked folder: `dist/manu-companion-chromium-unpacked/`
- **Firefox (Firefox 109+ / Mozilla Add-ons AMO)**:
  - AMO ZIP: `dist/manu-companion-firefox-v1.2.0.zip`
  - Unpacked folder: `dist/manu-companion-firefox-unpacked/`

## 1. Chrome Web Store / Edge Add-ons / Opera
1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (or Edge Partner Center).
2. Upload `dist/manu-companion-chromium-v1.2.0.zip`.
3. `ALLOW_CHROME_EXTENSION_ORIGINS=true` on Vercel already accepts valid 32-char Chromium extension IDs; once published, you can optionally lock `ALLOWED_ORIGINS` strictly to your Store ID and set `ALLOW_CHROME_EXTENSION_ORIGINS=false`.

## 2. Firefox Add-ons (AMO) & Local Testing
- **Temporary test:** Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select `dist/manu-companion-firefox-unpacked/manifest.json` (or `dist/manu-companion-firefox-v1.2.0.zip`).
- **Publish:** Upload `dist/manu-companion-firefox-v1.2.0.zip` to [addons.mozilla.org](https://addons.mozilla.org/developers/).

## 3. Recommended Store Listing Copy
- **Name:** Manu Companion — AI Coding & Browser Mascot
- **Category:** Productivity / Developer Tools
- **Short Description:** Meet Manu Nova — an animated Apple Liquid Glass AI coding & chat companion with 11 live expressions.
- **Icon:** `extension/assets/icons/manu-128.png`

## 4. Permission Justifications (for Store Review)
- **`storage`:** Saves user preferences (enabled state, disabled websites, theme, avatar position/size) and local chat history in `chrome.storage.local`.
- **`activeTab`:** Reads only the active tab's hostname when you open the popup so the **Hide on this website** button knows which site to toggle.
- **Host permission (`https://manu-companion-backend.vercel.app/*`):** Connects the background script to the backend chat/health proxy API.
- **Content script (`<all_urls>`):** Renders the optional floating Manu Nova widget inside an isolated Shadow DOM on standard HTTP/HTTPS webpages when enabled (never scrapes page contents).
