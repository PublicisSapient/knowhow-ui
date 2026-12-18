# 💡 Lighthouse CI - Performance & Accessibility Guide

## 📊 Overview

This project implements **automated Lighthouse CI audits** in GitHub Actions to enforce **performance**, **accessibility**, **best practices**, and **SEO** standards on every pull request and deployment.

**What is Lighthouse CI?**
Lighthouse CI is an automated tool that runs Google Lighthouse audits in your CI/CD pipeline, providing:

- 🚀 Performance metrics (Core Web Vitals)
- ♿ Accessibility compliance (WCAG)
- ✅ Best practices validation
- 🔍 SEO optimization checks

---

## 🎯 What Was Implemented

### 1. **Lighthouse CI Configuration**

**Files Created:**

- [`lighthouserc.json`](lighthouserc.json) - Main Lighthouse CI configuration
- [`lighthouse-budget.json`](lighthouse-budget.json) - Performance budgets

**Audit Categories:**

| Category           | Minimum Score | Level     | Aggregation Method |
| ------------------ | ------------- | --------- | ------------------ |
| **Performance**    | 75%           | Warn      | Median             |
| **Accessibility**  | 90%           | **Error** | Pessimistic        |
| **Best Practices** | 85%           | Warn      | Median             |
| **SEO**            | 80%           | Warn      | Median             |

**Core Web Vitals Thresholds:**

| Metric                             | Threshold | Level |
| ---------------------------------- | --------- | ----- |
| **First Contentful Paint (FCP)**   | < 2.0s    | Warn  |
| **Largest Contentful Paint (LCP)** | < 3.0s    | Warn  |
| **Cumulative Layout Shift (CLS)**  | < 0.1     | Warn  |
| **Total Blocking Time (TBT)**      | < 500ms   | Warn  |
| **Time to Interactive (TTI)**      | < 5.0s    | Warn  |

---

### 2. **GitHub Actions Integration**

**Files Modified:**

- [`.github/workflows/UI_CI_CD_Workflow.yaml`](.github/workflows/UI_CI_CD_Workflow.yaml)
- [`.github/workflows/UI_CI_CD_Prod_Workflow.yaml`](.github/workflows/UI_CI_CD_Prod_Workflow.yaml)

**When Lighthouse Runs:**

- ✅ Every pull request
- ✅ Every Docker build
- ✅ Development/Staging/Production deployments
- ✅ Manual workflow triggers

**What Happens:**

```yaml
1. Docker container starts (from smoke test)
2. Lighthouse CI runs 3 audits
3. Results compared against thresholds
4. Artifacts uploaded (HTML reports)
5. Container cleaned up
6. Summary displayed in workflow logs
```

**Workflow Steps:**

```bash
🧪 Smoke Test (keeps container running)
   ↓
💡 Lighthouse CI Audit (3 runs)
   ↓
🧹 Container Cleanup
   ↓
📊 Results Summary
```

---

### 3. **Performance Budgets**

**Resource Size Budgets:**

| Resource Type | Budget (KB) | Purpose             |
| ------------- | ----------- | ------------------- |
| JavaScript    | 500         | Script bundle size  |
| Images        | 300         | Total image assets  |
| CSS           | 100         | Stylesheet size     |
| Fonts         | 150         | Web font files      |
| HTML          | 50          | Document size       |
| **Total**     | **1,200**   | Overall page weight |

**Resource Count Budgets:**

| Resource Type | Max Count | Purpose            |
| ------------- | --------- | ------------------ |
| Scripts       | 15        | JS file count      |
| Images        | 20        | Image file count   |
| Stylesheets   | 10        | CSS file count     |
| Third-party   | 10        | External resources |
| **Total**     | **60**    | Total requests     |

---

## 🚀 How It Works

### Lighthouse CI Workflow

```mermaid
graph TD
    A[PR Created/Updated] --> B[Build Docker Image]
    B --> C[Start Container Port 8080]
    C --> D[Smoke Test]
    D --> E[Security Headers Check]
    E --> F[Lighthouse CI - Run 3 Audits]
    F --> G{Scores Meet Thresholds?}
    G -->|Accessibility < 90%| H[Fail Build]
    G -->|Other Warnings| I[Show Warnings]
    G -->|All Pass| J[Continue]
    H --> K[Cleanup Container]
    I --> K
    J --> K
    K --> L[Upload Artifacts]
    L --> M[Display Summary]
```

### Audit Process

**Step 1: Collection (3 runs)**

