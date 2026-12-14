/**
 * StackCost Global Site & Monetization Configuration
 * --------------------------------------------------
 * Edit ONLY this file and `src/config/affiliates.ts` to rebrand, connect your domain,
 * turn on Google AdSense / A-ADS (BTC) display ads, or add your BTC sponsorship wallet.
 */

export const SITE = {
  name: 'StackCost',
  tagline: 'Developer AI & SaaS Cost Calculators and Pricing Benchmarks',
  description:
    'Independent interactive cost calculators and verified 2026 pricing benchmarks for LLM APIs, workflow automation (Zapier, Make, n8n), AI coding IDEs, cloud GPUs, and SaaS payment fees.',
  url: 'https://stackcost.pages.dev',
  email: 'hello@stackcost.dev',
  twitterHandle: '@stackcost_dev',
  lastVerifiedDate: 'December 2026',
  lastVerifiedISO: '2026-12-14',
  defaultOgImage: '/images/og-default.jpg',
};

export const MONETIZATION = {
  /**
   * 1. Google AdSense (Mainland China personal accounts supported via SWIFT USD Wire to CMB/ICBC/BOC)
   * Leave empty ('') before approval; once approved, paste your 'ca-pub-xxxxxxxxxxxxxxxx' ID
   * and slot IDs below. AdSlot components stay completely hidden with zero layout shift until configured.
   */
  adsenseClientId: '',
  adsenseSlots: {
    topLeaderboard: '',
    inArticle: '',
    sidebar: '',
    belowCalculator: '',
  },

  /**
   * 2. A-ADS (Bitcoin / Crypto Display Network — Instant Day-1 Monetization while waiting for AdSense)
   * Sign up at https://aads.com with a BTC address (zero KYC/foreign bank required).
   * Paste your numeric ad unit ID below (e.g. '2345678') to enable BTC-paying tech banners.
   */
  aAdsUnitId: '',

  /**
   * 3. Direct BTC / Lightning / Sponsor Slot (Zero middleman fees, ideal for B2B devtool sponsorships)
   * Replace with your own BTC on-chain address or Lightning address when live.
   */
  cryptoSupport: {
    enabled: true,
    btcAddress: 'bc1q-replace-with-your-btc-address-before-deploy',
    lightningAddress: 'tips@stackcost.dev',
    usdtTrc20Address: '',
    sponsorEmail: 'sponsors@stackcost.dev',
    monthlySponsorPriceUsd: 250,
  },

  /**
   * 4. Optional Paid Digital Kit / CSV Export Upsell via Creem.io (Supports China ID -> Alipay / Stablecoin payout)
   * Paste your Creem checkout link if you later attach a paid spreadsheet/benchmark pack.
   */
  proExportCheckoutUrl: '',
};

export const ANALYTICS = {
  // Cloudflare Web Analytics token (100% free, privacy-friendly, no cookie banner needed)
  cloudflareBeaconToken: '',
  // Optional Google Analytics 4 measurement ID (e.g. 'G-XXXXXXXXXX')
  ga4MeasurementId: '',
  // Optional Plausible domain
  plausibleDomain: '',
};
