---
name: yiyu-saas-landing
description: Design conversion-focused indie SaaS and digital product landing pages that pass Stripe, Creem, and Lemon Squeezy reviews; includes a compliance auditor script, 3-tier pricing template, and legal page templates.
---

# Yiyu SaaS Landing · 高转化落地页与支付过审工程包

Use this skill when building product homepages, pricing sections, paywalls, or checkout-linked websites for digital products and SaaS tools.

## Engineering Pack Contents
- [`scripts/audit-compliance.mjs`](scripts/audit-compliance.mjs): Audits a local codebase or live URL for visible pricing, `/terms`, `/privacy`, `/refund`, support email, and banned agency/consulting copy.
- [`templates/pricing-section.html`](templates/pricing-section.html): 3-tier anchor pricing section with working Monthly/Yearly toggle.
- [`templates/legal-pages.html`](templates/legal-pages.html): Payment-review-ready Terms of Service, Privacy Policy, and Refund Policy templates.

## 1. Payment-Review Compliance Guard (Stripe / Creem / Lemon Squeezy)
- **Strict Separation**: Never mix agency/freelancing/consulting copy on a self-serve SaaS or digital-product domain.
- **Custom Domain**: Always deploy to an owned domain/subdomain before applying for live payouts.
- **Required Footer Elements**: Visible pricing, Terms, Privacy, Refund links, and exact Support Email matching your payout dashboard.

## 2. Automated Pre-Submission Audit

```bash
# Audit local templates or built dist/
node skills/yiyu-saas-landing/scripts/audit-compliance.mjs ./dist

# Or audit a live staging/production URL
node skills/yiyu-saas-landing/scripts/audit-compliance.mjs https://yourbrand.com
```