```bash
Run 1: Desktop audit (1350x940)
Run 2: Desktop audit (1350x940)
Run 3: Desktop audit (1350x940)

Aggregation:
- Performance: Median of 3 runs
- Accessibility: Worst of 3 runs (pessimistic)
- Best Practices: Median of 3 runs
- SEO: Median of 3 runs
```

**Step 2: Assertions**

```bash
Check each category against thresholds:
✅ Accessibility >= 90% (ERROR if fails)
⚠️  Performance >= 75% (WARN if fails)
⚠️  Best Practices >= 85% (WARN if fails)
⚠️  SEO >= 80% (WARN if fails)
```

**Step 3: Budget Validation**

```bash
Compare actual vs budget:
- Resource sizes (KB)
- Resource counts
- Core Web Vitals timing
```

**Step 4: Results**

```bash
Generate:
- HTML reports (artifacts)
- JSON results
- Summary in workflow logs
- Optional: Upload to Lighthouse CI server
```

---

## 📋 Configuration Details

### lighthouserc.json

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:8080"],
      "numberOfRuns": 3,
      "settings": {
        "preset": "desktop",
        "formFactor": "desktop",
        "onlyCategories": ["performance", "accessibility", "best-practices", "seo"]
      }
    },
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:performance": ["warn", { "minScore": 0.75 }]
        // ... more assertions
      }
    },
    "upload": {
      "target": "temporary-public-storage"
    }
  }
}
```

**Key Settings:**

- **numberOfRuns: 3** - Reduces variance, gets median
- **preset: desktop** - Desktop performance profile
- **onlyCategories** - Skips PWA audit (not applicable)
- **temporary-public-storage** - Free 7-day storage for reports

### lighthouse-budget.json

```json
[
  {
    "path": "/*",
    "resourceSizes": [
      { "resourceType": "script", "budget": 500 },
      { "resourceType": "total", "budget": 1200 }
    ],
    "timings": [
      { "metric": "interactive", "budget": 5000 },
      { "metric": "first-contentful-paint", "budget": 2000 }
    ]
  }
]
```

**Budget Types:**

- **resourceSizes** - Size limits in KB
- **resourceCounts** - Number of requests
- **timings** - Performance metrics in ms

---

## 📊 Understanding Results

### Lighthouse Scores (0-100)

**Scoring:**

- **90-100**: 🟢 **Good** - No action needed
- **75-89**: 🟡 **Moderate** - Consider improvements
- **50-74**: 🟠 **Needs Work** - Address issues
- **0-49**: 🔴 **Poor** - Critical issues

**Category Breakdown:**

#### 1. Performance (75% minimum)

**Metrics Measured:**

- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Total Blocking Time (TBT)
- Cumulative Layout Shift (CLS)
- Speed Index
- Time to Interactive (TTI)

**Impact:**

- User experience
- Page load speed
- Engagement rates
- SEO rankings

#### 2. Accessibility (90% minimum - CRITICAL)

**Metrics Measured:**

- ARIA attributes
- Color contrast
- Focus management
- Keyboard navigation
- Screen reader support
- Semantic HTML

**Impact:**

- Legal compliance (ADA, WCAG)
- Usability for disabled users
- SEO (semantic HTML)

**⚠️ CRITICAL: Build fails if accessibility < 90%**

#### 3. Best Practices (85% minimum)

**Metrics Measured:**

- HTTPS usage
- Security headers
- Console errors
- Deprecated APIs
- Image aspect ratios
- Browser compatibility

**Impact:**

- Security posture
- Browser compatibility
- Future-proofing

#### 4. SEO (80% minimum)

**Metrics Measured:**

- Meta tags
- Mobile-friendliness
- Structured data
- Crawlability
- Link quality

**Impact:**

- Search rankings
- Discoverability
- Social sharing

---

## 🔍 Viewing Results

### 1. **GitHub Actions Artifacts**

**How to Access:**

```bash
1. Go to GitHub Actions tab
2. Click on workflow run
3. Scroll to "Artifacts" section
4. Download "lighthouse-results.zip"
5. Extract and open HTML reports
```

**What You'll See:**

```
lighthouse-results/
├── localhost_8080-_-2024_01_15_12_34_56.report.html
├── localhost_8080-_-2024_01_15_12_34_57.report.html
├── localhost_8080-_-2024_01_15_12_34_58.report.html
├── manifest.json
└── assertion-results.json
```

### 2. **Workflow Logs**

**Example Output:**

```bash
============================================
💡 Lighthouse Audit Summary
============================================

✅ Lighthouse audit completed successfully

📊 View detailed reports:
   - Check job artifacts for HTML reports
   - Review Lighthouse CI dashboard (if configured)

