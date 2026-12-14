import React, { useMemo, useState, useEffect } from 'react';
import {
  ZAPIER_PRO_BRACKETS,
  ZAPIER_TEAM_SURCHARGE_ANNUAL,
  ZAPIER_OVERAGE_PER_1K_EST,
  MAKE_CORE_BRACKETS,
  MAKE_PRO_MULTIPLIER,
  MAKE_TEAMS_MULTIPLIER,
  N8N_CLOUD_BRACKETS,
  N8N_SELF_HOST_VPS,
  AUTOMATION_PRESETS,
  type TierBracket,
} from '../../data/automationPricing';
import { AFFILIATES, getAffiliateUrl } from '../../config/affiliates';
import { SITE } from '../../config/site';
import { Check, Copy, Share2, Sparkles, ArrowUpRight, Server, Zap } from 'lucide-react';

function lookupBracket(
  units: number,
  brackets: TierBracket[],
  annual: boolean,
  overagePer1k: number
): { cost: number; planName: string } {
  for (const b of brackets) {
    if (units <= b.upToUnits) {
      return {
        cost: annual ? b.monthlyPriceAnnual : b.monthlyPriceMonthly,
        planName: b.planName,
      };
    }
  }
  const top = brackets[brackets.length - 1];
  const base = annual ? top.monthlyPriceAnnual : top.monthlyPriceMonthly;
  const extraUnits = units - top.upToUnits;
  const extraCost = (extraUnits / 1000) * overagePer1k;
  return {
    cost: base + extraCost,
    planName: `${top.planName} + overage`,
  };
}

function fmt(val: number): string {
  return `$${val >= 100 ? Math.round(val).toLocaleString('en-US') : val.toFixed(2)}`;
}

