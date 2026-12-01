---
name: yiyu-saas-landing
description: Design conversion-focused indie SaaS and digital product landing pages that avoid payment-processor rejection (Creem, Lemon Squeezy, Stripe) and convert visitors without hype.
---

# Yiyu SaaS Landing · 高转化落地页与支付过审架构

Use this skill when building product homepages, pricing modals, paywalls, or checkout-linked websites for digital products and SaaS tools.

## 1. Above-the-Fold Rule (First 5 Seconds)
- State **who it is for + exact concrete outcome** in one crisp headline (no vague "Next-gen AI platform" filler).
- Include a **real interactive preview or live toy** above the fold so visitors experience value before signing up.

## 2. Payment-Review Compliance Guard (Creem / Lemon Squeezy / Stripe)
- **Strict Separation**: If the site sells self-serve digital products, software, or courses, **NEVER** include agency, freelancing, custom client work, or consulting copy anywhere on the domain.
- **Custom Domain**: Always deploy to an owned domain/subdomain (`book.yourbrand.com`), never a bare `*.vercel.app` or `*.github.io` link when applying for live payouts.
- **3 Required Elements**:
  1. Clear, visible pricing (e.g., `$29` / `¥199` one-time or monthly) and exact deliverables.
  2. Accessible **Terms of Service** and **Privacy Policy** routes or modals in the footer.
  3. Visible **Support Email** in the footer that matches the payout dashboard Support Email verbatim.

## 3. Honest Conversion & Paywall Structure
- Never fabricate user counts, fake testimonials, or fake countdown pressure.
- For content/tool paywalls, truncate paid payloads **server-side** and clearly state single-payment / no-auto-renewal terms where applicable.