📝 Assertion Results:
  WARN: first-contentful-paint - First Contentful Paint
  PASS: categories:accessibility - Accessibility
  PASS: categories:performance - Performance
  WARN: largest-contentful-paint - Largest Contentful Paint

============================================
```

### 3. **Temporary Public Storage**

**Access Reports Online:**

```bash
# Lighthouse CI uploads reports to temporary storage
# Links appear in workflow logs

Example:
https://storage.googleapis.com/lighthouse-infrastructure.appspot.com/...

# Reports available for 7 days
# No authentication required
```

---

## 🛠️ Customizing Thresholds

### Adjusting Score Requirements

**Edit `lighthouserc.json`:**

```json
{
  "ci": {
    "assert": {
      "assertions": {
        // Make accessibility more strict
        "categories:accessibility": [
          "error",
          { "minScore": 0.95 } // Changed from 0.90
        ],

        // Relax performance temporarily
        "categories:performance": [
          "warn",
          { "minScore": 0.7 } // Changed from 0.75
        ]
      }
    }
  }
}
```

### Adjusting Performance Budgets

**Edit `lighthouse-budget.json`:**

```json
[
  {
    "resourceSizes": [
      {
        "resourceType": "script",
        "budget": 600 // Increased from 500 KB
      }
    ],
    "timings": [
      {
        "metric": "interactive",
        "budget": 4000 // Decreased from 5000 ms
      }
    ]
  }
]
```

### Adding Custom Assertions

```json
{
  "ci": {
    "assert": {
      "assertions": {
        // Add specific audit checks
        "viewport": ["error"],
        "document-title": ["error"],
        "meta-description": ["warn"],
        "color-contrast": ["error"],
        "button-name": ["error"]
      }
    }
  }
}
```

---

## 🐛 Troubleshooting

### Common Issues

#### 1. **Lighthouse Fails to Connect**

**Symptom:**

```
Error: Failed to connect to http://localhost:8080
```

**Solution:**

```bash
# Check container is running
docker ps

# Verify port mapping
docker port <container-id>

# Test connectivity
curl -I http://localhost:8080

# Check workflow - ensure container kept running
# Look for: echo "CONTAINER_ID=$CONTAINER_ID" >> $GITHUB_ENV
```

#### 2. **Accessibility Score Too Low**

**Symptom:**

```
ERROR: categories:accessibility - Expected >= 0.90, got 0.85
```

**Solution:**

```bash
1. Download HTML report from artifacts
2. Open in browser
3. Check "Accessibility" section
4. Fix failing audits:
   - Add ARIA labels
   - Fix color contrast
   - Add alt text to images
   - Fix heading hierarchy
5. Re-run locally:
   npm install -g @lhci/cli
   lhci autorun --config=lighthouserc.json
```

#### 3. **Performance Budget Exceeded**

**Symptom:**

```
WARN: Budget exceeded for script resources: 520 KB > 500 KB
```

**Solution:**

```bash
# Option 1: Optimize bundle
npm run build -- --source-map
npm install -g webpack-bundle-analyzer
webpack-bundle-analyzer dist/stats.json

# Option 2: Adjust budget (temporary)
# Edit lighthouse-budget.json
{
  "resourceType": "script",
  "budget": 600  // Increased from 500
}

# Option 3: Code splitting
# Review Angular lazy loading
# Split large modules
```

#### 4. **Inconsistent Scores**

**Symptom:**

```
Run 1: Performance 85
Run 2: Performance 72
Run 3: Performance 89
```

**Solution:**

```bash
# Increase number of runs for more stable median
# Edit lighthouserc.json:
{
  "collect": {
    "numberOfRuns": 5  // Increased from 3
  }
}

# Or use pessimistic aggregation
{
  "assertions": {
    "categories:performance": [
      "warn",
      {
        "minScore": 0.75,
        "aggregationMethod": "pessimistic"  // Use worst score
      }
    ]
  }
}
```

---

## 📈 Continuous Improvement

### Performance Optimization Tips

**1. Reduce JavaScript Bundle Size**

```bash
# Enable production builds
ng build --configuration=production

# Use lazy loading
const routes: Routes = [
  {
    path: 'feature',
    loadChildren: () => import('./feature/feature.module')
  }
];

# Tree shaking - remove unused code
# Already enabled in Angular production builds
```

**2. Optimize Images**

```bash
# Use WebP format
# Compress images
# Lazy load images

<img loading="lazy" src="image.jpg" alt="Description">
```

**3. Minimize Third-Party Scripts**

```bash
# Audit third-party impact
Lighthouse → "Minimize third-party usage"

