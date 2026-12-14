#!/usr/bin/env node
/**
 * StackCost MCP Server (Zero-Dependency Stdio JSON-RPC 2.0)
 * -----------------------------------------------------------
 * Gives Claude Code, Cursor, Windsurf, and Claude Desktop live 2026 cost math
 * backed by https://stackcost-dev.pages.dev/api/v1/pricing.json (with offline fallback).
 */

import readline from 'node:readline';

const LIVE_PRICING_URL = process.env.STACKCOST_API_URL || 'https://stackcost-dev.pages.dev/api/v1/pricing.json';
const BASE_WEB_URL = 'https://stackcost-dev.pages.dev';
const CACHE_TTL_MS = 1000 * 60 * 30;

// Embedded fallback snapshot in case the environment is offline
const FALLBACK_DATA = {
  verifiedDate: 'December 2026',
  datasets: {
    llmModels: [
      { id: 'openai-gpt6-astra', provider: 'OpenAI', name: 'GPT-6 Astra', tier: 'Flagship', inputPer1M: 10, cachedInputPer1M: 1, cacheWriteMultiplier: 1, outputPer1M: 50, longContextThreshold: 272000, longContextInputMultiplier: 2, longContextOutputMultiplier: 1.5, batchDiscountFactor: 0.5 },
      { id: 'openai-gpt61-sol', provider: 'OpenAI', name: 'GPT-6.1 Sol', tier: 'Workhorse', inputPer1M: 2, cachedInputPer1M: 0.1, cacheWriteMultiplier: 1, outputPer1M: 10, longContextThreshold: 272000, longContextInputMultiplier: 2, longContextOutputMultiplier: 1.5, batchDiscountFactor: 0.5 },
      { id: 'openai-gpt61-terra', provider: 'OpenAI', name: 'GPT-6.1 Terra', tier: 'Budget', inputPer1M: 1, cachedInputPer1M: 0.05, cacheWriteMultiplier: 1, outputPer1M: 5, longContextThreshold: 272000, longContextInputMultiplier: 2, longContextOutputMultiplier: 1.5, batchDiscountFactor: 0.5 },
      { id: 'claude-opus-55', provider: 'Anthropic', name: 'Claude Opus 5.5', tier: 'Flagship', inputPer1M: 4, cachedInputPer1M: 0.2, cacheWriteMultiplier: 1.25, outputPer1M: 20, batchDiscountFactor: 0.5 },
      { id: 'claude-sonnet-55', provider: 'Anthropic', name: 'Claude Sonnet 5.5', tier: 'Workhorse', inputPer1M: 2, cachedInputPer1M: 0.1, cacheWriteMultiplier: 1.25, outputPer1M: 10, batchDiscountFactor: 0.5 },
      { id: 'claude-haiku-55', provider: 'Anthropic', name: 'Claude Haiku 5.5', tier: 'Budget', inputPer1M: 0.1, cachedInputPer1M: 0.01, cacheWriteMultiplier: 1.25, outputPer1M: 0.5, batchDiscountFactor: 0.5 },
      { id: 'gemini-4-carbon', provider: 'Google Gemini', name: 'Gemini 4 Carbon / Argon', tier: 'Flagship', inputPer1M: 4, cachedInputPer1M: 0.2, cacheWriteMultiplier: 1, outputPer1M: 20, batchDiscountFactor: 0.5 },
      { id: 'gemini-4-neon', provider: 'Google Gemini', name: 'Gemini 4 Neon', tier: 'Workhorse', inputPer1M: 3, cachedInputPer1M: 0.15, cacheWriteMultiplier: 1, outputPer1M: 15, batchDiscountFactor: 0.5 },
      { id: 'gemini-38-flash', provider: 'Google Gemini', name: 'Gemini 3.8 Flash', tier: 'Workhorse', inputPer1M: 0.75, cachedInputPer1M: 0.075, cacheWriteMultiplier: 1, outputPer1M: 3.75, batchDiscountFactor: 0.5 },
      { id: 'gemini-31-flash-lite', provider: 'Google Gemini', name: 'Gemini 3.1 Flash-Lite', tier: 'Budget', inputPer1M: 0.25, cachedInputPer1M: 0.025, cacheWriteMultiplier: 1, outputPer1M: 1.5, batchDiscountFactor: 0.5 },
      { id: 'deepseek-v4-pro', provider: 'DeepSeek', name: 'DeepSeek V4 Pro', tier: 'Workhorse', inputPer1M: 1.32, cachedInputPer1M: 0.044, cacheWriteMultiplier: 1, outputPer1M: 3.96, batchDiscountFactor: 0.5, offPeakFactor: 0.5 },
      { id: 'deepseek-v41-flash', provider: 'DeepSeek', name: 'DeepSeek V4.1-Flash', tier: 'Budget', inputPer1M: 0.3, cachedInputPer1M: 0.006, cacheWriteMultiplier: 1, outputPer1M: 1.2, batchDiscountFactor: 0.5, offPeakFactor: 0.5 },
    ],
    automation: {
      zapierProBrackets: [
        { upToUnits: 100, monthlyPriceAnnual: 0, planName: 'Free' },
        { upToUnits: 750, monthlyPriceAnnual: 19.99, planName: 'Professional 750' },
        { upToUnits: 2000, monthlyPriceAnnual: 49, planName: 'Professional 2K' },
        { upToUnits: 5000, monthlyPriceAnnual: 89, planName: 'Professional 5K' },
        { upToUnits: 10000, monthlyPriceAnnual: 129, planName: 'Professional 10K' },
        { upToUnits: 20000, monthlyPriceAnnual: 189, planName: 'Professional 20K' },
        { upToUnits: 50000, monthlyPriceAnnual: 289, planName: 'Professional 50K' },
        { upToUnits: 100000, monthlyPriceAnnual: 499, planName: 'Professional 100K' },
        { upToUnits: 200000, monthlyPriceAnnual: 899, planName: 'Professional 200K' },
        { upToUnits: 500000, monthlyPriceAnnual: 1699, planName: 'Professional 500K' },
      ],
      makeCoreBrackets: [
        { upToUnits: 1000, monthlyPriceAnnual: 0, planName: 'Free' },
        { upToUnits: 10000, monthlyPriceAnnual: 12, planName: 'Core 10K' },
        { upToUnits: 20000, monthlyPriceAnnual: 21, planName: 'Core 20K' },
        { upToUnits: 40000, monthlyPriceAnnual: 38, planName: 'Core 40K' },
        { upToUnits: 80000, monthlyPriceAnnual: 72, planName: 'Core 80K' },
        { upToUnits: 150000, monthlyPriceAnnual: 129, planName: 'Core 150K' },
        { upToUnits: 300000, monthlyPriceAnnual: 245, planName: 'Core 300K' },
        { upToUnits: 500000, monthlyPriceAnnual: 389, planName: 'Core 500K' },
      ],
      n8nCloudBrackets: [
        { upToUnits: 2500, monthlyPriceAnnual: 21.6, planName: 'Starter (2.5K execs)' },
        { upToUnits: 10000, monthlyPriceAnnual: 54, planName: 'Pro (10K execs)' },
        { upToUnits: 50000, monthlyPriceAnnual: 156.6, planName: 'Pro 50K execs' },
        { upToUnits: 100000, monthlyPriceAnnual: 291.6, planName: 'Pro 100K execs' },
      ],
    },
    paymentProviders: [
      { id: 'creem', name: 'Creem.io (MoR)', monthlyBaseUsd: 0, percentFee: 0.039, fixedFeeUsd: 0.4, intlCardExtraPercent: 0, subscriptionExtraPercent: 0, taxAddonPercent: 0, globalTaxIncluded: true },
      { id: 'polar-starter', name: 'Polar.sh (Starter MoR)', monthlyBaseUsd: 0, percentFee: 0.05, fixedFeeUsd: 0.5, intlCardExtraPercent: 0.015, subscriptionExtraPercent: 0, taxAddonPercent: 0, globalTaxIncluded: true },
      { id: 'polar-pro', name: 'Polar.sh (Pro MoR)', monthlyBaseUsd: 20, percentFee: 0.038, fixedFeeUsd: 0.4, intlCardExtraPercent: 0.015, subscriptionExtraPercent: 0, taxAddonPercent: 0, globalTaxIncluded: true },
      { id: 'paddle', name: 'Paddle Billing (MoR)', monthlyBaseUsd: 0, percentFee: 0.05, fixedFeeUsd: 0.5, intlCardExtraPercent: 0, subscriptionExtraPercent: 0, taxAddonPercent: 0, globalTaxIncluded: true },
      { id: 'stripe-managed', name: 'Stripe Managed Payments (MoR)', monthlyBaseUsd: 0, percentFee: 0.064, fixedFeeUsd: 0.3, intlCardExtraPercent: 0.015, subscriptionExtraPercent: 0, taxAddonPercent: 0, globalTaxIncluded: true },
      { id: 'stripe-standard', name: 'Stripe Direct (+Billing+Tax)', monthlyBaseUsd: 0, percentFee: 0.029, fixedFeeUsd: 0.3, intlCardExtraPercent: 0.015, subscriptionExtraPercent: 0.007, taxAddonPercent: 0.005, globalTaxIncluded: false },
    ],
  },
};

