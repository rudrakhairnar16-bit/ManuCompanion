# 🤝 Contributing to Manu Companion

Thank you for considering contributing to Manu Companion! Here are the guidelines.

## 📋 How to Contribute

### 1. Fork the Repository
Fork the repo on GitHub and clone your fork locally.

### 2. Create a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### 3. Make Your Changes
- Follow the existing code style
- Add tests for new functionality
- Update documentation if needed
- Do not commit API keys or secrets

### 4. Run Tests
```powershell
# Backend tests
cd backend
npm test

# Extension tests
cd extension
node --test tests/content.test.js
```

### 5. Commit Your Changes
Use conventional commit messages:
```
feat: add new emotion state
fix: resolve chat input focus issue
docs: update setup instructions
test: add validator edge cases
```

### 6. Push and Open a PR
Push your branch and open a pull request against `main`.

---

## 🛠️ Development Guidelines

### Code Style
- Use 2-space indentation
- Use single quotes for strings
- Add JSDoc comments for functions
- Keep functions small and focused
- Handle errors gracefully

### Security Rules
- **Never** commit `.env` files
- **Never** hardcode API keys
- All API keys must go through the backend only
- Validate all inputs from extension to backend

### Extension Development
- Test on real webpages (not just chrome:// pages)
- Verify Shadow DOM isolation works
- Check z-index doesn't break page layouts
- Test reduced motion accessibility

### Backend Development
- No external npm dependencies (keep it lightweight)
- All routes must validate input
- All responses must be JSON
- Handle graceful shutdown

---

## 🐛 Reporting Bugs

Include:
- Chrome version
- Extension version
- Steps to reproduce
- Expected vs actual behavior
- Console errors (if any)

---

## 📄 License

By contributing, you agree your contributions will be licensed under the MIT License.