# Load non-critical scripts async
<script async src="analytics.js"></script>
```

**4. Optimize CSS**

```bash
# Remove unused CSS
npm install -D purgecss

# Inline critical CSS
# Extract above-the-fold styles
```

### Accessibility Improvements

**1. Semantic HTML**

```html
<!-- BAD -->
<div onClick="submit()">Submit</div>

<!-- GOOD -->
<button type="submit">Submit</button>
```

**2. ARIA Labels**

```html
<!-- BAD -->
<button><i class="icon-search"></i></button>

<!-- GOOD -->
<button aria-label="Search">
  <i class="icon-search" aria-hidden="true"></i>
</button>
```

**3. Color Contrast**

```css
/* BAD - 3:1 contrast */
color: #999; /* on white background */

/* GOOD - 7:1 contrast */
color: #595959; /* on white background */
```

**4. Keyboard Navigation**

```typescript
// Ensure all interactive elements are keyboard accessible
@HostListener('keydown.enter', ['$event'])
@HostListener('keydown.space', ['$event'])
onActivate(event: KeyboardEvent) {
  this.onClick();
}
```

---

## 🔗 Integration with Quality Dashboard

### Combining Security + Performance + Accessibility

**Complete Quality Pipeline:**

```bash
1. ✅ Unit Tests (npm test)
2. ✅ SonarQube Analysis (code quality)
3. ✅ Docker Build
4. ✅ Smoke Test (functionality)
5. ✅ Security Headers (protection)
6. ✅ Lighthouse CI (performance + a11y)
7. ✅ Deploy
```

**All Gates Must Pass:**

- Unit tests pass
- SonarQube Quality Gate pass
- Smoke test success
- Security headers present
- **Accessibility >= 90%** (CRITICAL)
- Performance >= 75% (warning)

---

## 📚 Additional Resources

### Official Documentation

- [Lighthouse CI Docs](https://github.com/GoogleChrome/lighthouse-ci)
- [Lighthouse Scoring Guide](https://web.dev/performance-scoring/)
- [Web Vitals](https://web.dev/vitals/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

### Tools

- [Lighthouse Chrome Extension](https://chrome.google.com/webstore/detail/lighthouse/)
- [PageSpeed Insights](https://pagespeed.web.dev/)
- [WebPageTest](https://www.webpagetest.org/)
- [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance/)

### Testing Locally

**Install Lighthouse CI:**

```bash
npm install -g @lhci/cli
```

**Run Audit:**

```bash
# Start your dev server
npm start

# Run Lighthouse
lhci autorun --config=lighthouserc.json

# Or test specific URL
lighthouse http://localhost:4300 --view
```

**Run Before Committing:**

```bash
# Build production
npm run build:production

# Serve production build
npx http-server dist/dashboard -p 8080

# Run Lighthouse
lhci autorun
```

---

## ✅ Checklist

### For Developers

- [ ] Run Lighthouse locally before pushing
- [ ] Fix accessibility issues (critical)
- [ ] Optimize performance (warnings)
- [ ] Check artifacts for detailed reports
- [ ] Address budget overages

### For Reviewers

- [ ] Check Lighthouse results in PR
- [ ] Verify no accessibility regressions
- [ ] Review performance impact
- [ ] Approve if all gates pass

### For DevOps

- [ ] Lighthouse CI running in all workflows
- [ ] Artifacts uploaded successfully
- [ ] Thresholds appropriate for project
- [ ] Historical trends monitored

---

## 🎯 Summary

**✅ What Was Implemented:**

- Automated Lighthouse CI in GitHub Actions
- Performance budgets (1.2 MB total, 500 KB JS)
- Accessibility enforcement (90% minimum, fails build)
- Core Web Vitals monitoring
- Detailed HTML reports in artifacts

**✅ Benefits:**

- 🚀 Prevents performance regressions
- ♿ Enforces accessibility standards
- 📊 Provides actionable insights
- 🤖 Fully automated, zero maintenance
- 🔍 Catches issues before production

**✅ Effort Required:**

- ⏱️ **10 minutes** implementation
- 🟢 **Low effort** (leveraged existing smoke test)
- 🚀 **Zero maintenance** (runs automatically)

**✅ Impact:**

- 🎯 **High** - Enforces quality standards
- ♿ **Critical** - Accessibility compliance
- 📈 **Measurable** - Clear metrics
- 🏆 **Industry standard** - Google Lighthouse

---

**Generated:** 2026-09-28  
**Version:** 1.0  
**Status:** ✅ Production Ready
