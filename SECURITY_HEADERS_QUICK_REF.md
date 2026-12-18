# 🔒 Security Headers Quick Reference

## 📋 TL;DR

```bash
# Verify security headers locally
./scripts/verify-security-headers.sh

# Test specific URL
./scripts/verify-security-headers.sh http://localhost:4300

# Quick manual check
curl -I http://localhost:80 | grep -E 'X-Frame|X-Content|Referrer|Content-Security|Permissions'
```

---

## 🛡️ Security Headers Cheat Sheet

| Header                        | Value                                 | Protects Against | Critical?     |
| ----------------------------- | ------------------------------------- | ---------------- | ------------- |
| **X-Frame-Options**           | `SAMEORIGIN`                          | Clickjacking     | ✅ Yes        |
| **X-Content-Type-Options**    | `nosniff`                             | MIME sniffing    | ✅ Yes        |
| **Referrer-Policy**           | `strict-origin-when-cross-origin`     | Privacy leaks    | ✅ Yes        |
| **Content-Security-Policy**   | Custom policy                         | XSS attacks      | ✅ Yes        |
| **Permissions-Policy**        | Feature restrictions                  | Feature abuse    | ✅ Yes        |
| **X-XSS-Protection**          | `1; mode=block`                       | Legacy XSS       | ⚠️ Legacy     |
| **Strict-Transport-Security** | `max-age=31536000; includeSubDomains` | MITM attacks     | ✅ HTTPS only |

---

## 🐞 What Each Header Prevents

### 🚫 Clickjacking (X-Frame-Options)

```
❌ Attacker embeds your site in invisible iframe
❌ User thinks they're clicking legit button
❌ Actually performing malicious action
✅ SAMEORIGIN blocks external embedding
```

### 🧠 MIME Sniffing (X-Content-Type-Options)

```
❌ Browser ignores Content-Type header
❌ Executes malicious file as script
❌ User-uploaded .jpg becomes .js
✅ nosniff forces respect for Content-Type
```

### 🕵️ Privacy Leaks (Referrer-Policy)

```
❌ Full URL sent to third-party sites
❌ Session tokens in URL exposed
❌ User tracking across sites
✅ strict-origin-when-cross-origin limits data
```

### 💉 XSS Attacks (Content-Security-Policy)

```
❌ Injected <script> tags execute
❌ External malicious scripts load
❌ Data stolen via XHR
✅ CSP whitelists allowed sources
```

### 📷 Feature Abuse (Permissions-Policy)

```
❌ Malicious iframe accesses camera
❌ Unwanted location tracking
❌ Payment API hijacking
✅ Permissions-Policy blocks features
```

---

## 📝 Configuration Locations

```
knowHOW-ui/
├── nginx/
│   └── files/
│       ├── nginx_http.conf   ← HTTP headers (lines 68-90)
│       └── nginx_https.conf  ← HTTPS headers (lines 84-106)
├── .github/workflows/
│   ├── UI_CI_CD_Workflow.yaml      ← Auto-check (lines 185-234)
│   └── UI_CI_CD_Prod_Workflow.yaml ← Auto-check (lines 160-209)
└── scripts/
    └── verify-security-headers.sh  ← Manual verification
```

---

## ✅ Verification Checklist

### Before Commit

```bash
☐ Run ./scripts/verify-security-headers.sh
☐ All 7 headers showing green checkmarks
☐ No console errors in browser
☐ Test all major user flows
```

### Before Deploy

```bash
☐ CI/CD smoke test passing
☐ Staging environment verified
☐ Production headers tested
☐ No CSP violations in logs
```

---

## 🔧 Quick Fixes

### Header Missing?

1. **Check Nginx config:**

   ```bash
   grep -n "add_header X-Frame-Options" nginx/files/nginx_http.conf
   ```

2. **Verify `always` directive:**

   ```nginx
   # WRONG
   add_header X-Frame-Options "SAMEORIGIN";

   # RIGHT
   add_header X-Frame-Options "SAMEORIGIN" always;
   ```

3. **Restart server:**
   ```bash
   docker restart <container-id>
   # OR
   sudo nginx -s reload
   ```

### CSP Blocking Resources?

1. **Find blocked resource in console:**

   ```
   Refused to load https://example.com/script.js
   due to Content-Security-Policy
   ```

2. **Add to appropriate directive:**

   ```nginx
   script-src 'self' https://example.com;
   ```

3. **Test and verify:**
   ```bash
   docker build -t test . && docker run -d -p 8080:80 test
   curl -I http://localhost:8080 | grep Content-Security-Policy
   ```

---

## 🎯 Expected Output

### ✅ Success

```bash
$ ./scripts/verify-security-headers.sh

============================================
🔒 Security Headers Verification
============================================
📡 Checking if server is reachable...
✅ Server is reachable

🔒 Validating Security Headers:
----------------------------------------
1. X-Frame-Options: ✅ PASS
2. X-Content-Type-Options: ✅ PASS
3. Referrer-Policy: ✅ PASS
4. Content-Security-Policy: ✅ PASS
5. Permissions-Policy: ✅ PASS
6. X-XSS-Protection: ✅ PASS
7. Strict-Transport-Security: ✅ PASS

============================================
📊 Summary
============================================
✅ All critical security headers are properly configured!
```

### ❌ Failure

```bash
$ ./scripts/verify-security-headers.sh

🔒 Validating Security Headers:
----------------------------------------
1. X-Frame-Options: ❌ FAIL
2. X-Content-Type-Options: ❌ FAIL
...

❌ Security header validation failed!
Failed checks: 5

📝 Action Required:
   1. Review nginx/files/nginx_http.conf
   2. Review nginx/files/nginx_https.conf
   3. Ensure all add_header directives are present
   4. Restart your web server
```

---

## 👥 Who to Ask?

| Issue           | Contact       | Channel         |
| --------------- | ------------- | --------------- |
| Nginx config    | DevOps team   | #devops-support |
| CSP violations  | Frontend team | #frontend-help  |
| Security policy | Security team | #infosec        |
| CI/CD failures  | DevOps team   | #ci-cd-support  |

---

## 📚 Resources

- **Full Guide:** [SECURITY_HEADERS_GUIDE.md](SECURITY_HEADERS_GUIDE.md)
- **Nginx Config:** [nginx/files/nginx_http.conf](nginx/files/nginx_http.conf)
- **Test Script:** [scripts/verify-security-headers.sh](scripts/verify-security-headers.sh)
- **Online Tester:** https://securityheaders.com/

---

## 🚀 One-Liners

```bash
# Test local dev server
./scripts/verify-security-headers.sh http://localhost:4300

# Check specific header
curl -I http://localhost:80 | grep X-Frame-Options

# Test Docker container
docker run -d -p 8080:80 knowhow-ui:latest && \
curl -I http://localhost:8080 | grep -E 'X-Frame|X-Content|Referrer'

# Full smoke test (CI/CD style)
CONTAINER_ID=$(docker run -d -p 8080:80 knowhow-ui:test) && \
sleep 2 && \
curl -I http://localhost:8080 && \
docker stop $CONTAINER_ID && docker rm $CONTAINER_ID
```

---

**💡 Pro Tip:** Add `npm run verify:headers` to your pre-commit hook!

```json
// package.json
"scripts": {
  "verify:headers": "./scripts/verify-security-headers.sh http://localhost:4300"
}
```

---

**Last Updated:** 2026-09-28  
**Version:** 1.0  
**Print This:** Keep at your desk for quick reference!
