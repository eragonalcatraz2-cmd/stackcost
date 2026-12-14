/**
 * Cloudflare Pages Edge Function: /api/v1/live-models
 * -------------------------------------------------
 * Pure Web Standard x402 v2 payment-gated endpoint (zero Node polyfills, zero cold-start bloat).
 * - Without PAYMENT-SIGNATURE: returns HTTP 402 + Base64 PAYMENT-REQUIRED header (Base Mainnet USDC $0.002).
 * - With PAYMENT-SIGNATURE / X-PAYMENT: verifies via PayAI Facilitator, computes live 400+ model matrix
 *   from OpenRouter public feed, settles on Base Mainnet, and returns HTTP 200 + PAYMENT-RESPONSE receipt.
 */

const PAY_TO_ADDRESS = '0xED261c7431667c91ef28C1320Ff97cF962689710';
const BASE_MAINNET = 'eip155:8453';
const BASE_USDC_ASSET = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const PRICE_ATOMIC_USDC = '2000'; // $0.002 USDC (6 decimals)
const PAYAI_FACILITATOR_URL = 'https://facilitator.payai.network';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

interface OpenRouterPricing {
  prompt?: string;
  completion?: string;
  input_cache_read?: string;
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

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function corsHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, PAYMENT-SIGNATURE, X-PAYMENT',
    'Access-Control-Expose-Headers': 'PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE',
    'Content-Type': 'application/json; charset=utf-8',
    ...extra,
  };
}

function buildPaymentRequirements() {
  return {
    scheme: 'exact',
    network: BASE_MAINNET,
    amount: PRICE_ATOMIC_USDC,
    asset: BASE_USDC_ASSET,
    payTo: PAY_TO_ADDRESS,
    maxTimeoutSeconds: 300,
    extra: {
      name: 'USD Coin',
      version: '2',
    },
  };
}

function make402Response(requestUrl: string, errorMessage = 'Payment required'): Response {
  const paymentRequired = {
    x402Version: 2,
    error: errorMessage,
    resource: {
      url: requestUrl,
      description:
        'Live ranked cost matrix across 400+ LLM models (real-time prompt/completion/cache rates & monthly workload estimate).',
      mimeType: 'application/json',
    },
    accepts: [buildPaymentRequirements()],
  };

  return new Response(JSON.stringify(paymentRequired, null, 2), {
    status: 402,
    headers: corsHeaders({
      'PAYMENT-REQUIRED': toBase64Utf8(JSON.stringify(paymentRequired)),
      'Cache-Control': 'no-store',
    }),
  });
}

export const onRequest = async (context: { request: Request }): Promise<Response> => {
  const { request } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: corsHeaders(),
    });
  }

  const paymentHeader = request.headers.get('payment-signature') || request.headers.get('x-payment');
  if (!paymentHeader) {
    return make402Response(request.url, 'Payment required');
  }

  // Decode and validate payment payload structure
  let paymentPayload: Record<string, unknown>;
  try {
    paymentPayload = JSON.parse(fromBase64Utf8(paymentHeader.trim())) as Record<string, unknown>;
  } catch {
    return make402Response(request.url, 'Invalid base64 PAYMENT-SIGNATURE header');
  }

  const paymentRequirements = buildPaymentRequirements();
  const x402Version = typeof paymentPayload.x402Version === 'number' ? paymentPayload.x402Version : 2;

  // 1. Verify payment via PayAI Facilitator
  let verifyData: { isValid?: boolean; invalidReason?: string; invalidMessage?: string };
  try {
    const verifyRes = await fetch(`${PAYAI_FACILITATOR_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x402Version,
        paymentPayload,
        paymentRequirements,
      }),
    });
    verifyData = (await verifyRes.json()) as typeof verifyData;
  } catch {
    return new Response(JSON.stringify({ error: 'Payment facilitator unavailable' }), {
      status: 502,
      headers: corsHeaders(),
    });
  }

  if (!verifyData?.isValid) {
    return make402Response(
      request.url,
      verifyData?.invalidMessage || verifyData?.invalidReason || 'Payment verification failed'
    );
  }

  // 2. Compute live ranked matrix from OpenRouter real-time catalog
  const url = new URL(request.url);
  const reqCount = Math.max(1, Number(url.searchParams.get('req') ?? 50_000));
  const avgInput = Math.max(1, Number(url.searchParams.get('in') ?? 2_500));
  const avgOutput = Math.max(1, Number(url.searchParams.get('out') ?? 450));
  const cachePct = Math.max(0, Math.min(95, Number(url.searchParams.get('cache') ?? 70)));
  const limit = Math.max(5, Math.min(100, Number(url.searchParams.get('limit') ?? 25)));
  const includeFree = url.searchParams.get('includeFree') === '1';
  const providerQuery = (url.searchParams.get('provider') ?? '').trim().toLowerCase();

  const modelsRes = await fetch(OPENROUTER_MODELS_URL, {
    headers: { 'User-Agent': 'StackCost-x402-Edge/1.0 (+https://stackcost-dev.pages.dev)' },
  });

  if (!modelsRes.ok) {
    return new Response(
      JSON.stringify({ error: 'Upstream live model feed temporarily unavailable', status: modelsRes.status }),
      { status: 502, headers: corsHeaders() }
    );
  }

  const catalog = (await modelsRes.json()) as { data?: OpenRouterModel[] };
  const rawModels = catalog.data ?? [];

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

      if (
        providerQuery &&
        !m.id.toLowerCase().includes(providerQuery) &&
        !m.name.toLowerCase().includes(providerQuery)
      ) {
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

  // 3. Settle verified payment on Base Mainnet via PayAI Facilitator
  let settleData: { success?: boolean; errorReason?: string; transaction?: string; network?: string };
  try {
    const settleRes = await fetch(`${PAYAI_FACILITATOR_URL}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x402Version,
        paymentPayload,
        paymentRequirements,
      }),
    });
    settleData = (await settleRes.json()) as typeof settleData;
  } catch {
    return new Response(JSON.stringify({ error: 'Settlement facilitator error' }), {
      status: 502,
      headers: corsHeaders(),
    });
  }

  if (!settleData?.success) {
    return make402Response(request.url, settleData?.errorReason || 'Payment settlement failed');
  }

  const responsePayload = {
    source: 'StackCost Live x402 Benchmark',
    settlement: {
      protocol: 'x402',
      network: BASE_MAINNET,
      asset: 'USDC',
      priceUsd: '$0.002',
      payTo: PAY_TO_ADDRESS,
      transaction: settleData.transaction ?? null,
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
  };

  return new Response(JSON.stringify(responsePayload, null, 2), {
    status: 200,
    headers: corsHeaders({
      'PAYMENT-RESPONSE': toBase64Utf8(JSON.stringify(settleData)),
      'Cache-Control': 'private, no-store',
    }),
  });
};
