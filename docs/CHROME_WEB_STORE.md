# Chrome Web Store Submission Guide — Manu Companion

## 1. Build the Store Package
Run the packager script from the project root:
```powershell
node scripts/package-extension.js
```
This outputs a clean ZIP (excluding tests, dev docs, and large source sheets) at `dist/manu-companion-v1.1.0.zip`.

## 2. Store Dashboard Setup
1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Click **New Item** and upload `dist/manu-companion-v1.1.0.zip`.
3. **CRITICAL — Update Backend `ALLOWED_ORIGINS`:**
   - Once uploaded as a draft, copy the permanent **Extension ID** shown in the Developer Dashboard (32 lowercase letters).
   - Add `chrome-extension://<PUBLISHED_STORE_ID>` to `ALLOWED_ORIGINS` on Vercel:
     ```powershell
     vercel env add ALLOWED_ORIGINS production,preview --cwd backend --force
     vercel --prod --yes --cwd backend
     ```
     *(Include both your unpacked dev ID and the published Store ID separated by commas, e.g. `chrome-extension://<dev-id>,chrome-extension://<store-id>`.)*

## 3. Recommended Store Listing Copy
- **Name:** Manu Companion — AI Coding & Browser Mascot
- **Category:** Productivity / Developer Tools
- **Short Description:** Meet Manu Nova — an animated Apple Liquid Glass AI coding & chat companion with 11 live expressions.
- **Icon:** `extension/assets/icons/manu-128.png`
- **Screenshots (1280×800 or 640×400):**
  1. Manu Nova floating on a webpage with the Apple Liquid Glass chat open showing syntax-highlighted code + Copy button.
  2. Popup showing global ON/OFF toggle, per-site hide toggle, and backend status.
  3. Settings page showing Dark/Light Glass theme and disabled sites controls.

## 4. Permission Justifications (for Review Form)
- **`storage`:** Saves user preferences (enabled state, disabled websites, theme, avatar position/size) and local chat history in `chrome.storage.local`.
- **Host permission (`https://manu-companion-backend.vercel.app/*`):** Connects the background service worker to the backend chat/health proxy API.
- **Content script (`<all_urls>`):** Renders the optional floating Manu Nova widget inside an isolated Shadow DOM on standard HTTP/HTTPS webpages when enabled by the user (and never reads page content).
- **Single Purpose:** Provides an interactive AI chat and coding assistant mascot overlay.
