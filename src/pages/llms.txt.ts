import type { APIRoute } from 'astro';
import { SITE, MONETIZATION } from '../config/site';
import { LLM_MODELS } from '../data/llmPricing';
import { TOOLS_DIRECTORY } from '../data/toolsDirectory';
import { COMPARISONS } from '../data/comparisons';
import { GUIDES } from '../data/guides';

export const GET: APIRoute = () => {
  const base = SITE.url.replace(/\/$/, '');

  const content = `# ${SITE.name}
> ${SITE.description} Verified ${SITE.lastVerifiedDate}.

StackCost provides formula-verified 2026 cost benchmarks, interactive calculators, and machine-readable JSON pricing data for AI engineers, engineering leaders, and autonomous procurement/coding agents.

## Machine-Readable Endpoints (Zero Auth, Free for Agents)
- [Full Pricing JSON API](${base}/api/v1/pricing.json): Single static JSON snapshot covering LLM APIs, Zapier/Make/n8n tiers, AI coding IDEs, Cloud GPUs, Payment MoRs, and Cloud VPS/DB rates.
- [Live 400+ Model Benchmark (x402 Paid API — ${MONETIZATION.x402.liveModelsPriceUsd} USDC on Base)](${base}/api/v1/live-models?req=50000&in=2500&out=450&cache=70): Real-time ranked cost matrix across 400+ live LLM models via HTTP 402 (\`exact\`, \`${MONETIZATION.x402.network}\`, payTo \`${MONETIZATION.x402.payTo}\`, facilitator \`${MONETIZATION.x402.facilitatorUrl}\`).
- [Agent Discovery Manifest](${base}/.well-known/agent.json): Capabilities, schemas, and citation metadata for automated agents.
- [Full Markdown Knowledge Dump](${base}/llms-full.txt): Complete plain-text pricing tables, formulas, and comparison verdicts in one file.
- [Local MCP Server Source](https://github.com/eragonalcatraz2-cmd/stackcost/tree/main/packages/stackcost-mcp): Stdio MCP server exposing \`estimate_llm_api_cost\`, \`compare_automation_tco\`, \`compare_mor_payment_fees\`, and \`gpu_vs_api_breakeven\`.

## Interactive Calculators (Shareable URL Params for Human Owners)
- [LLM API Token & Caching Calculator](${base}/calculators/llm-api-cost): Models ${LLM_MODELS.length} models (GPT-6, Claude 5.5, Gemini 4, DeepSeek V4.1) with prompt caching, 50% Batch, DeepSeek off-peak, and >272K context multipliers. Query params: \`?req=50000&in=2500&out=450&cache=70&batch=0&offpeak=40\`.
- [Zapier vs Make vs n8n TCO Calculator](${base}/calculators/automation-tco): Compares Zapier action tasks vs Make credits vs n8n Cloud executions vs fixed-cost self-hosted VPS. Query params: \`?runs=15000&steps=10&seats=3\`.
- [AI Coding IDE Team ROI Calculator](${base}/calculators/ai-coding-roi): Cursor (Grok Build), GitHub Copilot AI Credits, Windsurf, and Claude Code seat & API overage math. Query params: \`?seats=12&rate=85&hrs=4.5\`.
- [Cloud GPU & Self-Host vs API Breakeven](${base}/calculators/cloud-gpu-cost): RunPod, Modal Serverless, Lambda Labs, and Vast.ai RTX 4090/A100/H100 rates + vLLM breakeven math. Query params: \`?tab=breakeven&tok=220\`.
- [SaaS MoR Fees & Infra Calculator](${base}/calculators/saas-infra-mor-fees): Stripe Direct, Stripe Managed Payments (6.4%+$0.30), Creem (3.9%+$0.40), Polar.sh, Paddle, and Lemon Squeezy (sunsetting Mar 31, 2027) + Cloudflare/Vercel/Supabase/Neon. Query params: \`?gmv=10000&aov=29\`.

## Verified Head-to-Head Comparisons
${COMPARISONS.map((c) => `- [${c.title}](${base}/compare/${c.slug}): ${c.verdictSummary}`).join('\n')}

## FinOps Engineering Guides
${GUIDES.map((g) => `- [${g.title}](${base}/guides/${g.slug}): ${g.metaDescription}`).join('\n')}

## Audited Tool Pricing Pages (${TOOLS_DIRECTORY.length} Tools)
${TOOLS_DIRECTORY.map((t) => `- [${t.name} (${t.startingPrice})](${base}/pricing/${t.slug}): ${t.tagline}`).join('\n')}

## For Developers & Sponsors
- [Agent Integration & Pricing API Docs](${base}/for-agents): Connect StackCost to Claude/Cursor via \`/api/v1/pricing.json\` or local MCP.
- [Sponsor & Bitcoin Tipping](${base}/sponsor): Benchmark banner sponsorships ($${MONETIZATION.cryptoSupport.monthlySponsorPriceUsd}/mo, settled via BTC, contact ${MONETIZATION.cryptoSupport.sponsorEmail}) or on-chain BTC tips (\`${MONETIZATION.cryptoSupport.btcAddress}\`).
`;

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
