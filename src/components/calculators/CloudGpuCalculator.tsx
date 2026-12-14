import React, { useMemo, useState, useEffect } from 'react';
import { CLOUD_GPU_RATES } from '../../data/gpuPricing';
import { AFFILIATES, getAffiliateUrl } from '../../config/affiliates';
import { SITE } from '../../config/site';
import { Check, Copy, Share2, Cpu, ArrowUpRight, Scale } from 'lucide-react';

function fmtUsd(v: number): string {
  return `$${v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)}`;
}

export default function CloudGpuCalculator() {
  const [tab, setTab] = useState<'providers' | 'breakeven'>('providers');
  const [gpuFilter, setGpuFilter] = useState<'All' | 'RTX 4090 (24GB)' | 'A100 (80GB)' | 'H100 (80GB)'>('H100 (80GB)');
  const [gpuCount, setGpuCount] = useState<number>(1);
  const [hoursPerDay, setHoursPerDay] = useState<number>(12);
  const [daysPerMonth, setDaysPerMonth] = useState<number>(30);
  const [burstDutyCycle, setBurstDutyCycle] = useState<number>(45); // % of active hours serverless actually runs compute

  // Breakeven tab inputs
  const [monthlyOutputTokensM, setMonthlyOutputTokensM] = useState<number>(120); // Million output tokens/month
  const [apiPricePer1MOutput, setApiPricePer1MOutput] = useState<number>(10.0); // e.g. GPT-6.1 Sol / Claude Sonnet 5.5
  const [selectedGpuId, setSelectedGpuId] = useState<string>('runpod-h100-sec');
  const [gpuUtilizationPct, setGpuUtilizationPct] = useState<number>(35);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    if (p.get('tab') === 'breakeven') setTab('breakeven');
    if (Number(p.get('gpus')) > 0) setGpuCount(Math.min(16, Number(p.get('gpus'))));
    if (Number(p.get('hrs')) > 0) setHoursPerDay(Math.min(24, Number(p.get('hrs'))));
    if (Number(p.get('tok')) > 0) setMonthlyOutputTokensM(Math.min(5000, Number(p.get('tok'))));
  }, []);

  const providerResults = useMemo(() => {
    const activeHoursMonth = hoursPerDay * daysPerMonth;
    return CLOUD_GPU_RATES.filter((r) => gpuFilter === 'All' || r.gpuModel === gpuFilter)
      .map((rate) => {
        const isServerless = rate.billingModel === 'Serverless (Scale-to-Zero)';
        const billableHours = isServerless ? activeHoursMonth * (burstDutyCycle / 100) : activeHoursMonth;
        const monthlyCost = rate.hourlyUsd * gpuCount * billableHours;
        return {
          ...rate,
          isServerless,
          billableHours,
          monthlyCost,
          annualCost: monthlyCost * 12,
        };
      })
      .sort((a, b) => a.monthlyCost - b.monthlyCost);
  }, [gpuFilter, gpuCount, hoursPerDay, daysPerMonth, burstDutyCycle]);

  const maxProviderCost = Math.max(...providerResults.map((p) => p.monthlyCost), 1);

  const breakeven = useMemo(() => {
    const gpu = CLOUD_GPU_RATES.find((g) => g.id === selectedGpuId) ?? CLOUD_GPU_RATES[8];
    const monthlyDedicatedCost = gpu.hourlyUsd * 730; // 1 GPU running 24/7
    // Effective monthly output token capacity at utilization %
    const maxTokensPerMonthM = (gpu.estTokensPerSec70B * 3600 * 730) / 1_000_000;
    const usableTokensPerGpuM = maxTokensPerMonthM * (gpuUtilizationPct / 100);
    const gpusNeeded = Math.max(1, Math.ceil(monthlyOutputTokensM / Math.max(1, usableTokensPerGpuM)));
    const selfHostTotalMonthly = gpusNeeded * monthlyDedicatedCost;
    const apiTotalMonthly = monthlyOutputTokensM * apiPricePer1MOutput;
    const effectiveSelfHostPer1M = monthlyOutputTokensM > 0 ? selfHostTotalMonthly / monthlyOutputTokensM : 0;
    // Exact breakeven millions of tokens where 1 dedicated GPU == API bill
    const breakevenTokensM = apiPricePer1MOutput > 0 ? monthlyDedicatedCost / apiPricePer1MOutput : 0;

    return {
      gpu,
      gpusNeeded,
      monthlyDedicatedCost,
      usableTokensPerGpuM,
      selfHostTotalMonthly,
      apiTotalMonthly,
      effectiveSelfHostPer1M,
      breakevenTokensM,
      winner: selfHostTotalMonthly < apiTotalMonthly ? 'self-host' : 'api',
      monthlySavings: Math.abs(apiTotalMonthly - selfHostTotalMonthly),
    };
  }, [monthlyOutputTokensM, apiPricePer1MOutput, selectedGpuId, gpuUtilizationPct]);

  const copyShareUrl = async () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    url.searchParams.set('gpus', String(gpuCount));
    url.searchParams.set('hrs', String(hoursPerDay));
    url.searchParams.set('tok', String(monthlyOutputTokensM));
    window.history.replaceState({}, '', url.toString());
    await navigator.clipboard.writeText(url.toString());
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const copyMarkdown = async () => {
    const md =
      tab === 'providers'
        ? `### Cloud GPU Cost Comparison (StackCost · Dec 2026)\n- Setup: ${gpuCount}x ${gpuFilter} · ${hoursPerDay}h/day × ${daysPerMonth}d/mo (Serverless duty cycle: ${burstDutyCycle}%)\n\n| Provider | Tier | Hourly | Monthly Cost |\n|---|---|---:|---:|\n${providerResults
            .map((p) => `| ${p.provider} | ${p.tierLabel} | $${p.hourlyUsd.toFixed(2)}/hr | ${fmtUsd(p.monthlyCost)} |`)
            .join('\n')}`
        : `### Self-Hosted GPU vs Managed LLM API Breakeven (StackCost · Dec 2026)\n- Volume: ${monthlyOutputTokensM}M output tokens/mo | API Rate: $${apiPricePer1MOutput}/1M | GPU: ${breakeven.gpu.provider} ${breakeven.gpu.gpuModel} ($${breakeven.gpu.hourlyUsd}/hr)\n- **Managed API Bill:** ${fmtUsd(breakeven.apiTotalMonthly)}/mo\n- **Self-Hosted (${breakeven.gpusNeeded} GPU 24/7):** ${fmtUsd(breakeven.selfHostTotalMonthly)}/mo ($${breakeven.effectiveSelfHostPer1M.toFixed(2)}/1M)\n- **Breakeven Volume:** ${breakeven.breakevenTokensM.toFixed(0)}M output tokens/mo`;
    await navigator.clipboard.writeText(md + `\n\nCalculated via ${SITE.url}/calculators/cloud-gpu-cost`);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('providers')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'providers' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Cpu className="h-4 w-4" /> Cloud GPU Provider Benchmark
          </button>
          <button
            type="button"
            onClick={() => setTab('breakeven')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'breakeven' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Scale className="h-4 w-4" /> Self-Host GPU vs API Breakeven
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={copyShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 cursor-pointer"
          >
            {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
            {copiedUrl ? 'Copied!' : 'Share'}
          </button>
          <button
            type="button"
            onClick={copyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 cursor-pointer"
          >
            {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedMd ? 'Copied!' : 'Markdown'}
          </button>
        </div>
      </div>

      {tab === 'providers' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900">GPU Cluster Schedule</h2>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">GPU Model</span>
              <div className="grid grid-cols-2 gap-2">
                {(['H100 (80GB)', 'A100 (80GB)', 'RTX 4090 (24GB)', 'All'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGpuFilter(g)}
                    className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                      gpuFilter === g
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="gpu-count">Number of GPUs</label>
                <span className="font-mono text-indigo-700">{gpuCount}× GPU</span>
              </div>
              <input id="gpu-count" type="range" min={1} max={8} value={gpuCount} onChange={(e) => setGpuCount(Number(e.target.value))} className="w-full" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="gpu-hrs">Operating Window / Day</label>
                <span className="font-mono text-indigo-700">{hoursPerDay} hrs/day</span>
              </div>
              <input id="gpu-hrs" type="range" min={1} max={24} value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))} className="w-full" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="gpu-days">Active Days / Month</label>
                <span className="font-mono text-indigo-700">{daysPerMonth} days</span>
              </div>
              <input id="gpu-days" type="range" min={1} max={30} value={daysPerMonth} onChange={(e) => setDaysPerMonth(Number(e.target.value))} className="w-full" />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="gpu-duty">Serverless Active Duty Cycle</label>
                <span className="font-mono text-emerald-700">{burstDutyCycle}% busy</span>
              </div>
              <input id="gpu-duty" type="range" min={5} max={100} step={5} value={burstDutyCycle} onChange={(e) => setBurstDutyCycle(Number(e.target.value))} className="w-full" />
              <p className="mt-1 text-[11px] text-slate-500">
                Modal &amp; RunPod Serverless scale to zero during idle gaps—only active compute seconds are billed.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Monthly GPU Spend ({gpuCount}× {gpuFilter} · {hoursPerDay * daysPerMonth} window hrs/mo)
                </h3>
              </div>

              {providerResults.map((p, idx) => {
                const widthPct = Math.max(5, Math.round((p.monthlyCost / maxProviderCost) * 100));
                const isWinner = idx === 0;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 ${isWinner ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{p.provider}</span>
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">{p.tierLabel}</span>
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">{p.gpuModel}</span>
                          {p.isServerless && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">Scale-to-Zero</span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{p.notes}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-base font-extrabold text-slate-900">
                          {fmtUsd(p.monthlyCost)}<span className="text-xs font-normal text-slate-500">/mo</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          ${p.hourlyUsd.toFixed(2)}/hr × {Math.round(p.billableHours)} billed hrs
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full rounded-full ${isWinner ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href={getAffiliateUrl('runpod', 'gpu-calculator')}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-indigo-200 bg-white p-4 hover:border-indigo-400 shadow-sm transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-indigo-700">{AFFILIATES.runpod.badge}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">Launch RunPod Pods / Serverless</div>
                  <div className="text-[11px] text-slate-500">RTX 4090 from $0.34/hr · H100 from $1.99/hr</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-indigo-600 shrink-0" />
              </a>

              <a
                href={getAffiliateUrl('vastai', 'gpu-calculator')}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white p-4 hover:border-emerald-400 shadow-sm transition-all"
              >
                <div>
                  <div className="text-xs font-bold text-emerald-700">{AFFILIATES.vastai.badge}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">Browse Vast.ai Marketplace</div>
                  <div className="text-[11px] text-slate-500">Lowest spot floor · H100 from $1.73/hr</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-emerald-600 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900">Self-Host vs API Breakeven Inputs</h2>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="be-tok">Monthly Output Tokens</label>
                <span className="font-mono text-indigo-700">{monthlyOutputTokensM}M tokens/mo</span>
              </div>
              <input id="be-tok" type="range" min={10} max={1500} step={10} value={monthlyOutputTokensM} onChange={(e) => setMonthlyOutputTokensM(Number(e.target.value))} className="w-full" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="be-api">Target Managed API Output Rate</label>
                <span className="font-mono text-indigo-700">${apiPricePer1MOutput.toFixed(2)} / 1M out</span>
              </div>
              <input id="be-api" type="range" min={0.5} max={25} step={0.5} value={apiPricePer1MOutput} onChange={(e) => setApiPricePer1MOutput(Number(e.target.value))} className="w-full" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { label: 'DeepSeek Flash ($1.20)', val: 1.2 },
                  { label: 'Gemini 3.8 Flash ($3.75)', val: 3.75 },
                  { label: 'Sonnet 5.5 / Sol ($10)', val: 10 },
                  { label: 'Opus 5.5 / Carbon ($20)', val: 20 },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setApiPricePer1MOutput(q.val)}
                    className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="be-gpu" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Dedicated 24/7 Self-Host GPU
              </label>
              <select
                id="be-gpu"
                value={selectedGpuId}
                onChange={(e) => setSelectedGpuId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                {CLOUD_GPU_RATES.filter((g) => g.vramGb >= 80 && g.billingModel !== 'Serverless (Scale-to-Zero)').map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.provider} {g.gpuModel} ({g.tierLabel}) — ${g.hourlyUsd}/hr (~{fmtUsd(g.hourlyUsd * 730)}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <label htmlFor="be-util">Avg Sustained GPU Utilization</label>
                <span className="font-mono text-emerald-700">{gpuUtilizationPct}%</span>
              </div>
              <input id="be-util" type="range" min={10} max={85} step={5} value={gpuUtilizationPct} onChange={(e) => setGpuUtilizationPct(Number(e.target.value))} className="w-full" />
              <p className="mt-1 text-[11px] text-slate-500">
                Real production traffic is diurnal; 25%–45% sustained average utilization across 24 hours is typical.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className={`rounded-2xl border p-6 ${breakeven.winner === 'self-host' ? 'border-emerald-300 bg-emerald-50/60' : 'border-indigo-300 bg-indigo-50/60'}`}>
              <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white">
                Verdict: {breakeven.winner === 'self-host' ? 'Self-Hosting GPU Wins' : 'Managed API Wins'}
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                {breakeven.winner === 'self-host'
                  ? `Self-hosting saves ${fmtUsd(breakeven.monthlySavings)}/month (${fmtUsd(breakeven.monthlySavings * 12)}/yr)`
                  : `Stay on Managed API to save ${fmtUsd(breakeven.monthlySavings)}/month (${fmtUsd(breakeven.monthlySavings * 12)}/yr)`}
              </h3>
              <p className="mt-1.5 text-sm text-slate-700">
                At <strong>${apiPricePer1MOutput.toFixed(2)}/1M output tokens</strong>, a single 24/7 {breakeven.gpu.provider} {breakeven.gpu.gpuModel} ({fmtUsd(breakeven.monthlyDedicatedCost)}/mo) breaks even at exactly{' '}
                <strong className="font-mono text-indigo-800">{breakeven.breakevenTokensM.toFixed(0)}M output tokens/month</strong>.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Managed API Bill</div>
                <div className="mt-2 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                  {fmtUsd(breakeven.apiTotalMonthly)}<span className="text-sm font-normal text-slate-500">/mo</span>
                </div>
                <div className="mt-2 text-xs text-slate-600">
                  {monthlyOutputTokensM}M tokens × ${apiPricePer1MOutput.toFixed(2)}/1M · Zero MLOps overhead
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Self-Hosted vLLM ({breakeven.gpusNeeded}× GPU)
                </div>
                <div className="mt-2 font-mono text-3xl font-extrabold text-emerald-700 tabular-nums">
                  {fmtUsd(breakeven.selfHostTotalMonthly)}<span className="text-sm font-normal text-slate-500">/mo</span>
                </div>
                <div className="mt-2 text-xs text-slate-600">
                  Effective rate: <strong className="font-mono">${breakeven.effectiveSelfHostPer1M.toFixed(2)}/1M</strong> · Capacity ~{Math.round(breakeven.usableTokensPerGpuM * breakeven.gpusNeeded)}M/mo
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