let cachedPricing = null;
let lastFetchedAt = 0;

async function getPricingData() {
  const now = Date.now();
  if (cachedPricing && now - lastFetchedAt < CACHE_TTL_MS) {
    return { data: cachedPricing, source: 'live-cache' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(LIVE_PRICING_URL, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      cachedPricing = await res.json();
      lastFetchedAt = now;
      return { data: cachedPricing, source: 'live-api' };
    }
  } catch {
    // fallback quietly
  }
  return { data: cachedPricing || FALLBACK_DATA, source: 'embedded-fallback' };
}

function lookupBracket(units, brackets, overagePer1k) {
  for (const b of brackets) {
    if (units <= b.upToUnits) return { cost: b.monthlyPriceAnnual, planName: b.planName };
  }
  const top = brackets[brackets.length - 1];
  return {
    cost: top.monthlyPriceAnnual + ((units - top.upToUnits) / 1000) * overagePer1k,
    planName: `${top.planName} + overage`,
  };
}

const TOOLS = [
  {
    name: 'estimate_llm_api_cost',
    description:
      'Compare monthly and annual costs across OpenAI GPT-6, Claude 5.5, Google Gemini 4, and DeepSeek V4.1 with prompt caching, Batch 50% discounts, DeepSeek off-peak pricing, and >272K long-context multipliers.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyRequests: { type: 'number', description: 'Total monthly API requests (e.g. 50000)' },
        avgInputTokens: { type: 'number', description: 'Average input tokens per request (e.g. 2500)' },
        avgOutputTokens: { type: 'number', description: 'Average output + reasoning tokens per request (e.g. 450)' },
        cacheHitRatePct: { type: 'number', description: 'Prompt cache hit rate percentage 0-95 (default 70)' },
        useBatch: { type: 'boolean', description: 'Whether 50% async Batch API discount applies (default false)' },
        offPeakSharePct: { type: 'number', description: 'Percentage of DeepSeek traffic during off-peak/weekends 0-100 (default 40)' },
      },
      required: ['monthlyRequests', 'avgInputTokens', 'avgOutputTokens'],
    },
  },
  {
    name: 'compare_automation_tco',
    description:
      'Calculate true monthly and annual TCO across Zapier (tasks), Make.com (credits), n8n Cloud (executions), and Self-Hosted n8n on VPS ($6.50-$24/mo).',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyRuns: { type: 'number', description: 'Monthly workflow runs (e.g. 15000)' },
        stepsPerRun: { type: 'number', description: 'Average nodes/steps per workflow (e.g. 10)' },
        teamSeats: { type: 'number', description: 'Number of team seats (default 1)' },
      },
      required: ['monthlyRuns', 'stepsPerRun'],
    },
  },
  {
    name: 'compare_mor_payment_fees',
    description:
      'Compare true effective SaaS payment fees across Creem, Polar.sh, Paddle, Stripe Managed Payments (Lemon Squeezy 2027 successor), and Stripe Direct.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyGmvUsd: { type: 'number', description: 'Monthly gross revenue in USD (e.g. 10000)' },
        avgOrderValueUsd: { type: 'number', description: 'Average order or plan price in USD (e.g. 29)' },
        intlSharePct: { type: 'number', description: 'Non-US buyer percentage 0-100 (default 45)' },
        isSubscription: { type: 'boolean', description: 'Recurring subscription billing (default true)' },
      },
      required: ['monthlyGmvUsd', 'avgOrderValueUsd'],
    },
  },
  {
    name: 'gpu_vs_api_breakeven',
    description:
      'Calculate exact monthly output token breakeven between renting a 24/7 Cloud GPU (e.g. H100 $2.99/hr on RunPod Secure) vs paying commercial LLM API rates.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyOutputTokensM: { type: 'number', description: 'Monthly output tokens in millions (e.g. 120)' },
        apiOutputRatePer1M: { type: 'number', description: 'Target managed API output rate USD per 1M tokens (e.g. 10)' },
        gpuHourlyUsd: { type: 'number', description: 'Dedicated GPU hourly USD rate (default 2.99 for RunPod Secure H100)' },
      },
      required: ['monthlyOutputTokensM', 'apiOutputRatePer1M'],
    },
  },
];

