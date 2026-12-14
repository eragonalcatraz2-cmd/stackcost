/**
 * Verified December 2026 Payment / Merchant of Record (MoR) & SaaS Infrastructure Pricing
 * Note: Lemon Squeezy announced its standalone wind-down ending March 31, 2027 (migrating to Stripe Managed Payments).
 */

export interface PaymentProviderFee {
  id: string;
  name: string;
  type: 'Merchant of Record (MoR)' | 'Direct Processor';
  statusBadge: string;
  monthlyBaseUsd: number;
  percentFee: number; // e.g. 0.05 = 5%
  fixedFeeUsd: number; // e.g. 0.50
  intlCardExtraPercent: number; // e.g. 0.015 = +1.5%
  subscriptionExtraPercent: number; // e.g. 0.007 = +0.7% Stripe Billing
  taxAddonPercent: number; // e.g. 0.005 = +0.5% Stripe Tax (0 for MoR since tax is included)
  globalTaxIncluded: boolean;
  payoutNotes: string;
  affiliateId?: string;
}

export const PAYMENT_PROVIDERS: PaymentProviderFee[] = [
  {
    id: 'stripe-standard',
    name: 'Stripe (Direct + Billing + Tax)',
    type: 'Direct Processor',
    statusBadge: 'Lowest Raw Rate (You File Tax)',
    monthlyBaseUsd: 0,
    percentFee: 0.029,
    fixedFeeUsd: 0.3,
    intlCardExtraPercent: 0.015,
    subscriptionExtraPercent: 0.007, // Stripe Billing
    taxAddonPercent: 0.005, // Stripe Tax calculation (remittance still your legal burden)
    globalTaxIncluded: false,
    payoutNotes: 'Requires local Stripe-supported entity/bank. You remain legally responsible for global VAT/GST filings.',
  },
  {
    id: 'stripe-managed',
    name: 'Stripe Managed Payments (MoR)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Lemon Squeezy Successor',
    monthlyBaseUsd: 0,
    percentFee: 0.064, // 2.9% + 3.5% MoR surcharge
    fixedFeeUsd: 0.3,
    intlCardExtraPercent: 0.015,
    subscriptionExtraPercent: 0,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'Adds +3.5% MoR layer on top of standard 2.9% + $0.30. Convenient inside Stripe, pricier than Creem/Polar.',
  },
  {
    id: 'creem',
    name: 'Creem.io (MoR)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Lowest Flat MoR + Alipay/USDC',
    monthlyBaseUsd: 0,
    percentFee: 0.039,
    fixedFeeUsd: 0.4,
    intlCardExtraPercent: 0,
    subscriptionExtraPercent: 0,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'Flat 3.9% + $0.40, $0/mo. Supports bank wire ($7 or 1%), stablecoin (2%), and Alipay for solo indie devs.',
    affiliateId: 'creem',
  },
  {
    id: 'polar-starter',
    name: 'Polar.sh (Starter MoR)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Dev-First ($0/mo)',
    monthlyBaseUsd: 0,
    percentFee: 0.05,
    fixedFeeUsd: 0.5,
    intlCardExtraPercent: 0.015,
    subscriptionExtraPercent: 0,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'Best under $1,380/mo GMV. Switch to Polar Pro ($20/mo, 3.8% + $0.40) once past breakeven.',
    affiliateId: 'polar',
  },
  {
    id: 'polar-pro',
    name: 'Polar.sh (Pro MoR)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Wins Above $1.4k/mo',
    monthlyBaseUsd: 20,
    percentFee: 0.038,
    fixedFeeUsd: 0.4,
    intlCardExtraPercent: 0.015,
    subscriptionExtraPercent: 0,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'Growth ($100/mo -> 3.6% + $0.35) and Scale ($400/mo -> 3.4% + $0.30) lower fees further at high GMV.',
    affiliateId: 'polar',
  },
  {
    id: 'paddle',
    name: 'Paddle Billing (MoR)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Established SaaS MoR',
    monthlyBaseUsd: 0,
    percentFee: 0.05,
    fixedFeeUsd: 0.5,
    intlCardExtraPercent: 0, // Bundled into 5% + $0.50 (FX markup 2-3% on non-USD payouts)
    subscriptionExtraPercent: 0,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'All-in 5% + $0.50 with Payoneer / Wire payouts. Strong B2B invoicing & subscription dunning.',
    affiliateId: 'paddle',
  },
  {
    id: 'lemon-squeezy-legacy',
    name: 'Lemon Squeezy (Sunsetting Mar 2027)',
    type: 'Merchant of Record (MoR)',
    statusBadge: 'Migrate Before Mar 2027',
    monthlyBaseUsd: 0,
    percentFee: 0.05,
    fixedFeeUsd: 0.5,
    intlCardExtraPercent: 0.015,
    subscriptionExtraPercent: 0.005,
    taxAddonPercent: 0,
    globalTaxIncluded: true,
    payoutNotes: 'Standalone processing winds down March 31, 2027. Plan migration to Polar, Creem, Paddle, or Stripe Managed.',
  },
];

