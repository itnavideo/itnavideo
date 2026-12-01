---
name: git-push-policy
description: GitHub Backup & Push Policy - Agents may commit and push verified work to GitHub to protect data on the 4GB RAM laptop.
always_on: true
---

# GitHub Backup & Push Policy (Founder Directive)

> [!IMPORTANT]
> **Data-Safety Priority**: The local development machine has **4GB RAM and freezes/stucks frequently**. Pushing verified work to GitHub keeps all code and progress safe.

## 1. Permitted GitHub Push
- ✅ **Agents may commit and run `git push origin main`** after completing verified edits, features, or bugfixes so data is safely backed up on GitHub.
- ✅ Always stage only relevant tracked/new project files (never commit `.env.local`, secrets, or temporary build artifacts).
- ✅ Keep commit messages clear and concise.
