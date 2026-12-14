/**
 * StackCost Centralized Affiliate & Partner Hub
 * ---------------------------------------------
 * Tailored for global & Mainland China solo publishers (zero US LLC / zero Stripe required):
 * Every primary partner below supports at least one China-accessible payout route:
 *   - Payoneer / PingPong USD Receiving Account (Impact, CJ Affiliate, Direct Wire)
 *   - Direct Alipay / Stablecoin / Crypto Payout (Creem, crypto-native partners)
 *   - Referral Compute Credits (Hetzner, Vultr, Vast.ai, OpenRouter)
 *
 * HOW TO ACTIVATE EARNINGS:
 *   1. Apply to each program using the `signupUrl` listed in `docs/LAUNCH_AND_MONETIZATION_PLAYBOOK.md`.
 *   2. Replace `url` below with your personal affiliate tracking link.
 *   3. Rebuild & push — every CTA across all 50 pages updates automatically!
 */

export type PayoutRoute =
  | 'Payoneer / Wire (Direct)'
  | 'Payoneer via CJ Affiliate'
  | 'Payoneer via Impact'
  | 'Payoneer / Alipay / Stablecoin'
  | 'Payoneer / PayPal / PartnerStack'
  | 'Crypto / Credits / Direct';

export interface AffiliatePartner {
  id: string;
  name: string;
  category: 'automation' | 'vps' | 'llm' | 'gpu' | 'coding' | 'payments' | 'infra';
  tagline: string;
  badge: string;
  commissionSummary: string;
  payoutRoute: PayoutRoute;
  chinaFriendly: boolean;
  /** Replace with your affiliate tracking URL once approved */
  url: string;
  /** Official partner application page for your own reference (never rendered publicly) */
  signupUrl: string;
  ctaLabel: string;
  highlightMetric: string;
}