async function handleToolCall(name, args = {}) {
  const { data, source } = await getPricingData();

  if (name === 'estimate_llm_api_cost') {
    const req = Math.max(1, Number(args.monthlyRequests) || 50000);
    const inp = Math.max(1, Number(args.avgInputTokens) || 2500);
    const out = Math.max(1, Number(args.avgOutputTokens) || 450);
    const cachePct = Math.max(0, Math.min(95, Number(args.cacheHitRatePct ?? 70)));
    const useBatch = Boolean(args.useBatch);
    const offPeakPct = Math.max(0, Math.min(100, Number(args.offPeakSharePct ?? 40)));

    const inM = (req * inp) / 1e6;
    const outM = (req * out) / 1e6;
    const cacheFrac = cachePct / 100;
    const offPeakFrac = offPeakPct / 100;

    const ranked = data.datasets.llmModels
      .map((m) => {
        const lc = Boolean(m.longContextThreshold && inp > m.longContextThreshold);
        const lcIn = lc ? (m.longContextInputMultiplier ?? 1) : 1;
        const lcOut = lc ? (m.longContextOutputMultiplier ?? 1) : 1;
        const timeMult = m.offPeakFactor ? 1 - offPeakFrac * (1 - m.offPeakFactor) : 1;
        const batchMult = useBatch ? m.batchDiscountFactor : 1;
        const writeMult = cacheFrac > 0 ? m.cacheWriteMultiplier : 1;
        const cost =
          (inM * (1 - cacheFrac) * m.inputPer1M * writeMult * lcIn +
            inM * cacheFrac * m.cachedInputPer1M * lcIn +
            outM * m.outputPer1M * lcOut) *
          timeMult *
          batchMult;
        return { model: m.name, provider: m.provider, tier: m.tier, monthlyUsd: Number(cost.toFixed(2)), longContextTriggered: lc };
      })
      .sort((a, b) => a.monthlyUsd - b.monthlyUsd);

    const shareUrl = `${BASE_WEB_URL}/calculators/llm-api-cost?req=${req}&in=${inp}&out=${out}&cache=${cachePct}&batch=${useBatch ? 1 : 0}&offpeak=${offPeakPct}`;
    return {
      source,
      verifiedDate: data.verifiedDate,
      interactiveUrlForOwner: shareUrl,
      workload: { monthlyRequests: req, avgInputTokens: inp, avgOutputTokens: out, cacheHitRatePct: cachePct, useBatch },
      cheapest: ranked[0],
      rankings: ranked,
      ownerTip: `Interactive slider & Markdown export: ${shareUrl}`,
    };
  }

  if (name === 'compare_automation_tco') {
    const runs = Math.max(100, Number(args.monthlyRuns) || 15000);
    const steps = Math.max(2, Number(args.stepsPerRun) || 10);
    const seats = Math.max(1, Number(args.teamSeats) || 1);

    const zapTasks = runs * Math.max(1, steps - 1);
    const zapLookup = lookupBracket(zapTasks, data.datasets.automation.zapierProBrackets, 4.5);
    const zapCost = seats > 1 ? Math.max(zapLookup.cost + 49, 69) : zapLookup.cost;

    const makeCredits = runs * steps;
    const makeBase = lookupBracket(makeCredits, data.datasets.automation.makeCoreBrackets, 0.9);
    const makeMult = seats > 1 ? 3.15 : steps > 10 ? 1.75 : 1;
    const makeCost = makeBase.cost * makeMult;

    const n8nCloud = lookupBracket(runs, data.datasets.automation.n8nCloudBrackets, 2.2);
    const n8nSelfHostMonthly = runs > 150000 ? 19.5 : 6.5;

    const shareUrl = `${BASE_WEB_URL}/calculators/automation-tco?runs=${runs}&steps=${steps}&seats=${seats}`;
    return {
      source,
      verifiedDate: data.verifiedDate,
      interactiveUrlForOwner: shareUrl,
      comparisonMonthlyUsd: [
        { platform: 'n8n Self-Hosted (Hetzner/Hostinger VPS)', monthlyUsd: n8nSelfHostMonthly, annualUsd: Number((n8nSelfHostMonthly * 12).toFixed(2)), billableUnits: `${runs} runs (unlimited steps)` },
        { platform: 'n8n Cloud', monthlyUsd: Number(n8nCloud.cost.toFixed(2)), annualUsd: Number((n8nCloud.cost * 12).toFixed(2)), billableUnits: `${runs} executions` },
        { platform: 'Make.com', monthlyUsd: Number(makeCost.toFixed(2)), annualUsd: Number((makeCost * 12).toFixed(2)), billableUnits: `${makeCredits} module credits` },
        { platform: 'Zapier', monthlyUsd: Number(zapCost.toFixed(2)), annualUsd: Number((zapCost * 12).toFixed(2)), billableUnits: `${zapTasks} action tasks` },
      ],
      annualSavingsSelfHostVsZapierUsd: Number(((zapCost - n8nSelfHostMonthly) * 12).toFixed(2)),
      ownerTip: `Interactive comparison & migration playbook: ${shareUrl} (Done-for-you stack audit & migration kit available at ${BASE_WEB_URL}/for-agents)`,
    };
  }

  if (name === 'compare_mor_payment_fees') {
    const gmv = Math.max(100, Number(args.monthlyGmvUsd) || 10000);
    const aov = Math.max(1, Number(args.avgOrderValueUsd) || 29);
    const intlFrac = Math.max(0, Math.min(100, Number(args.intlSharePct ?? 45))) / 100;
    const isSub = args.isSubscription !== false;
    const txCount = Math.max(1, Math.round(gmv / aov));

    const results = data.datasets.paymentProviders
      .map((p) => {
        const fee =
          p.monthlyBaseUsd +
          gmv * (p.percentFee + p.intlCardExtraPercent * intlFrac + (isSub ? p.subscriptionExtraPercent : 0) + p.taxAddonPercent) +
          txCount * p.fixedFeeUsd;
        return {
          provider: p.name,
          globalTaxIncluded: p.globalTaxIncluded,
          monthlyFeeUsd: Number(fee.toFixed(2)),
          effectiveRatePct: Number(((fee / gmv) * 100).toFixed(2)),
          annualFeeUsd: Number((fee * 12).toFixed(2)),
        };
      })
      .sort((a, b) => a.monthlyFeeUsd - b.monthlyFeeUsd);

    const shareUrl = `${BASE_WEB_URL}/calculators/saas-infra-mor-fees?gmv=${gmv}&aov=${aov}`;
    return {
      source,
      verifiedDate: data.verifiedDate,
      interactiveUrlForOwner: shareUrl,
      lemonSqueezyNotice: 'Standalone Lemon Squeezy processing ends March 31, 2027 (migrating toward 6.4%+$0.30 Stripe Managed Payments).',
      rankings: results,
      ownerTip: `Interactive MoR calculator: ${shareUrl}`,
    };
  }

  if (name === 'gpu_vs_api_breakeven') {
    const tokM = Math.max(1, Number(args.monthlyOutputTokensM) || 120);
    const apiRate = Math.max(0.1, Number(args.apiOutputRatePer1M) || 10);
    const gpuHr = Math.max(0.1, Number(args.gpuHourlyUsd ?? 2.99));
    const gpuMonth = gpuHr * 730;
    const apiMonth = tokM * apiRate;
    const breakevenM = gpuMonth / apiRate;
    const shareUrl = `${BASE_WEB_URL}/calculators/cloud-gpu-cost?tab=breakeven&tok=${tokM}`;

    return {
      source,
      verifiedDate: data.verifiedDate,
      interactiveUrlForOwner: shareUrl,
      managedApiMonthlyUsd: Number(apiMonth.toFixed(2)),
      dedicatedGpu24x7MonthlyUsd: Number(gpuMonth.toFixed(2)),
      breakevenOutputTokensM: Number(breakevenM.toFixed(1)),
      verdict: apiMonth < gpuMonth ? 'Managed API is cheaper at this volume' : 'Dedicated 24/7 GPU beats API at this volume',
      ownerTip: `Check serverless vs dedicated utilization curves at ${shareUrl}`,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'stackcost-mcp', version: '1.0.0' },
        },
      });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const output = await handleToolCall(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
        },
      });
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    send({ jsonrpc: '2.0', id, error: { code: -32000, message: err instanceof Error ? err.message : String(err) } });
  }
});