export default function AutomationTcoCalculator() {
  const [monthlyRuns, setMonthlyRuns] = useState<number>(15_000);
  const [stepsPerRun, setStepsPerRun] = useState<number>(8);
  const [teamSeats, setTeamSeats] = useState<number>(3);
  const [annualBilling, setAnnualBilling] = useState<boolean>(true);
  const [vpsId, setVpsId] = useState<string>('hetzner-cx23');
  const [devOpsMonthlyCost, setDevOpsMonthlyCost] = useState<number>(0);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    const runs = Number(p.get('runs'));
    const steps = Number(p.get('steps'));
    const seats = Number(p.get('seats'));
    const vps = p.get('vps');
    if (runs > 0) setMonthlyRuns(Math.min(1_000_000, runs));
    if (steps >= 2) setStepsPerRun(Math.min(50, steps));
    if (seats >= 1) setTeamSeats(Math.min(100, seats));
    if (vps && N8N_SELF_HOST_VPS.some((v) => v.id === vps)) setVpsId(vps);
  }, []);

  const calc = useMemo(() => {
    // 1. Zapier bills action steps (trigger is free, so stepsPerRun - 1 tasks per run)
    const zapierTasks = monthlyRuns * Math.max(1, stepsPerRun - 1);
    const zapierLookup = lookupBracket(zapierTasks, ZAPIER_PRO_BRACKETS, annualBilling, ZAPIER_OVERAGE_PER_1K_EST);
    const zapierNeedsTeam = teamSeats > 1;
    const zapierTeamAddon = zapierNeedsTeam ? (annualBilling ? ZAPIER_TEAM_SURCHARGE_ANNUAL : 73) : 0;
    const zapierTotal = Math.max(zapierLookup.cost + zapierTeamAddon, zapierNeedsTeam ? (annualBilling ? 69 : 103.5) : zapierLookup.cost);

    // 2. Make bills EVERY module operation (trigger + filters + actions = stepsPerRun credits)
    const makeCredits = monthlyRuns * stepsPerRun;
    const makeBase = lookupBracket(makeCredits, MAKE_CORE_BRACKETS, annualBilling, 0.9);
    const makeMult = teamSeats > 1 ? MAKE_TEAMS_MULTIPLIER : stepsPerRun > 10 ? MAKE_PRO_MULTIPLIER : 1;
    const makeTotal = makeBase.cost * makeMult;
    const makePlanLabel =
      teamSeats > 1 ? `Teams (${makeBase.planName.replace('Core ', '')})` : stepsPerRun > 10 ? `Pro (${makeBase.planName.replace('Core ', '')})` : makeBase.planName;

    // 3. n8n Cloud bills per FULL EXECUTION regardless of step count (unlimited users!)
    const n8nCloudLookup = lookupBracket(monthlyRuns, N8N_CLOUD_BRACKETS, annualBilling, 2.2);

    // 4. n8n Self-Hosted (Community Edition free + VPS + optional DevOps cost)
    const selectedVps = N8N_SELF_HOST_VPS.find((v) => v.id === vpsId) ?? N8N_SELF_HOST_VPS[0];
    const vpsNeeded = monthlyRuns > selectedVps.maxExecutionsRecommended ? Math.ceil(monthlyRuns / selectedVps.maxExecutionsRecommended) : 1;
    const selfHostTotal = selectedVps.monthlyUsd * vpsNeeded + devOpsMonthlyCost;

    const options = [
      {
        id: 'self-hosted-n8n',
        name: `n8n Self-Hosted (${selectedVps.provider})`,
        monthly: selfHostTotal,
        annual: selfHostTotal * 12,
        unitCount: `${monthlyRuns.toLocaleString()} runs (unlimited steps)`,
        plan: `${vpsNeeded > 1 ? `${vpsNeeded}x ` : ''}${selectedVps.planName}${devOpsMonthlyCost > 0 ? ` + $${devOpsMonthlyCost} ops` : ''}`,
        badge: 'Lowest TCO',
        affiliateId: selectedVps.affiliateId,
      },
      {
        id: 'n8n-cloud',
        name: 'n8n Cloud',
        monthly: n8nCloudLookup.cost,
        annual: n8nCloudLookup.cost * 12,
        unitCount: `${monthlyRuns.toLocaleString()} executions (unlimited seats)`,
        plan: n8nCloudLookup.planName,
        badge: 'Best Managed AI',
        affiliateId: 'n8n',
      },
      {
        id: 'make',
        name: 'Make.com',
        monthly: makeTotal,
        annual: makeTotal * 12,
        unitCount: `${makeCredits.toLocaleString()} module credits/mo`,
        plan: makePlanLabel,
        badge: 'Best Visual No-Code',
        affiliateId: 'make',
      },
      {
        id: 'zapier',
        name: 'Zapier',
        monthly: zapierTotal,
        annual: zapierTotal * 12,
        unitCount: `${zapierTasks.toLocaleString()} billable tasks/mo`,
        plan: zapierNeedsTeam ? `Team (${zapierLookup.planName})` : zapierLookup.planName,
        badge: 'Largest App Library',
        affiliateId: undefined,
      },
    ].sort((a, b) => a.monthly - b.monthly);

    return {
      zapierTasks,
      makeCredits,
      zapierTotal,
      makeTotal,
      n8nCloudTotal: n8nCloudLookup.cost,
      selfHostTotal,
      selectedVps,
      options,
      annualSavingsVsZapier: Math.max(0, (zapierTotal - options[0].monthly) * 12),
    };
  }, [monthlyRuns, stepsPerRun, teamSeats, annualBilling, vpsId, devOpsMonthlyCost]);

  const maxMonthly = Math.max(...calc.options.map((o) => o.monthly), 1);

  const applyPreset = (id: string) => {
    const p = AUTOMATION_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setMonthlyRuns(p.monthlyRuns);
    setStepsPerRun(p.stepsPerRun);
    setTeamSeats(p.teamSeats);
  };

  const copyShareUrl = async () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('runs', String(monthlyRuns));
    url.searchParams.set('steps', String(stepsPerRun));
    url.searchParams.set('seats', String(teamSeats));
    url.searchParams.set('vps', vpsId);
    window.history.replaceState({}, '', url.toString());
    await navigator.clipboard.writeText(url.toString());
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const copyMarkdown = async () => {
    const md = `### Automation TCO Comparison (StackCost · Dec 2026)
- Volume: ${monthlyRuns.toLocaleString()} runs/mo × ${stepsPerRun} steps/run | ${teamSeats} seat(s) | Billing: ${annualBilling ? 'Annual' : 'Monthly'}

| Platform | Billable Units / Mo | Plan Tier | Monthly | Annual |
|---|---|---|---:|---:|
${calc.options.map((o) => `| ${o.name} | ${o.unitCount} | ${o.plan} | ${fmt(o.monthly)} | ${fmt(o.annual)} |`).join('\n')}

**Annual Savings vs Zapier:** ${fmt(calc.annualSavingsVsZapier)}/year
Calculated via ${SITE.url}/calculators/automation-tco`;
    await navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Real-World Workflow Scenarios
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedUrl ? 'Copied!' : 'Share URL'}
            </button>
            <button
              type="button"
              onClick={copyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
            >
              {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedMd ? 'Copied!' : 'Copy Markdown'}
            </button>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {AUTOMATION_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="text-left rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all cursor-pointer"
            >
              <div className="text-xs font-bold text-slate-900">{p.label}</div>
              <div className="mt-1 text-[11px] text-slate-500">{p.description}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900">Automation Volume</h2>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="auto-runs" className="text-slate-700">Workflow Runs / Month</label>
              <span className="font-mono text-indigo-700 tabular-nums">{monthlyRuns.toLocaleString()} runs</span>
            </div>
            <input
              id="auto-runs"
              type="range"
              min={500}
              max={150_000}
              step={500}
              value={monthlyRuns}
              onChange={(e) => setMonthlyRuns(Number(e.target.value))}
              className="w-full"
            />
            <input
              type="number"
              min={100}
              max={1_000_000}
              value={monthlyRuns}
              onChange={(e) => setMonthlyRuns(Math.max(100, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="auto-steps" className="text-slate-700">Avg Steps per Workflow</label>
              <span className="font-mono text-indigo-700 tabular-nums">{stepsPerRun} nodes/steps</span>
            </div>
            <input
              id="auto-steps"
              type="range"
              min={2}
              max={35}
              step={1}
              value={stepsPerRun}
              onChange={(e) => setStepsPerRun(Number(e.target.value))}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              AI agent loops (trigger + RAG + LLM + parser + CRM + Slack) usually run 8–20 steps.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="auto-seats" className="block text-xs font-semibold text-slate-700 mb-1">
                Team Seats
              </label>
              <input
                id="auto-seats"
                type="number"
                min={1}
                max={50}
                value={teamSeats}
                onChange={(e) => setTeamSeats(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1">Billing Cycle</span>
              <div className="flex rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setAnnualBilling(true)}
                  className={`flex-1 py-2 cursor-pointer ${annualBilling ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}
                >
                  Annual
                </button>
                <button
                  type="button"
                  onClick={() => setAnnualBilling(false)}
                  className={`flex-1 py-2 cursor-pointer ${!annualBilling ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}
                >
                  Monthly
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Server className="h-3.5 w-3.5 text-emerald-600" />
              Self-Hosted n8n VPS Target
            </div>
            <select
              value={vpsId}
              onChange={(e) => setVpsId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
            >
              {N8N_SELF_HOST_VPS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.provider} — {v.planName} (~${v.monthlyUsd.toFixed(2)}/mo)
                </option>
              ))}
            </select>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <label htmlFor="devops-cost">Optional DevOps / Maintenance Allowance</label>
                <span className="font-mono">${devOpsMonthlyCost}/mo</span>
              </div>
              <input
                id="devops-cost"
                type="range"
                min={0}
                max={200}
                step={10}
                value={devOpsMonthlyCost}
                onChange={(e) => setDevOpsMonthlyCost(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Headline Savings Banner */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Cheapest Option</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {fmt(calc.options[0].monthly)}
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-emerald-800">{calc.options[0].name}</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Zapier Est. Bill</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-amber-600 tabular-nums">
                {fmt(calc.zapierTotal)}
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">{calc.zapierTasks.toLocaleString()} tasks/mo</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">12-Month Savings</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                {fmt(calc.annualSavingsVsZapier)}
              </div>
              <div className="mt-1 text-xs text-slate-300">
                3-Year: {fmt(calc.annualSavingsVsZapier * 3)}
              </div>
            </div>
          </div>

          {/* 4-Way Comparison Bars */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">4-Way Automation Billing Comparison</h3>
              <span className="text-[11px] font-mono text-slate-500">Sorted lowest → highest</span>
            </div>

            {calc.options.map((opt, idx) => {
              const pct = Math.max(4, Math.round((opt.monthly / maxMonthly) * 100));
              const isCheapest = idx === 0;
              return (
                <div
                  key={opt.id}
                  className={`rounded-xl border p-4 ${
                    isCheapest ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{opt.name}</span>
                        <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {opt.badge}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {opt.plan} · <span className="font-mono">{opt.unitCount}</span>
                      </div>
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <div className="text-lg font-extrabold text-slate-900">{fmt(opt.monthly)}<span className="text-xs font-normal text-slate-500">/mo</span></div>
                      <div className="text-[11px] text-slate-500">{fmt(opt.annual)} / year</div>
                    </div>
                  </div>

                  <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCheapest ? 'bg-emerald-500' : idx === 3 ? 'bg-amber-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actionable Migration & Hosting Affiliate Cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <Server className="h-4 w-4" /> Self-Host n8n in 5 Minutes
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Skip per-task pricing completely. Deploy Docker n8n on Hostinger KVM ($6.49+ promo, 1-click template) or DigitalOcean Droplets ($200 credit).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={getAffiliateUrl('hostinger', 'automation-calc')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {AFFILIATES.hostinger.ctaLabel} <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href={getAffiliateUrl('digitalocean', 'automation-calc')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  DigitalOcean <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-700">
                <Zap className="h-4 w-4" /> Prefer Managed Cloud?
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Want zero server maintenance? Compare Make.com (visual no-code, from $12/mo) or n8n Cloud (execution-based with unlimited seats).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={getAffiliateUrl('make', 'automation-calc')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Try Make Free <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href={getAffiliateUrl('n8n', 'automation-calc')}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  n8n Cloud <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
