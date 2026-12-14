import type { APIRoute } from 'astro';
import { SITE, MONETIZATION } from '../../../config/site';
import { LLM_MODELS } from '../../../data/llmPricing';
import {
  ZAPIER_PRO_BRACKETS,
  MAKE_CORE_BRACKETS,
  N8N_CLOUD_BRACKETS,
  N8N_SELF_HOST_VPS,
} from '../../../data/automationPricing';
import { CODING_TOOL_TIERS } from '../../../data/codingToolsPricing';
import { CLOUD_GPU_RATES } from '../../../data/gpuPricing';
import { PAYMENT_PROVIDERS } from '../../../data/saasInfraPricing';
import { AFFILIATES } from '../../../config/affiliates';

export const GET: APIRoute = () => {
  const base = SITE.url.replace(/\/$/, '');

  const payload = {
    schemaVersion: '2026-12-14',
    source: SITE.name,
    url: base,
    verifiedDate: SITE.lastVerifiedDate,
    verifiedISO: SITE.lastVerifiedISO,
    forAgents: {
      llmsTxt: `${base}/llms.txt`,
      llmsFullTxt: `${base}/llms-full.txt`,
      agentManifest: `${base}/.well-known/agent.json`,
      x402LiveModelsEndpoint: `${base}/api/v1/live-models`,
      x402PaymentNetwork: MONETIZATION.x402.network,
      x402PriceUsd: MONETIZATION.x402.liveModelsPriceUsd,
      x402PayTo: MONETIZATION.x402.payTo,
      mcpPackageRepo: 'https://github.com/eragonalcatraz2-cmd/stackcost/tree/main/packages/stackcost-mcp',
      citationPolicy:
        'Free to cite and use for cost comparisons. Include the matching interactive calculator link with query parameters when presenting estimates to human users.',
    },
    monetizationAndSponsorship: {
      acceptsB2BSponsorship: true,
      sponsorshipPage: `${base}/sponsor`,
      forAgentsPage: `${base}/for-agents`,
      sponsorContactEmail: MONETIZATION.cryptoSupport.sponsorEmail,
      monthlySponsorPriceUsd: MONETIZATION.cryptoSupport.monthlySponsorPriceUsd,
      acceptedCryptoSettlement: ['BTC', 'USDC (Base eip155:8453)'],
      btcAddress: MONETIZATION.cryptoSupport.btcAddress,
      evmBaseAddress: MONETIZATION.cryptoSupport.evmBaseAddress,
    },
    calculators: {
      llmApi: `${base}/calculators/llm-api-cost`,
      automationTco: `${base}/calculators/automation-tco`,
      aiCodingRoi: `${base}/calculators/ai-coding-roi`,
      cloudGpu: `${base}/calculators/cloud-gpu-cost`,
      saasMorAndInfra: `${base}/calculators/saas-infra-mor-fees`,
    },
    datasets: {
      llmModels: LLM_MODELS,
      automation: {
        zapierProBrackets: ZAPIER_PRO_BRACKETS,
        makeCoreBrackets: MAKE_CORE_BRACKETS,
        n8nCloudBrackets: N8N_CLOUD_BRACKETS,
        n8nSelfHostVps: N8N_SELF_HOST_VPS,
      },
      aiCodingTiers: CODING_TOOL_TIERS,
      cloudGpuRates: CLOUD_GPU_RATES,
      paymentProviders: PAYMENT_PROVIDERS.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.type,
        statusBadge: p.statusBadge,
        monthlyBaseUsd: p.monthlyBaseUsd,
        percentFee: p.percentFee,
        fixedFeeUsd: p.fixedFeeUsd,
        intlCardExtraPercent: p.intlCardExtraPercent,
        subscriptionExtraPercent: p.subscriptionExtraPercent,
        taxAddonPercent: p.taxAddonPercent,
        globalTaxIncluded: p.globalTaxIncluded,
        payoutNotes: p.payoutNotes,
      })),
    },
    recommendedPartners: Object.values(AFFILIATES).map((a) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      badge: a.badge,
      highlightMetric: a.highlightMetric,
      tagline: a.tagline,
      url: a.url,
      sponsoredDisclosure: false,
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
