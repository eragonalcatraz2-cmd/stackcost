import React, { useMemo, useState, useEffect } from 'react';
import {
  LLM_MODELS,
  LLM_WORKLOAD_PRESETS,
  type LlmModelPricing,
} from '../../data/llmPricing';
import { AFFILIATES, getAffiliateUrl } from '../../config/affiliates';
import { SITE } from '../../config/site';
import { Check, Copy, Share2, Sparkles, AlertTriangle, ArrowUpRight, RotateCcw } from 'lucide-react';

interface CalculatedModel extends LlmModelPricing {
  monthlyCost: number;
  annualCost: number;
  costWithoutCache: number;
  cacheSavingsPct: number;
  effectivePer1MBlended: number;
  longContextTriggered: boolean;
}

function formatUsd(val: number): string {
  if (val >= 10_000) return `$${Math.round(val).toLocaleString('en-US')}`;
  if (val >= 100) return `$${val.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(3)}`;
}

export default function LlmApiCalculator() {
  const [monthlyRequests, setMonthlyRequests] = useState<number>(50_000);
  const [avgInputTokens, setAvgInputTokens] = useState<number>(2_500);
  const [avgOutputTokens, setAvgOutputTokens] = useState<number>(450);
  const [cacheHitRate, setCacheHitRate] = useState<number>(70);
  const [useBatch, setUseBatch] = useState<boolean>(false);
  const [offPeakShare, setOffPeakShare] = useState<number>(40);
  const [tierFilter, setTierFilter] = useState<'All' | 'Flagship' | 'Workhorse' | 'Budget'>('All');
  const [providerFilter, setProviderFilter] = useState<string>('All');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  // Hydrate state from URL query params on mount for shareable links
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const req = Number(params.get('req'));
    const inp = Number(params.get('in'));
    const out = Number(params.get('out'));
    const cache = Number(params.get('cache'));
    const batch = params.get('batch');
    const offPeak = Number(params.get('offpeak'));
    if (req > 0) setMonthlyRequests(Math.min(10_000_000, req));
    if (inp > 0) setAvgInputTokens(Math.min(1_000_000, inp));
    if (out > 0) setAvgOutputTokens(Math.min(100_000, out));
    if (!Number.isNaN(cache) && params.has('cache')) setCacheHitRate(Math.max(0, Math.min(95, cache)));
    if (batch === '1') setUseBatch(true);
    if (!Number.isNaN(offPeak) && params.has('offpeak')) setOffPeakShare(Math.max(0, Math.min(100, offPeak)));
  }, []);

  const totalInputMillions = (monthlyRequests * avgInputTokens) / 1_000_000;
  const totalOutputMillions = (monthlyRequests * avgOutputTokens) / 1_000_000;
  const totalBlendedMillions = totalInputMillions + totalOutputMillions;

  const results: CalculatedModel[] = useMemo(() => {
    const cacheFraction = cacheHitRate / 100;
    const offPeakFraction = offPeakShare / 100;

    return LLM_MODELS.filter((m) => {
      if (tierFilter !== 'All' && m.tier !== tierFilter) return false;
      if (providerFilter !== 'All' && m.provider !== providerFilter) return false;
      return true;
    })
      .map((model) => {
        const longContextTriggered = Boolean(
          model.longContextThreshold && avgInputTokens > model.longContextThreshold
        );
        const lcInMult = longContextTriggered ? (model.longContextInputMultiplier ?? 1) : 1;
        const lcOutMult = longContextTriggered ? (model.longContextOutputMultiplier ?? 1) : 1;

        // DeepSeek blends peak (1.0x) and off-peak (0.5x)
        const timeMult = model.offPeakFactor
          ? 1 - offPeakFraction * (1 - model.offPeakFactor)
          : 1;

        const batchMult = useBatch ? model.batchDiscountFactor : 1;

        // Uncached input + cache write overhead on miss (Anthropic 1.25x on 5m cache writes when caching enabled)
        const cacheWriteMult = cacheFraction > 0 ? model.cacheWriteMultiplier : 1;
        const uncachedInputCost =
          totalInputMillions * (1 - cacheFraction) * model.inputPer1M * cacheWriteMult * lcInMult;
        const cachedInputCost =
          totalInputMillions * cacheFraction * model.cachedInputPer1M * lcInMult;
        const outputCost = totalOutputMillions * model.outputPer1M * lcOutMult;

        const monthlyCost = (uncachedInputCost + cachedInputCost + outputCost) * timeMult * batchMult;

        const rawNoCache =
          (totalInputMillions * model.inputPer1M * lcInMult + outputCost) * timeMult * batchMult;
        const cacheSavingsPct = rawNoCache > 0 ? ((rawNoCache - monthlyCost) / rawNoCache) * 100 : 0;

        return {
          ...model,
          monthlyCost,
          annualCost: monthlyCost * 12,
          costWithoutCache: rawNoCache,
          cacheSavingsPct: Math.max(0, cacheSavingsPct),
          effectivePer1MBlended: totalBlendedMillions > 0 ? monthlyCost / totalBlendedMillions : 0,
          longContextTriggered,
        };
      })
      .sort((a, b) => a.monthlyCost - b.monthlyCost);
  }, [monthlyRequests, avgInputTokens, avgOutputTokens, cacheHitRate, useBatch, offPeakShare, tierFilter, providerFilter, totalInputMillions, totalOutputMillions, totalBlendedMillions]);

  const cheapest = results[0];
  const mostExpensive = results[results.length - 1];
  const maxCost = mostExpensive?.monthlyCost || 1;
  const bestWorkhorse = results.find((r) => r.tier === 'Workhorse') || cheapest;

  const applyPreset = (presetId: string) => {
    const p = LLM_WORKLOAD_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setMonthlyRequests(p.monthlyRequests);
    setAvgInputTokens(p.avgInputTokens);
    setAvgOutputTokens(p.avgOutputTokens);
    setCacheHitRate(p.cacheHitRate);
    setUseBatch(p.useBatch);
    setOffPeakShare(p.offPeakShare);
  };

  const copyShareableUrl = async () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('req', String(monthlyRequests));
    url.searchParams.set('in', String(avgInputTokens));
    url.searchParams.set('out', String(avgOutputTokens));
    url.searchParams.set('cache', String(cacheHitRate));
    url.searchParams.set('batch', useBatch ? '1' : '0');
    url.searchParams.set('offpeak', String(offPeakShare));
    window.history.replaceState({}, '', url.toString());
    await navigator.clipboard.writeText(url.toString());
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const copyMarkdownTable = async () => {
    const header = `### LLM API Cost Estimate (StackCost · Dec 2026)\n- Workload: ${monthlyRequests.toLocaleString()} req/mo | ${avgInputTokens.toLocaleString()} in / ${avgOutputTokens.toLocaleString()} out tokens | ${cacheHitRate}% cache hit | Batch: ${useBatch ? 'Yes (50% off)' : 'No'}\n\n| Model | Provider | Tier | Monthly Cost | Annual Cost | Effective $/1M |\n|---|---|---|---:|---:|---:|\n`;
    const rows = results
      .map(
        (r) =>
          `| ${r.name} | ${r.provider} | ${r.tier} | ${formatUsd(r.monthlyCost)} | ${formatUsd(r.annualCost)} | $${r.effectivePer1MBlended.toFixed(3)} |`
      )
      .join('\n');
    await navigator.clipboard.writeText(header + rows + `\n\nCalculated via ${SITE.url}/calculators/llm-api-cost`);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Workload Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Quick Production Presets
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyShareableUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors cursor-pointer"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedUrl ? 'Link Copied!' : 'Share URL'}
            </button>
            <button
              type="button"
              onClick={copyMarkdownTable}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors cursor-pointer"
            >
              {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedMd ? 'Markdown Copied!' : 'Copy Markdown'}
            </button>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {LLM_WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="text-left rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all cursor-pointer"
            >
              <div className="text-xs font-bold text-slate-900">{preset.label}</div>
              <div className="mt-1 text-[11px] leading-snug text-slate-500">{preset.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Controls + Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Workload Parameters</h2>
            <button
              type="button"
              onClick={() => applyPreset('saas-chatbot')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          {/* Monthly Requests */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="llm-req" className="text-slate-700">Monthly API Requests</label>
              <span className="font-mono text-indigo-700 tabular-nums">{monthlyRequests.toLocaleString()} req/mo</span>
            </div>
            <input
              id="llm-req"
              type="range"
              min={1_000}
              max={1_000_000}
              step={1_000}
              value={monthlyRequests}
              onChange={(e) => setMonthlyRequests(Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1.5 flex gap-2">
              <input
                type="number"
                min={100}
                max={50_000_000}
                value={monthlyRequests}
                onChange={(e) => setMonthlyRequests(Math.max(1, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Avg Input Tokens */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="llm-in" className="text-slate-700">Avg Input Tokens / Request</label>
              <span className="font-mono text-indigo-700 tabular-nums">
                {avgInputTokens.toLocaleString()} ({totalInputMillions.toFixed(1)}M/mo)
              </span>
            </div>
            <input
              id="llm-in"
              type="range"
              min={200}
              max={350_000}
              step={200}
              value={avgInputTokens}
              onChange={(e) => setAvgInputTokens(Number(e.target.value))}
              className="w-full"
            />
            <input
              type="number"
              min={50}
              max={2_000_000}
              value={avgInputTokens}
              onChange={(e) => setAvgInputTokens(Math.max(1, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {avgInputTokens > 272_000 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-700 bg-amber-50 rounded-md px-2.5 py-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Exceeds 272K tokens: OpenAI applies 2x input &amp; 1.5x output long-context pricing.
              </p>
            )}
          </div>

          {/* Avg Output Tokens */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="llm-out" className="text-slate-700">Avg Output (+Reasoning) Tokens</label>
              <span className="font-mono text-indigo-700 tabular-nums">
                {avgOutputTokens.toLocaleString()} ({totalOutputMillions.toFixed(1)}M/mo)
              </span>
            </div>
            <input
              id="llm-out"
              type="range"
              min={50}
              max={16_000}
              step={50}
              value={avgOutputTokens}
              onChange={(e) => setAvgOutputTokens(Number(e.target.value))}
              className="w-full"
            />
            <input
              type="number"
              min={10}
              max={100_000}
              value={avgOutputTokens}
              onChange={(e) => setAvgOutputTokens(Math.max(1, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Prompt Cache Hit Rate */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="llm-cache" className="text-slate-700">Prompt Cache Hit Rate</label>
              <span className="font-mono text-emerald-700 tabular-nums">{cacheHitRate}% cached</span>
            </div>
            <input
              id="llm-cache"
              type="range"
              min={0}
              max={95}
              step={5}
              value={cacheHitRate}
              onChange={(e) => setCacheHitRate(Number(e.target.value))}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              System prompts, tool schemas &amp; RAG prefixes typically hit 60%–85% cache reads.
            </p>
          </div>

          {/* DeepSeek Off-Peak Share & Batch Toggle */}
          <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-800">Batch API (-50%)</div>
                <div className="text-[10px] text-slate-500">Async 24h queue</div>
              </div>
              <input
                type="checkbox"
                checked={useBatch}
                onChange={(e) => setUseBatch(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>DeepSeek Off-Peak</span>
                <span className="font-mono">{offPeakShare}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={offPeakShare}
                onChange={(e) => setOffPeakShare(Number(e.target.value))}
                className="w-full mt-1"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Flagship', 'Workhorse', 'Budget'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    tierFilter === tier
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'OpenAI', 'Anthropic', 'Google Gemini', 'DeepSeek'].map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setProviderFilter(prov)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    providerFilter === prov
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {prov}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Output Visualization */}
        <div className="lg:col-span-7 space-y-4">
          {/* Top KPI Strip */}
          {cheapest && mostExpensive && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Lowest Monthly Bill
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatUsd(cheapest.monthlyCost)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-emerald-800">{cheapest.name}</div>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  Best Workhorse Tier
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatUsd(bestWorkhorse.monthlyCost)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-indigo-800">{bestWorkhorse.name}</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Annual Spread vs Flagship
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                  {formatUsd((mostExpensive.monthlyCost - cheapest.monthlyCost) * 12)}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  Saved/yr vs {mostExpensive.name}
                </div>
              </div>
            </div>
          )}

          {/* Visual Bar Comparison List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Monthly Cost Ranking ({totalBlendedMillions.toFixed(1)}M total tokens/mo)
                </h3>
                <p className="text-xs text-slate-500">
                  Includes prompt cache discounts, Anthropic write overhead, and OpenAI &gt;272K multipliers.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {results.map((model, idx) => {
                const widthPct = Math.max(4, Math.round((model.monthlyCost / maxCost) * 100));
                const isWinner = idx === 0;
                return (
                  <div
                    key={model.id}
                    className={`rounded-xl border p-3.5 transition-all ${
                      isWinner ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200/80 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                        <span className="text-sm font-bold text-slate-900">{model.name}</span>
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {model.provider}
                        </span>
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {model.tier}
                        </span>
                        {model.longContextTriggered && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            &gt;272K 2x Rate
                          </span>
                        )}
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatUsd(model.monthlyCost)}
                        </span>
                        <span className="text-xs text-slate-500">/mo</span>
                        <span className="ml-2 text-xs text-slate-400">
                          ({formatUsd(model.annualCost)}/yr)
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isWinner ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        In: ${model.inputPer1M} · Cache Read: ${model.cachedInputPer1M} · Out: ${model.outputPer1M} /1M
                      </span>
                      <span className="font-mono text-slate-700">
                        Eff: ${model.effectivePer1MBlended.toFixed(3)}/1M
                        {model.cacheSavingsPct > 1 && (
                          <span className="ml-1.5 text-emerald-700 font-semibold">
                            (-{model.cacheSavingsPct.toFixed(0)}% via cache)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contextual Partner Recommendations */}
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-900 to-indigo-950 p-5 text-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Model Routing Optimization
                </span>
                <h3 className="mt-1.5 text-base font-bold">
                  Route simple requests to Budget models &amp; save 65%–85% automatically
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Use a unified OpenAI-compatible LLM gateway to fall back between {bestWorkhorse?.name} and {cheapest?.name} with a single API key and zero downtime.
                </p>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <a
                  href={getAffiliateUrl('aimlapi', 'llm-calculator')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  {AFFILIATES.aimlapi.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href={getAffiliateUrl('openrouter', 'llm-calculator')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors"
                >
                  {AFFILIATES.openrouter.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
