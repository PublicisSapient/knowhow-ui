# 🤖 Dependabot Quick Reference

## 📋 TL;DR

```bash
# What: Automated dependency updates
# When: Every Monday 9am EST
# Where: Pull requests in GitHub
# Action: Review → CI/CD passes → Merge
```

---

## 📅 Schedule

| Day         | Time         | Action                                       |
| ----------- | ------------ | -------------------------------------------- |
| **Monday**  | 9:00 AM EST  | Dependabot scans dependencies                |
| **Monday**  | 9:30 AM EST  | PRs created (max 5 npm, 3 actions, 2 docker) |
| **Monday**  | 10:00 AM EST | Team reviews PRs                             |
| **Any day** | Immediate    | Security alerts (critical vulnerabilities)   |

---

## 📦 Dependency Groups

| Group         | Packages                                  | Update Types |
| ------------- | ----------------------------------------- | ------------ |
| `angular`     | @angular/\* (8 packages)                  | minor, patch |
| `angular-dev` | @angular-devkit/_, @angular-eslint/_      | minor, patch |
| `primeng`     | primeng, primeicons, primeflex            | minor, patch |
| `typescript`  | typescript, @typescript-eslint/_, eslint_ | minor, patch |
| `testing`     | jasmine*, karma*, @types/jasmine\*        | minor, patch |
| `build-tools` | webpack\*, @angular/cli                   | patch only   |

---

## ⚡ Quick Actions

### Review a Dependabot PR

```bash
1. Open PR in GitHub
2. Check CI/CD status (✅ must be green)
3. Read release notes (click package link)
4. Verify update type:
   - Patch (1.2.3 → 1.2.4): 🟢 Low risk, merge quickly
   - Minor (1.2.3 → 1.3.0): 🟡 Medium risk, review notes
   - Security fix: 🔴 Critical, merge ASAP
5. Approve → Merge (squash recommended)
```

### Merge Strategy

```bash
# Recommended: Squash and merge
Benefit: Clean git history
Command: "Squash and merge" button in GitHub

# Alternative: Rebase and merge
Benefit: Linear history
Command: "Rebase and merge" button
```

### Close an Unwanted PR

```bash
# If update causes issues
1. Comment: @dependabot ignore this dependency
2. Close PR
3. Add to ignore list in .github/dependabot.yml

ignore:
  - dependency-name: "package-name"
```

---

## 🚨 Security Updates

### Priority Levels

| Severity        | Action                | Timeline   |
| --------------- | --------------------- | ---------- |
| 🔴 **Critical** | Merge immediately     | < 24 hours |
| 🟠 **High**     | Merge urgently        | < 1 week   |
| 🟡 **Moderate** | Merge soon            | < 2 weeks  |
| 🟢 **Low**      | Merge when convenient | < 1 month  |

### Security PR Format

```
Title: chore(deps): [SECURITY] Bump package from 1.0.0 to 1.0.5

Body:
🚨 Security Fix
Severity: HIGH
CVE: CVE-2024-XXXXX

Fixed in: package@1.0.5

Details: [Advisory link]
```

---

## ✅ Review Checklist

### Patch Updates (1.2.3 → 1.2.4)

- [ ] CI/CD tests pass
- [ ] Merge immediately

### Minor Updates (1.2.3 → 1.3.0)

- [ ] CI/CD tests pass
- [ ] Read release notes
- [ ] No breaking changes
- [ ] Merge after review

### Security Updates

- [ ] Review CVE details
- [ ] CI/CD tests pass
- [ ] Merge ASAP

---

## 🐛 Common Issues

### PR Won't Merge

```bash
Problem: CI/CD tests fail
Solution:
  1. Check test logs
  2. If package conflict: close PR, wait for compatible version
  3. If test issue: fix tests, re-run CI
```

### Too Many PRs

```yaml
# Edit .github/dependabot.yml
open-pull-requests-limit: 3 # Reduce from 5
```

### Missing Updates

```bash
Problem: No PRs for known outdated package
Check:
  1. Is it in ignore list?
  2. Is it a major update? (ignored by default)
  3. Is max PR limit reached?
```

---

## 📊 Monitoring

### View Dependabot Status

```bash
GitHub Repository
  → Insights
  → Dependency graph
  → Dependabot
```

### View Security Alerts

```bash
GitHub Repository
  → Security
  → Dependabot alerts
```

### Check for Vulnerabilities Locally

```bash
npm audit
npm audit fix
```

---

## 🔧 Configuration

### Location

```
.github/dependabot.yml
```

### Key Settings

```yaml
schedule:
  interval: "weekly" # How often to check
  day: "monday" # What day
  time: "09:00" # What time

open-pull-requests-limit: 5 # Max concurrent PRs

target-branch: "develop" # Where to create PRs
```

---

## 🔗 Quick Links

| Resource      | Link                                                |
| ------------- | --------------------------------------------------- |
| Full Guide    | [DEPENDABOT_GUIDE.md](DEPENDABOT_GUIDE.md)          |
| Configuration | [.github/dependabot.yml](.github/dependabot.yml)    |
| GitHub Docs   | https://docs.github.com/en/code-security/dependabot |
| npm audit     | https://docs.npmjs.com/cli/v8/commands/npm-audit    |

---

## 🚀 One-Liners

```bash
# Check for vulnerabilities
npm audit

# Auto-fix vulnerabilities
npm audit fix

# Update all dependencies manually (careful!)
npm update

# Check outdated packages
npm outdated

# Install specific version
npm install package@1.2.3
```

---

## 💡 Pro Tips

1. **Group related updates** - Already configured in dependabot.yml
2. **Review on Mondays** - Fresh start to the week
3. **Merge quickly** - Don't let PRs pile up
4. **Trust CI/CD** - If tests pass, likely safe
5. **Security first** - Always prioritize security updates
6. **Document issues** - Comment why you closed a PR
7. **Monitor metrics** - Check Dependabot insights monthly

---

## 🎯 Expected Weekly Flow

```
Monday 9am:
  🤖 Dependabot creates 2-5 PRs
  🔍 CI/CD runs automatically

Monday 10am:
  👀 Team reviews PRs
  ✅ Approves those with passing tests
  🚀 Merges to develop

Monday afternoon:
  📦 Changes deployed to dev environment
  🧪 QA smoke tests

Tuesday onwards:
  📊 Monitor for regressions
  🔄 Promote to staging/production
```

---

**Last Updated:** 2026-09-28  
**Keep handy for quick reference!**
