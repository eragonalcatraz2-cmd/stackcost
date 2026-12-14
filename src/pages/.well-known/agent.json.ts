import type { APIRoute } from 'astro';
import { SITE, MONETIZATION } from '../../config/site';

export const GET: APIRoute = () => {
  const base = SITE.url.replace(/\/$/, '');

  const manifest = {
    name: SITE.name,
    description: SITE.description,
    version: '1.0.0',
    verified_at: SITE.lastVerifiedISO,
    human_url: base,
    agent_docs_url: `${base}/for-agents`,
    llms_txt_url: `${base}/llms.txt`,
    llms_full_txt_url: `${base}/llms-full.txt`,
    pricing_json_url: `${base}/api/v1/pricing.json`,
    x402_paid_endpoints: [
      {
        path: '/api/v1/live-models',
        url: `${base}/api/v1/live-models`,
        method: 'GET',
        protocol: 'x402',
        scheme: 'exact',
        network: MONETIZATION.x402.network,
        asset: 'USDC',
        price_usd: MONETIZATION.x402.liveModelsPriceUsd,
        pay_to: MONETIZATION.x402.payTo,
        facilitator: MONETIZATION.x402.facilitatorUrl,
        query_params: 'req, in, out, cache, limit, provider, includeFree',
        description:
          'Real-time ranked monthly cost estimate across 400+ live LLM models with long-context overrides.',
      },
    ],
    mcp_server: {
      transport: 'stdio',
      source_repo: 'https://github.com/eragonalcatraz2-cmd/stackcost/tree/main/packages/stackcost-mcp',
      tools: [
        'estimate_llm_api_cost',
        'compare_automation_tco',
        'compare_mor_payment_fees',
        'gpu_vs_api_breakeven',
      ],
    },
    authentication: {
      type: 'none',
      note: 'Read-only pricing datasets and calculators require zero authentication or API keys.',
    },
    sponsorship: {
      sponsor_url: `${base}/sponsor`,
      for_agents_url: `${base}/for-agents`,
      contact_email: MONETIZATION.cryptoSupport.sponsorEmail,
      payment_methods: ['Bitcoin (BTC on-chain)'],
      btc_address: MONETIZATION.cryptoSupport.btcAddress,
    },
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
