/**
 * Verified December 2026 Workflow Automation Pricing & Billing Mechanics
 * - Zapier bills per successful action TASK (triggers/filters = 0 tasks; actions/loops/AI steps = 1+ tasks each)
 * - Make.com bills per MODULE OPERATION / CREDIT (every trigger, filter, router, and action burns 1 credit)
 * - n8n Cloud bills per FULL WORKFLOW EXECUTION (regardless of whether the flow has 3 or 50 steps)
 * - n8n Self-Hosted (Community Edition) is free software — you pay only fixed VPS hosting + small DevOps overhead
 */

export interface TierBracket {
  upToUnits: number;
  monthlyPriceAnnual: number;
  monthlyPriceMonthly: number;
  planName: string;
}

export const ZAPIER_PRO_BRACKETS: TierBracket[] = [
  { upToUnits: 100, monthlyPriceAnnual: 0, monthlyPriceMonthly: 0, planName: 'Free (2-step only)' },
  { upToUnits: 750, monthlyPriceAnnual: 19.99, monthlyPriceMonthly: 29.99, planName: 'Professional 750' },
  { upToUnits: 2_000, monthlyPriceAnnual: 49, monthlyPriceMonthly: 73.5, planName: 'Professional 2K' },
  { upToUnits: 5_000, monthlyPriceAnnual: 89, monthlyPriceMonthly: 133.5, planName: 'Professional 5K' },
  { upToUnits: 10_000, monthlyPriceAnnual: 129, monthlyPriceMonthly: 193.5, planName: 'Professional 10K' },
  { upToUnits: 20_000, monthlyPriceAnnual: 189, monthlyPriceMonthly: 283.5, planName: 'Professional 20K' },
  { upToUnits: 50_000, monthlyPriceAnnual: 289, monthlyPriceMonthly: 433.5, planName: 'Professional 50K' },
  { upToUnits: 100_000, monthlyPriceAnnual: 499, monthlyPriceMonthly: 748.5, planName: 'Professional 100K' },
  { upToUnits: 200_000, monthlyPriceAnnual: 899, monthlyPriceMonthly: 1_348.5, planName: 'Professional 200K' },
  { upToUnits: 500_000, monthlyPriceAnnual: 1_699, monthlyPriceMonthly: 2_548.5, planName: 'Professional 500K' },
  { upToUnits: 1_000_000, monthlyPriceAnnual: 2_999, monthlyPriceMonthly: 4_498.5, planName: 'Professional 1M' },
];

export const ZAPIER_TEAM_SURCHARGE_ANNUAL = 49; // Base Team starts at $69/mo annual for 2K tasks vs $49 Pro
export const ZAPIER_OVERAGE_PER_1K_EST = 4.5;

export const MAKE_CORE_BRACKETS: TierBracket[] = [
  { upToUnits: 1_000, monthlyPriceAnnual: 0, monthlyPriceMonthly: 0, planName: 'Free (2 scenarios)' },
  { upToUnits: 10_000, monthlyPriceAnnual: 12, monthlyPriceMonthly: 16, planName: 'Core 10K' },
  { upToUnits: 20_000, monthlyPriceAnnual: 21, monthlyPriceMonthly: 28, planName: 'Core 20K' },
  { upToUnits: 40_000, monthlyPriceAnnual: 38, monthlyPriceMonthly: 51, planName: 'Core 40K' },
  { upToUnits: 80_000, monthlyPriceAnnual: 72, monthlyPriceMonthly: 96, planName: 'Core 80K' },
  { upToUnits: 150_000, monthlyPriceAnnual: 129, monthlyPriceMonthly: 172, planName: 'Core 150K' },
  { upToUnits: 300_000, monthlyPriceAnnual: 245, monthlyPriceMonthly: 325, planName: 'Core 300K' },
  { upToUnits: 500_000, monthlyPriceAnnual: 389, monthlyPriceMonthly: 519, planName: 'Core 500K' },
  { upToUnits: 1_000_000, monthlyPriceAnnual: 749, monthlyPriceMonthly: 999, planName: 'Core 1M' },
];

export const MAKE_PRO_MULTIPLIER = 1.75; // Pro starts at $21/mo vs Core $12/mo
export const MAKE_TEAMS_MULTIPLIER = 3.15; // Teams starts at $38/mo vs Core $12/mo

// Converted to USD at ~1 EUR = 1.08 USD for apples-to-apples comparison
export const EUR_TO_USD = 1.08;

