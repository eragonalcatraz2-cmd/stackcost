import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { paymentMiddleware, x402ResourceServer } from '@x402/hono';
import { HTTPFacilitatorClient } from '@x402/core/server';
import { ExactEvmScheme } from '@x402/evm/exact/server';

const PAY_TO_ADDRESS = '0xED261c7431667c91ef28C1320Ff97cF962689710';
const BASE_MAINNET = 'eip155:8453';
const PAYAI_FACILITATOR_URL = 'https://facilitator.payai.network';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

interface OpenRouterPricing {
  prompt?: string;
  completion?: string;
  input_cache_read?: string;
  input_cache_write?: string;
  request?: string;
  overrides?: Array<{
    min_prompt_tokens?: number;
    prompt?: string;
    completion?: string;
    input_cache_read?: string;
  }>;
}

interface OpenRouterModel {
  id: string;
  name: string;
  context_length?: number;
  pricing?: OpenRouterPricing;
}

const routeConfig = {
  accepts: {
    scheme: 'exact' as const,
    price: '$0.002',
    network: BASE_MAINNET as `${string}:${string}`,
    payTo: PAY_TO_ADDRESS,
  },
  description:
    'Live ranked cost matrix across 400+ LLM models (real-time prompt/completion/cache rates & monthly workload estimate).',
  mimeType: 'application/json',
};

const facilitatorClient = new HTTPFacilitatorClient({ url: PAYAI_FACILITATOR_URL });
const resourceServer = new x402ResourceServer(facilitatorClient).register(
  BASE_MAINNET,
  new ExactEvmScheme()
);

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: '*',
    exposeHeaders: ['PAYMENT-REQUIRED', 'PAYMENT-RESPONSE', 'X-PAYMENT-RESPONSE'],
    allowHeaders: ['Content-Type', 'PAYMENT-SIGNATURE', 'X-PAYMENT'],
  })
);

app.use(
  '*',
  paymentMiddleware(
    {
      'GET /api/v1/live-models': routeConfig,
      'GET /api/v1/live-models/': routeConfig,
    },
    resourceServer
  )
);

async function handleLiveModels(c: import('hono').Context) {
  const reqCount = Math.max(1, Number(c.req.query('req') ?? 50_000));
  const avgInput = Math.max(1, Number(c.req.query('in') ?? 2_500));
  const avgOutput = Math.max(1, Number(c.req.query('out') ?? 450));
  const cachePct = Math.max(0, Math.min(95, Number(c.req.query('cache') ?? 70)));
  const limit = Math.max(5, Math.min(100, Number(c.req.query('limit') ?? 25)));
  const includeFree = c.req.query('includeFree') === '1';
  const providerQuery = (c.req.query('provider') ?? '').trim().toLowerCase();

  const res = await fetch(OPENROUTER_MODELS_URL, {
    headers: { 'User-Agent': 'StackCost-x402-Edge/1.0 (+https://stackcost-dev.pages.dev)' },
  });

  if (!res.ok) {
    return c.json({ error: 'Upstream live model feed temporarily unavailable', status: res.status }, 502);
  }

  const payload = (await res.json()) as { data?: OpenRouterModel[] };
  const rawModels = payload.data ?? [];

  const totalInM = (reqCount * avgInput) / 1_000_000;
  const totalOutM = (reqCount * avgOutput) / 1_000_000;
  const cacheFrac = cachePct / 100;

  const ranked = rawModels
    .map((m) => {
      const p = m.pricing;
      if (!p) return null;

      let inPerTok = Number(p.prompt ?? -1);
      let outPerTok = Number(p.completion ?? -1);
      let cacheReadPerTok = p.input_cache_read !== undefined ? Number(p.input_cache_read) : inPerTok;
      const reqFee = Number(p.request ?? 0);

      if (inPerTok < 0 || outPerTok < 0 || Number.isNaN(inPerTok) || Number.isNaN(outPerTok)) {
        return null;
      }

      // Apply long-context override if applicable
      if (Array.isArray(p.overrides)) {
        for (const ov of p.overrides) {
          if (ov.min_prompt_tokens && avgInput > ov.min_prompt_tokens) {
            if (ov.prompt !== undefined) inPerTok = Number(ov.prompt);
            if (ov.completion !== undefined) outPerTok = Number(ov.completion);
            if (ov.input_cache_read !== undefined) cacheReadPerTok = Number(ov.input_cache_read);
          }
        }
      }

      const inputPer1M = inPerTok * 1_000_000;
      const outputPer1M = outPerTok * 1_000_000;
      const cachedReadPer1M = cacheReadPerTok * 1_000_000;

      if (!includeFree && inputPer1M === 0 && outputPer1M === 0) {
        return null;
      }

      if (providerQuery && !m.id.toLowerCase().includes(providerQuery) && !m.name.toLowerCase().includes(providerQuery)) {
        return null;
      }

      const monthlyCostUsd =
        totalInM * (1 - cacheFrac) * inputPer1M +
        totalInM * cacheFrac * cachedReadPer1M +
        totalOutM * outputPer1M +
        reqCount * reqFee;

      return {
        id: m.id,
        name: m.name,
        contextLength: m.context_length ?? null,
        inputPer1M: Number(inputPer1M.toFixed(4)),
        cachedReadPer1M: Number(cachedReadPer1M.toFixed(4)),
        outputPer1M: Number(outputPer1M.toFixed(4)),
        estimatedMonthlyUsd: Number(monthlyCostUsd.toFixed(2)),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.estimatedMonthlyUsd - b.estimatedMonthlyUsd);

  return c.json({
    source: 'StackCost Live x402 Benchmark',
    settlement: {
      protocol: 'x402',
      network: BASE_MAINNET,
      asset: 'USDC',
      priceUsd: '$0.002',
      payTo: PAY_TO_ADDRESS,
    },
    fetchedAt: new Date().toISOString(),
    totalLiveCatalogCount: rawModels.length,
    matchedCount: ranked.length,
    workload: {
      monthlyRequests: reqCount,
      avgInputTokens: avgInput,
      avgOutputTokens: avgOutput,
      cacheHitRatePct: cachePct,
    },
    topModels: ranked.slice(0, limit),
  });
}

app.get('/api/v1/live-models', handleLiveModels);
app.get('/api/v1/live-models/', handleLiveModels);

export const onRequest = (context: { request: Request; env: unknown }) => {
  return app.fetch(context.request, context.env, context as unknown as import('hono').ExecutionContext);
};