export const AFFILIATES: Record<string, AffiliatePartner> = {
  hostinger: {
    id: 'hostinger',
    name: 'Hostinger KVM VPS',
    category: 'vps',
    tagline: 'One-click n8n & Docker KVM VPS with generous NVMe storage and global datacenters.',
    badge: 'Best Budget Self-Host',
    commissionSummary: '40%+ per sale (30-day cookie)',
    payoutRoute: 'Payoneer / Wire (Direct)',
    chinaFriendly: true,
    url: 'https://www.hostinger.com/vps-hosting',
    signupUrl: 'https://www.hostinger.com/affiliates',
    ctaLabel: 'Deploy on Hostinger KVM',
    highlightMetric: 'From $6.49/mo promo',
  },
  digitalocean: {
    id: 'digitalocean',
    name: 'DigitalOcean',
    category: 'vps',
    tagline: 'Developer-first Droplets ($4+/mo), managed Postgres, and predictable per-second billing.',
    badge: 'Dev Favorite VPS',
    commissionSummary: '10% recurring for 12 months (CJ Affiliate)',
    payoutRoute: 'Payoneer via CJ Affiliate',
    chinaFriendly: true,
    url: 'https://www.digitalocean.com/',
    signupUrl: 'https://www.digitalocean.com/affiliate-program',
    ctaLabel: 'Start on DigitalOcean',
    highlightMetric: '$200 60-day trial credit',
  },
  hetzner: {
    id: 'hetzner',
    name: 'Hetzner Cloud',
    category: 'vps',
    tagline: 'Unbeatable EU/US price-performance: 2 vCPU, 4 GB RAM, 40 GB NVMe + 20 TB traffic.',
    badge: 'Lowest Infra Cost',
    commissionSummary: '€20 cloud credit per referral (high-trust anchor)',
    payoutRoute: 'Crypto / Credits / Direct',
    chinaFriendly: true,
    url: 'https://www.hetzner.com/cloud',
    signupUrl: 'https://www.hetzner.com/cloud',
    ctaLabel: 'View Hetzner Cloud',
    highlightMetric: '€5.49/mo + 20 TB egress',
  },
  make: {
    id: 'make',
    name: 'Make.com',
    category: 'automation',
    tagline: 'Visual multi-branch automation at up to 60–75% lower cost than Zapier at scale.',
    badge: 'Best No-Code Value',
    commissionSummary: '20%–35% recurring for 12 months',
    payoutRoute: 'Payoneer via Impact',
    chinaFriendly: true,
    url: 'https://www.make.com/en/pricing',
    signupUrl: 'https://www.make.com/en/partners-directory',
    ctaLabel: 'Try Make Free (1,000 Credits)',
    highlightMetric: 'From $12/mo (10k credits)',
  },
  n8n: {
    id: 'n8n',
    name: 'n8n Cloud',
    category: 'automation',
    tagline: 'Execution-based billing: 40-step AI agent workflows cost the same as 3-step flows.',
    badge: 'Best for AI Agents',
    commissionSummary: '30% recurring for 12 months (PartnerStack)',
    payoutRoute: 'Payoneer / PayPal / PartnerStack',
    chinaFriendly: true,
    url: 'https://n8n.io/pricing/',
    signupUrl: 'https://n8n.io/affiliates/',
    ctaLabel: 'Start n8n Cloud Trial',
    highlightMetric: '€20/mo (2,500 full runs)',
  },
  aimlapi: {
    id: 'aimlapi',
    name: 'AI/ML API Gateway',
    category: 'llm',
    tagline: 'Single OpenAI-compatible endpoint routing 200+ frontier & open-weight LLM models.',
    badge: 'Unified LLM Router',
    commissionSummary: '30% recurring (90-day cookie)',
    payoutRoute: 'Payoneer / Wire (Direct)',
    chinaFriendly: true,
    url: 'https://aimlapi.com/',
    signupUrl: 'https://aimlapi.com/affiliate-program',
    ctaLabel: 'Compare Unified LLM API',
    highlightMetric: '1 API key, 200+ models',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    category: 'llm',
    tagline: 'Instant fallback routing across OpenAI, Anthropic, Gemini, and DeepSeek with live uptime.',
    badge: 'Zero Lock-In',
    commissionSummary: 'High-trust developer tool (Pairs with AdSense & Crypto)',
    payoutRoute: 'Crypto / Credits / Direct',
    chinaFriendly: true,
    url: 'https://openrouter.ai/',
    signupUrl: 'https://openrouter.ai/',
    ctaLabel: 'Route Models on OpenRouter',
    highlightMetric: 'Auto-failover + Crypto top-up',
  },
  runpod: {
    id: 'runpod',
    name: 'RunPod Cloud GPUs',
    category: 'gpu',
    tagline: 'Per-second billing for RTX 4090, A100, and H100 Pods plus scale-to-zero Serverless GPUs.',
    badge: 'Best All-Round GPU',
    commissionSummary: '5% credits -> 10–12% cash via PartnerStack',
    payoutRoute: 'Payoneer / PayPal / PartnerStack',
    chinaFriendly: true,
    url: 'https://www.runpod.io/pricing',
    signupUrl: 'https://www.runpod.io/referral',
    ctaLabel: 'Launch RunPod GPU',
    highlightMetric: 'RTX 4090 from $0.34/hr',
  },
  vastai: {
    id: 'vastai',
    name: 'Vast.ai Marketplace',
    category: 'gpu',
    tagline: 'Lowest spot and on-demand GPU floor pricing via decentralized datacenter hosts.',
    badge: 'Lowest GPU Floor',
    commissionSummary: 'Referral credit + crypto-friendly billing',
    payoutRoute: 'Crypto / Credits / Direct',
    chinaFriendly: true,
    url: 'https://vast.ai/pricing',
    signupUrl: 'https://vast.ai/',
    ctaLabel: 'Browse Vast.ai GPUs',
    highlightMetric: 'H100 from $1.73/hr',
  },
  creem: {
    id: 'creem',
    name: 'Creem.io (MoR)',
    category: 'payments',
    tagline: 'Global Merchant of Record with 3.9% + $0.40 flat rate, global tax handling & Alipay/USDC payouts.',
    badge: 'Best Indie MoR Rate',
    commissionSummary: 'Partner referral + Alipay / Stablecoin payout supported',
    payoutRoute: 'Payoneer / Alipay / Stablecoin',
    chinaFriendly: true,
    url: 'https://www.creem.io/',
    signupUrl: 'https://www.creem.io/',
    ctaLabel: 'Explore Creem MoR',
    highlightMetric: '3.9% + $0.40, $0/mo',
  },
  paddle: {
    id: 'paddle',
    name: 'Paddle Billing',
    category: 'payments',
    tagline: 'Battle-tested SaaS Merchant of Record handling global VAT/Sales Tax, invoicing, and compliance.',
    badge: 'Top Lemon Squeezy Alt',
    commissionSummary: 'Partner referral program (Payoneer / Wire)',
    payoutRoute: 'Payoneer / Wire (Direct)',
    chinaFriendly: true,
    url: 'https://www.paddle.com/pricing',
    signupUrl: 'https://www.paddle.com/partners',
    ctaLabel: 'Compare Paddle MoR',
    highlightMetric: '5% + $0.50 all-in MoR',
  },
  polar: {
    id: 'polar',
    name: 'Polar.sh',
    category: 'payments',
    tagline: 'Developer-first open-source Merchant of Record with tiered volume discounts down to 3.4%.',
    badge: 'Best Dev MoR',
    commissionSummary: 'High-intent Lemon Squeezy migration anchor',
    payoutRoute: 'Payoneer / Wire (Direct)',
    chinaFriendly: true,
    url: 'https://polar.sh/',
    signupUrl: 'https://polar.sh/',
    ctaLabel: 'See Polar.sh Tiers',
    highlightMetric: 'Drops to 3.8% at $1.4k/mo',
  },
  cloudflare: {
    id: 'cloudflare',
    name: 'Cloudflare Workers & Pages',
    category: 'infra',
    tagline: 'Unlimited static bandwidth on Pages Free + $5/mo Workers with $0 egress fees.',
    badge: 'Zero Egress Fees',
    commissionSummary: 'Zero-cost stack anchor (boosts trust & page RPM)',
    payoutRoute: 'Crypto / Credits / Direct',
    chinaFriendly: true,
    url: 'https://developers.cloudflare.com/workers/platform/pricing/',
    signupUrl: 'https://www.cloudflare.com/partners/',
    ctaLabel: 'Deploy Free on Cloudflare',
    highlightMetric: '$0 egress, 10M req/$5',
  },
  supabase: {
    id: 'supabase',
    name: 'Supabase',
    category: 'infra',
    tagline: 'Open-source Postgres + Auth (100k MAU) + Storage + Realtime on one $25/mo Pro tier.',
    badge: 'All-in-One Backend',
    commissionSummary: 'High-RPM developer intent anchor',
    payoutRoute: 'Payoneer via Impact',
    chinaFriendly: true,
    url: 'https://supabase.com/pricing',
    signupUrl: 'https://supabase.com/partners',
    ctaLabel: 'Start Free on Supabase',
    highlightMetric: '100k MAU on $25/mo Pro',
  },
  vultr: {
    id: 'vultr',
    name: 'Vultr Cloud Compute',
    category: 'vps',
    tagline: '32 global cloud regions with predictable hourly billing, GPU nodes, and instant Docker apps.',
    badge: 'High Bounty VPS',
    commissionSummary: 'Up to $100 per qualified signup (CJ / Impact / Direct)',
    payoutRoute: 'Payoneer / Wire (Direct)',
    chinaFriendly: true,
    url: 'https://www.vultr.com/pricing/',
    signupUrl: 'https://www.vultr.com/affiliate/',
    ctaLabel: 'Test Vultr Cloud',
    highlightMetric: '32 regions + Cloud GPU',
  },
  cursor: {
    id: 'cursor',
    name: 'Cursor (Grok Build)',
    category: 'coding',
    tagline: 'AI-native code editor with metered usage pools from $8 Plus to $200 Ultra.',
    badge: 'Top AI IDE',
    commissionSummary: '20% recurring affiliate (where open) + high AdSense RPM',
    payoutRoute: 'Payoneer / PayPal / PartnerStack',
    chinaFriendly: true,
    url: 'https://cursor.com/pricing',
    signupUrl: 'https://cursor.com/',
    ctaLabel: 'Inspect Cursor Tiers',
    highlightMetric: 'From $8–$30/mo',
  },
};

export function getAffiliateUrl(partnerId: string, sourcePage = 'calculator'): string {
  const partner = AFFILIATES[partnerId];
  if (!partner) return '#';
  const separator = partner.url.includes('?') ? '&' : '?';
  return `${partner.url}${separator}utm_source=stackcost&utm_medium=referral&utm_campaign=${encodeURIComponent(sourcePage)}`;
}
