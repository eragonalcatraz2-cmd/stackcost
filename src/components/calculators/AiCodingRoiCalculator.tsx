import React, { useMemo, useState, useEffect } from 'react';
import { CODING_TOOL_TIERS } from '../../data/codingToolsPricing';
import { AFFILIATES, getAffiliateUrl } from '../../config/affiliates';
import { SITE } from '../../config/site';
import { Check, Copy, Share2, TrendingUp, AlertCircle, ArrowUpRight } from 'lucide-react';

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export default function AiCodingRoiCalculator() {
  const [teamSize, setTeamSize] = useState<number>(12);
  const [hourlyRate, setHourlyRate] = useState<number>(85);
  const [hoursSavedPerWeek, setHoursSavedPerWeek] = useState<number>(4.5);
  const [annualBilling, setAnnualBilling] = useState<boolean>(true);
  const [apiOveragePerSeat, setApiOveragePerSeat] = useState<number>(15);
  const [audienceFilter, setAudienceFilter] = useState<'All' | 'Individual' | 'Team / Business' | 'Power / Max'>('All');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    if (Number(p.get('seats')) > 0) setTeamSize(Math.min(500, Number(p.get('seats'))));
    if (Number(p.get('rate')) > 0) setHourlyRate(Math.min(300, Number(p.get('rate'))));
    if (Number(p.get('hrs')) > 0) setHoursSavedPerWeek(Math.min(25, Number(p.get('hrs'))));
  }, []);

  const rows = useMemo(() => {
    const monthlyValueSavedPerDev = hoursSavedPerWeek * 4.33 * hourlyRate;
    const totalMonthlyValueSaved = monthlyValueSavedPerDev * teamSize;

    return CODING_TOOL_TIERS.filter(
      (t) => audienceFilter === 'All' || t.audience === audienceFilter
    )
      .map((tier) => {
        const seatPrice = annualBilling ? tier.annualMonthlyEquivalentUsd : tier.monthlyPerSeatUsd;
        const estimatedOverage = tier.overageRisk === 'High' ? apiOveragePerSeat : tier.overageRisk === 'Medium' ? apiOveragePerSeat * 0.4 : 0;
        const effectiveSeatCost = seatPrice + estimatedOverage;
        const monthlyTeamCost = effectiveSeatCost * teamSize;
        const annualTeamCost = monthlyTeamCost * 12;
        const netAnnualRoi = totalMonthlyValueSaved * 12 - annualTeamCost;
        const roiMultiple = monthlyTeamCost > 0 ? totalMonthlyValueSaved / monthlyTeamCost : 0;
        // Minutes per developer per month needed to break even
        const breakevenMinutesPerMonth = hourlyRate > 0 ? (effectiveSeatCost / hourlyRate) * 60 : 0;

        return {
          ...tier,
          seatPrice,
          estimatedOverage,
          effectiveSeatCost,
          monthlyTeamCost,
          annualTeamCost,
          netAnnualRoi,
          roiMultiple,
          breakevenMinutesPerMonth,
        };
      })
      .sort((a, b) => a.monthlyTeamCost - b.monthlyTeamCost);
  }, [teamSize, hourlyRate, hoursSavedPerWeek, annualBilling, apiOveragePerSeat, audienceFilter]);

  const totalAnnualProductivityValue = hoursSavedPerWeek * 52 * hourlyRate * teamSize;
  const maxTeamCost = Math.max(...rows.map((r) => r.monthlyTeamCost), 1);

  const copyShareUrl = async () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('seats', String(teamSize));
    url.searchParams.set('rate', String(hourlyRate));
    url.searchParams.set('hrs', String(hoursSavedPerWeek));
    window.history.replaceState({}, '', url.toString());
    await navigator.clipboard.writeText(url.toString());
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const copyMarkdown = async () => {
    const md = `### AI Coding Stack CFO Budget & ROI Summary (StackCost · Dec 2026)
- Team: ${teamSize} engineers @ $${hourlyRate}/hr loaded cost | Est. ${hoursSavedPerWeek} hrs saved/dev/week (${fmtUsd(totalAnnualProductivityValue)}/yr productivity value)

| Tool & Plan | Eff. $/Seat/Mo | Annual Team Cost | Breakeven / Dev | ROI Multiple |
|---|---:|---:|---:|---:|
${rows.map((r) => `| ${r.tool} ${r.planName} | $${r.effectiveSeatCost.toFixed(0)} | ${fmtUsd(r.annualTeamCost)} | ${Math.round(r.breakevenMinutesPerMonth)} min/mo | ${r.roiMultiple.toFixed(1)}x |`).join('\n')}

Calculated via ${SITE.url}/calculators/ai-coding-roi`;
    await navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Team &amp; ROI Inputs</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={copyShareUrl}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                title="Copy Shareable Link"
              >
                {copiedUrl ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={copyMarkdown}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                title="Copy CFO Markdown Table"
              >
                {copiedMd ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="code-seats" className="text-slate-700">Engineering Seats</label>
              <span className="font-mono text-indigo-700 tabular-nums">{teamSize} devs</span>
            </div>
            <input
              id="code-seats"
              type="range"
              min={1}
              max={150}
              value={teamSize}
              onChange={(e) => setTeamSize(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="code-rate" className="text-slate-700">Loaded Engineer Cost ($/hr)</label>
              <span className="font-mono text-indigo-700 tabular-nums">${hourlyRate}/hr</span>
            </div>
            <input
              id="code-rate"
              type="range"
              min={25}
              max={200}
              step={5}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              US mid-senior loaded salary (~$175k/yr) ≈ $85/hr.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="code-hrs" className="text-slate-700">Hours Saved / Dev / Week</label>
              <span className="font-mono text-emerald-700 tabular-nums">{hoursSavedPerWeek} hrs/wk</span>
            </div>
            <input
              id="code-hrs"
              type="range"
              min={0.5}
              max={15}
              step={0.5}
              value={hoursSavedPerWeek}
              onChange={(e) => setHoursSavedPerWeek(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="code-overage" className="text-slate-700">3rd-Party API Overage Buffer</label>
              <span className="font-mono text-amber-700 tabular-nums">+${apiOveragePerSeat}/seat/mo</span>
            </div>
            <input
              id="code-overage"
              type="range"
              min={0}
              max={100}
              step={5}
              value={apiOveragePerSeat}
              onChange={(e) => setApiOveragePerSeat(Number(e.target.value))}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Applies to metered pools where external Claude/GPT tokens bill at list API rates.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-700">Annual Discount</span>
            <input
              type="checkbox"
              checked={annualBilling}
              onChange={(e) => setAnnualBilling(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {(['All', 'Individual', 'Team / Business', 'Power / Max'] as const).map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => setAudienceFilter(aud)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  audienceFilter === aud ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {aud}
              </button>
            ))}
          </div>
        </div>

        {/* Comparison Results */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Annual Engineering Value Saved
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                {fmtUsd(totalAnnualProductivityValue)}
              </div>
              <div className="mt-1 text-xs text-slate-300">{teamSize} devs × {hoursSavedPerWeek}h/wk</div>
            </div>

            {rows[0] && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Lowest Annual Budget
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  {fmtUsd(rows[0].annualTeamCost)}
                  <span className="text-xs font-normal text-slate-500">/yr</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-emerald-800">
                  {rows[0].tool} {rows[0].planName}
                </div>
              </div>
            )}

            {rows[0] && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  Peak ROI Multiple
                </div>
                <div className="mt-1 flex items-baseline gap-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  <TrendingUp className="h-5 w-5 text-indigo-600 self-center" />
                  {rows[0].roiMultiple.toFixed(1)}x
                </div>
                <div className="mt-1 text-xs text-indigo-800">
                  Breakeven: {Math.round(rows[0].breakevenMinutesPerMonth)} min/dev/mo
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              2026 AI Coding Tool Seat &amp; ROI Breakdown ({teamSize} Seat{teamSize > 1 ? 's' : ''})
            </h3>
            {rows.map((r) => {
              const barPct = Math.max(5, Math.round((r.monthlyTeamCost / maxTeamCost) * 100));
              return (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {r.tool} — {r.planName}
                        </span>
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {r.audience}
                        </span>
                        {r.overageRisk === 'High' && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            <AlertCircle className="h-3 w-3" /> +API overage risk
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{r.quotaModel}</p>
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <div className="text-base font-extrabold text-slate-900">
                        {fmtUsd(r.monthlyTeamCost)}<span className="text-xs font-normal text-slate-500">/mo</span>
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold">
                        {r.roiMultiple.toFixed(1)}x ROI · Breakeven {Math.round(r.breakevenMinutesPerMonth)}m/mo
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-600" style={{ width: `${barPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">Using BYOK (Bring Your Own Key) in CLI/IDE agents?</strong> Compare unified API routing to cut runaway Claude/GPT token bills by up to 70%.
            </div>
            <a
              href={getAffiliateUrl('aimlapi', 'coding-roi')}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {AFFILIATES.aimlapi.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