export interface InfraStackOption {
  id: string;
  layer: 'hosting' | 'database';
  name: string;
  affiliateId?: string;
  calculateMonthlyCost: (params: {
    teamSeats: number;
    bandwidthGb: number;
    mau: number;
    dbStorageGb: number;
    computeHours: number;
  }) => { monthlyUsd: number; planName: string; breakdown: string };
}

export const HOSTING_PLATFORMS: InfraStackOption[] = [
  {
    id: 'cloudflare',
    layer: 'hosting',
    name: 'Cloudflare Pages + Workers',
    affiliateId: 'cloudflare',
    calculateMonthlyCost: ({ bandwidthGb, mau }) => {
      const estRequestsM = (mau * 45) / 1_000_000;
      if (estRequestsM <= 3 && bandwidthGb <= 500) {
        return {
          monthlyUsd: 0,
          planName: 'Pages Free + Workers Free',
          breakdown: 'Unlimited static egress ($0 bandwidth fees) + 100k Worker req/day.',
        };
      }
      const extraReqM = Math.max(0, estRequestsM - 10);
      const cost = 5 + extraReqM * 0.3;
      return {
        monthlyUsd: Number(cost.toFixed(2)),
        planName: 'Workers Paid ($5/mo)',
        breakdown: `$5 base (10M req + unlimited static egress) + $${(extraReqM * 0.3).toFixed(2)} extra requests.`,
      };
    },
  },
  {
    id: 'vercel',
    layer: 'hosting',
    name: 'Vercel Pro',
    calculateMonthlyCost: ({ teamSeats, bandwidthGb }) => {
      const seatCost = Math.max(1, teamSeats) * 20;
      // 1 TB (1000 GB) included on Pro; extra Fast Data Transfer ~$0.15/GB
      const extraGb = Math.max(0, bandwidthGb - 1000);
      const egressOverage = extraGb * 0.15;
      const total = seatCost + egressOverage;
      return {
        monthlyUsd: Number(total.toFixed(2)),
        planName: `Pro (${Math.max(1, teamSeats)} seat${teamSeats > 1 ? 's' : ''})`,
        breakdown: `$${seatCost} seats (includes $${seatCost} usage credit + 1 TB transfer) + $${egressOverage.toFixed(2)} extra transfer.`,
      };
    },
  },
  {
    id: 'hetzner-coolify',
    layer: 'hosting',
    name: 'Self-Hosted VPS (Hetzner + Coolify)',
    affiliateId: 'hetzner',
    calculateMonthlyCost: ({ bandwidthGb, mau }) => {
      if (mau <= 50_000 && bandwidthGb <= 15_000) {
        return {
          monthlyUsd: 6.5,
          planName: 'Hetzner CX23 (2 vCPU / 4 GB)',
          breakdown: '€5.49 + €0.50 IPv4 with 20 TB free traffic included.',
        };
      }
      return {
        monthlyUsd: 19.5,
        planName: 'Hetzner CX43 (8 vCPU / 16 GB)',
        breakdown: 'Dedicated high-headroom VPS with 20 TB egress & zero per-seat tax.',
      };
    },
  },
  {
    id: 'hostinger-vps',
    layer: 'hosting',
    name: 'Hostinger KVM VPS (Docker/Coolify)',
    affiliateId: 'hostinger',
    calculateMonthlyCost: ({ mau }) => {
      if (mau <= 30_000) {
        return {
          monthlyUsd: 6.99,
          planName: 'Hostinger KVM 1/2',
          breakdown: 'Fixed monthly VPS rate with Docker templates and zero seat fees.',
        };
      }
      return {
        monthlyUsd: 14.99,
        planName: 'Hostinger KVM 4',
        breakdown: '4 vCPU / 16 GB RAM headroom for container apps + background workers.',
      };
    },
  },
];

