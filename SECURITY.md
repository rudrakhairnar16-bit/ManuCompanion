# 🔒 Security Policy

## 📋 Supported Versions

| Version | Supported |
|---------|-----------|
| 1.0.x   | ✅ Yes    |
| < 1.0   | ❌ No     |

## 🚨 Reporting a Vulnerability

Please report security vulnerabilities via GitHub Security Advisories or email the maintainer directly.

**Do not** create public issues for security vulnerabilities.

### What to Include

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)
- Your contact information

## 🛡️ Security Measures

### API Key Protection
- xAI/Groq API keys are stored **only** in backend `.env` files
- API keys are **never** shipped to the browser extension
- `.env` is listed in `.gitignore` and never committed

### Origin Validation
- Backend validates all incoming requests against `ALLOWED_ORIGINS`
- Only configured Chrome extension origins are accepted
- `ALLOW_ANY_EXTENSION_ORIGIN=false` by default (dev-only escape hatch)

### Input Validation
- All messages validated for role, content, and size
- Maximum message size: 2000 characters
- Maximum context messages: 20
- Null bytes and control characters stripped

### Rate Limiting
- IP-based rate limiting on all endpoints
- Configurable window and max requests
- 429 Too Many Requests response when limit exceeded

### Content Security Policy
- Extension pages: `script-src 'self'; object-src 'self'`
- No inline scripts or eval

### Storage Security
- Conversation history stored in `chrome.storage.local`
- Not encrypted (browser limitation)
- Users can clear history at any time
- No webpage content stored without explicit user control

## 🔐 Best Practices for Users

1. Never share your API key
2. Use a dedicated API key for Manu (not your primary key)
3. Monitor your xAI/Groq API usage
4. Clear conversation history regularly if sensitive
5. Only load the extension from trusted sources

## 📬 Contact

For security concerns, please use GitHub's private vulnerability reporting feature.