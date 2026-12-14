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
  url: 'https://stackcost-dev.pages.dev',
  email: 'eragonalcatraz2@gmail.com',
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
    btcAddress: 'bc1qqzjtypcj4mf0j0yrmm4h2ekqm2a40e2uk9lg3a',
    evmBaseAddress: '0xED261c7431667c91ef28C1320Ff97cF962689710',
    lightningAddress: '',
    usdtTrc20Address: '',
    sponsorEmail: 'eragonalcatraz2@gmail.com',
    monthlySponsorPriceUsd: 250,
  },

  /**
   * 3b. x402 Machine-to-Machine USDC Micropayments on Base Mainnet (eip155:8453)
   * Zero API key / zero KYC via PayAI Facilitator (`https://facilitator.payai.network`)
   */
  x402: {
    enabled: true,
    facilitatorUrl: 'https://facilitator.payai.network',
    network: 'eip155:8453',
    payTo: '0xED261c7431667c91ef28C1320Ff97cF962689710',
    liveModelsPriceUsd: '$0.002',
    endpointPath: '/api/v1/live-models',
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