export const DATABASE_PLATFORMS: InfraStackOption[] = [
  {
    id: 'supabase',
    layer: 'database',
    name: 'Supabase (Postgres + Auth + Storage)',
    affiliateId: 'supabase',
    calculateMonthlyCost: ({ mau, dbStorageGb, bandwidthGb }) => {
      if (mau <= 5_000 && dbStorageGb <= 0.5 && bandwidthGb <= 5) {
        return {
          monthlyUsd: 0,
          planName: 'Free Tier (auto-pauses after 7d idle)',
          breakdown: '500 MB DB, 50k MAU, 5 GB egress.',
        };
      }
      const extraMau = Math.max(0, mau - 100_000);
      const mauCost = extraMau * 0.00325;
      const extraDisk = Math.max(0, dbStorageGb - 8) * 0.125;
      const extraEgress = Math.max(0, bandwidthGb - 250) * 0.09;
      const total = 25 + mauCost + extraDisk + extraEgress;
      return {
        monthlyUsd: Number(total.toFixed(2)),
        planName: 'Pro ($25/mo org)',
        breakdown: `$25 base (8 GB disk, 100k MAU, 250 GB egress) + $${(mauCost + extraDisk + extraEgress).toFixed(2)} overages.`,
      };
    },
  },
  {
    id: 'neon',
    layer: 'database',
    name: 'Neon Serverless Postgres',
    calculateMonthlyCost: ({ dbStorageGb, bandwidthGb, computeHours }) => {
      if (dbStorageGb <= 5 && computeHours <= 100 && bandwidthGb <= 50) {
        return {
          monthlyUsd: 0,
          planName: 'Free (100 CU-hrs, 5 GB)',
          breakdown: 'Scales to zero automatically when idle.',
        };
      }
      const computeCost = computeHours * 0.106;
      const storageCost = dbStorageGb * 0.35;
      const egressCost = Math.max(0, bandwidthGb - 500) * 0.09;
      const total = computeCost + storageCost + egressCost;
      return {
        monthlyUsd: Number(total.toFixed(2)),
        planName: 'Launch Pay-As-You-Go',
        breakdown: `$${computeCost.toFixed(2)} compute (${computeHours} CU-hrs @ $0.106) + $${storageCost.toFixed(2)} storage + $${egressCost.toFixed(2)} egress.`,
      };
    },
  },
  {
    id: 'digitalocean-pg',
    layer: 'database',
    name: 'DigitalOcean Managed Postgres',
    affiliateId: 'digitalocean',
    calculateMonthlyCost: ({ dbStorageGb }) => {
      if (dbStorageGb <= 10) {
        return {
          monthlyUsd: 15,
          planName: 'Basic Managed DB (1 GB RAM / 10 GB)',
          breakdown: 'Flat predictable $15/mo managed Postgres with automated backups.',
        };
      }
      return {
        monthlyUsd: 60,
        planName: 'Production Managed DB (4 GB RAM / 60 GB)',
        breakdown: 'Dedicated resources with zero surprise egress spikes.',
      };
    },
  },
];
