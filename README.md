# StackCost — Developer AI & SaaS Cost Calculators + Affiliate SEO Site

A zero-cost-to-host **Astro 5 + React + Tailwind CSS** static publication featuring **5 interactive cost calculators**, **10 head-to-head comparison benchmarks**, **8 engineering FinOps guides**, and **16 programmatic tool pricing teardowns** (51 statically generated, Schema-enriched HTML pages total).

## Quick Commands

```bash
npm install
npm run dev          # Start local dev server at http://localhost:4321
npm run build        # Build full static production site into dist/
npm run audit:site   # Audit all HTML pages, SEO tags, JSON-LD, OG images & internal links
npm run preview      # Preview production build locally
```

## Centralized Configuration (Only Edit 2 Files!)

- [`src/config/site.ts`](src/config/site.ts): Domain, branding, Google AdSense ID, A-ADS (BTC) ad unit ID, Bitcoin/Lightning sponsor address, and Cloudflare Web Analytics token.
- [`src/config/affiliates.ts`](src/config/affiliates.ts): Single source of truth for all partner/affiliate URLs across every calculator and guide (pre-curated for Payoneer / PingPong / Alipay / BTC payouts — zero Stripe dependency).

## Launch & Monetization Documentation

- [`docs/LAUNCH_AND_MONETIZATION_PLAYBOOK.md`](docs/LAUNCH_AND_MONETIZATION_PLAYBOOK.md): Complete Chinese step-by-step guide covering Cloudflare Pages $0 deployment, Mainland China Google AdSense SWIFT wire payout, Payoneer/PingPong affiliate setup, A-ADS BTC ads, and 30-day SEO launch checklist.
- [`docs/DISTRIBUTION_KIT.md`](docs/DISTRIBUTION_KIT.md): Ready-to-post English Show HN, Reddit (`r/n8n`, `r/SaaS`, `r/LocalLLaMA`), X thread, and Dev.to launch templates.