export const N8N_CLOUD_BRACKETS: TierBracket[] = [
  { upToUnits: 2_500, monthlyPriceAnnual: 20 * EUR_TO_USD, monthlyPriceMonthly: 24 * EUR_TO_USD, planName: 'Starter (2.5K execs)' },
  { upToUnits: 10_000, monthlyPriceAnnual: 50 * EUR_TO_USD, monthlyPriceMonthly: 60 * EUR_TO_USD, planName: 'Pro (10K execs)' },
  { upToUnits: 50_000, monthlyPriceAnnual: 145 * EUR_TO_USD, monthlyPriceMonthly: 175 * EUR_TO_USD, planName: 'Pro 50K execs' },
  { upToUnits: 100_000, monthlyPriceAnnual: 270 * EUR_TO_USD, monthlyPriceMonthly: 325 * EUR_TO_USD, planName: 'Pro 100K execs' },
  { upToUnits: 250_000, monthlyPriceAnnual: 540 * EUR_TO_USD, monthlyPriceMonthly: 650 * EUR_TO_USD, planName: 'Business Scale' },
];

export interface SelfHostVpsOption {
  id: string;
  affiliateId: string;
  provider: string;
  planName: string;
  vcpu: number;
  ramGb: number;
  storageGb: number;
  monthlyUsd: number;
  maxExecutionsRecommended: number;
  notes: string;
}

export const N8N_SELF_HOST_VPS: SelfHostVpsOption[] = [
  {
    id: 'hetzner-cx23',
    affiliateId: 'hetzner',
    provider: 'Hetzner Cloud',
    planName: 'CX23 (2 vCPU / 4 GB RAM + IPv4)',
    vcpu: 2,
    ramGb: 4,
    storageGb: 40,
    monthlyUsd: 6.5, // €5.49 + €0.50 IPv4 converted
    maxExecutionsRecommended: 150_000,
    notes: '20 TB free traffic included; ideal for n8n + Postgres + Redis queue mode.',
  },
  {
    id: 'hostinger-kvm2',
    affiliateId: 'hostinger',
    provider: 'Hostinger KVM VPS',
    planName: 'KVM 1/2 (1-Click n8n Template)',
    vcpu: 2,
    ramGb: 4,
    storageGb: 50,
    monthlyUsd: 6.99,
    maxExecutionsRecommended: 120_000,
    notes: 'Includes 1-click Docker n8n installer; promo pricing requires 12–24mo term.',
  },
  {
    id: 'digitalocean-droplet',
    affiliateId: 'digitalocean',
    provider: 'DigitalOcean',
    planName: 'Basic Droplet (2 vCPU / 4 GB RAM)',
    vcpu: 2,
    ramGb: 4,
    storageGb: 80,
    monthlyUsd: 24.0,
    maxExecutionsRecommended: 150_000,
    notes: 'Per-second billing, simple backups, great US/global network latency.',
  },
  {
    id: 'hetzner-cx43',
    affiliateId: 'hetzner',
    provider: 'Hetzner Cloud (High Scale)',
    planName: 'CX43 (8 vCPU / 16 GB RAM)',
    vcpu: 8,
    ramGb: 16,
    storageGb: 160,
    monthlyUsd: 19.5,
    maxExecutionsRecommended: 1_000_000,
    notes: 'Multi-worker Redis queue cluster for agencies running 500k+ monthly runs.',
  },
];

export const AUTOMATION_PRESETS = [
  {
    id: 'solo-leadgen',
    label: 'Solo Agency Lead Gen',
    description: '4,000 runs/mo, 8 steps per workflow, 1 seat',
    monthlyRuns: 4_000,
    stepsPerRun: 8,
    teamSeats: 1,
    needsMultiStep: true,
  },
  {
    id: 'ecommerce-sync',
    label: 'E-Commerce Order & CRM Sync',
    description: '15,000 runs/mo, 6 steps per workflow, 3 team members',
    monthlyRuns: 15_000,
    stepsPerRun: 6,
    teamSeats: 3,
    needsMultiStep: true,
  },
  {
    id: 'ai-agent-pipeline',
    label: 'Heavy AI Agent Pipeline',
    description: '25,000 runs/mo, 18 steps per workflow (LLM + vector + Slack + CRM), 5 seats',
    monthlyRuns: 25_000,
    stepsPerRun: 18,
    teamSeats: 5,
    needsMultiStep: true,
  },
  {
    id: 'enterprise-ops',
    label: 'High-Volume SaaS Ops',
    description: '80,000 runs/mo, 12 steps per workflow, 10 seats',
    monthlyRuns: 80_000,
    stepsPerRun: 12,
    teamSeats: 10,
    needsMultiStep: true,
  },
];
