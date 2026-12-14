import React, { useMemo, useState, useEffect } from 'react';
import {
  PAYMENT_PROVIDERS,
  HOSTING_PLATFORMS,
  DATABASE_PLATFORMS,
} from '../../data/saasInfraPricing';
import { AFFILIATES, getAffiliateUrl } from '../../config/affiliates';
import { SITE } from '../../config/site';
import { Check, Copy, Share2, CreditCard, Server, AlertTriangle, ArrowUpRight } from 'lucide-react';

function fmtUsd(v: number): string {
  return `$${v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)}`;
}

export default function SaasStackMorCalculator() {
  const [monthlyGmv, setMonthlyGmv] = useState<number>(8_000);
  const [avgOrderValue, setAvgOrderValue] = useState<number>(29);
  const [intlSharePct, setIntlSharePct] = useState<number>(45);
  const [isSubscription, setIsSubscription] = useState<boolean>(true);

  // Infra parameters
  const [teamSeats, setTeamSeats] = useState<number>(2);
  const [mau, setMau] = useState<number>(15_000);
  const [bandwidthGb, setBandwidthGb] = useState<number>(300);
  const [dbStorageGb, setDbStorageGb] = useState<number>(6);
  const [dbComputeHours, setDbComputeHours] = useState<number>(280);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    if (Number(p.get('gmv')) > 0) setMonthlyGmv(Math.min(500_000, Number(p.get('gmv'))));
    if (Number(p.get('aov')) > 0) setAvgOrderValue(Math.min(2000, Number(p.get('aov'))));
    if (Number(p.get('mau')) > 0) setMau(Math.min(1_000_000, Number(p.get('mau'))));
  }, []);

  const txCount = Math.max(1, Math.round(monthlyGmv / Math.max(1, avgOrderValue)));

  const paymentResults = useMemo(() => {
    const intlFrac = intlSharePct / 100;
    return PAYMENT_PROVIDERS.map((prov) => {
      const percentComponent =
        monthlyGmv *
        (prov.percentFee +
          prov.intlCardExtraPercent * intlFrac +
          (isSubscription ? prov.subscriptionExtraPercent : 0) +
          prov.taxAddonPercent);
      const fixedComponent = txCount * prov.fixedFeeUsd;
      const totalFee = prov.monthlyBaseUsd + percentComponent + fixedComponent;
      const effectiveRatePct = monthlyGmv > 0 ? (totalFee / monthlyGmv) * 100 : 0;
      return {
        ...prov,
        totalFee,
        annualFee: totalFee * 12,
        effectiveRatePct,
        netRevenue: Math.max(0, monthlyGmv - totalFee),
      };
    }).sort((a, b) => a.totalFee - b.totalFee);
  }, [monthlyGmv, txCount, intlSharePct, isSubscription]);

  const infraResults = useMemo(() => {
    const params = { teamSeats, bandwidthGb, mau, dbStorageGb, computeHours: dbComputeHours };
    const hosts = HOSTING_PLATFORMS.map((h) => ({
      ...h,
      ...h.calculateMonthlyCost(params),
    })).sort((a, b) => a.monthlyUsd - b.monthlyUsd);

    const dbs = DATABASE_PLATFORMS.map((d) => ({
      ...d,
      ...d.calculateMonthlyCost(params),
    })).sort((a, b) => a.monthlyUsd - b.monthlyUsd);

    return { hosts, dbs };
  }, [teamSeats, bandwidthGb, mau, dbStorageGb, dbComputeHours]);

  const cheapestMor = paymentResults.find((p) => p.globalTaxIncluded && p.id !== 'lemon-squeezy-legacy') ?? paymentResults[0];
  const maxFee = Math.max(...paymentResults.map((p) => p.totalFee), 1);

  const copyShareUrl = async () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('gmv', String(monthlyGmv));
    url.searchParams.set('aov', String(avgOrderValue));
    url.searchParams.set('mau', String(mau));
    window.history.replaceState({}, '', url.toString());
    await navigator.clipboard.writeText(url.toString());
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const copyMarkdown = async () => {
    const md = `### SaaS MoR Fees & Infra Stack Benchmark (StackCost · Dec 2026)
- Revenue: ${fmtUsd(monthlyGmv)}/mo (${txCount} orders @ $${avgOrderValue} AOV, ${intlSharePct}% non-US)

| Payment Provider | Global Tax Included | Monthly Fees | Effective Rate | Annual Fees |
|---|---|---:|---:|---:|
${paymentResults.map((p) => `| ${p.name} | ${p.globalTaxIncluded ? 'Yes (MoR)' : 'No'} | ${fmtUsd(p.totalFee)} | ${p.effectiveRatePct.toFixed(2)}% | ${fmtUsd(p.annualFee)} |`).join('\n')}

**Cheapest Infra Pair (${mau.toLocaleString()} MAU):** ${infraResults.hosts[0].name} (${fmtUsd(infraResults.hosts[0].monthlyUsd)}) + ${infraResults.dbs[0].name} (${fmtUsd(infraResults.dbs[0].monthlyUsd)})
Calculated via ${SITE.url}/calculators/saas-infra-mor-fees`;
    await navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Lemon Squeezy 2027 Migration Alert */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-950">
            <strong>Lemon Squeezy Sunset Notice (March 31, 2027):</strong> Standalone Lemon Squeezy processing is winding down toward Stripe Managed Payments (+3.5% MoR surcharge = 6.4% + $0.30). Use the calculator below to compare switching to <strong>Creem (3.9%+$0.40)</strong>, <strong>Polar.sh</strong>, or <strong>Paddle</strong>.
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={copyShareUrl}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
            {copiedUrl ? 'Copied' : 'Share'}
          </button>
          <button
            type="button"
            onClick={copyMarkdown}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedMd ? 'Copied' : 'Markdown'}
          </button>
        </div>
      </div>

      {/* SECTION A: PAYMENT & MOR CALCULATOR */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Part 1: Payment &amp; MoR Fees</h2>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="mor-gmv">Monthly Revenue (GMV)</label>
              <span className="font-mono text-indigo-700">{fmtUsd(monthlyGmv)}/mo</span>
            </div>
            <input id="mor-gmv" type="range" min={500} max={100_000} step={500} value={monthlyGmv} onChange={(e) => setMonthlyGmv(Number(e.target.value))} className="w-full" />
            <input
              type="number"
              min={100}
              max={1_000_000}
              value={monthlyGmv}
              onChange={(e) => setMonthlyGmv(Math.max(100, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="mor-aov">Average Order / Plan Price</label>
              <span className="font-mono text-indigo-700">${avgOrderValue} ({txCount} tx/mo)</span>
            </div>
            <input id="mor-aov" type="range" min={5} max={299} step={1} value={avgOrderValue} onChange={(e) => setAvgOrderValue(Number(e.target.value))} className="w-full" />
            <p className="mt-1 text-[11px] text-slate-500">
              Low-ticket plans ($9–$19) suffer heavily from fixed $0.50/tx fees.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="mor-intl">International (Non-US) Buyers</label>
              <span className="font-mono text-indigo-700">{intlSharePct}%</span>
            </div>
            <input id="mor-intl" type="range" min={0} max={100} step={5} value={intlSharePct} onChange={(e) => setIntlSharePct(Number(e.target.value))} className="w-full" />
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-800">Recurring Subscriptions</div>
              <div className="text-[10px] text-slate-500">Includes Stripe Billing (+0.7%) / LS (+0.5%)</div>
            </div>
            <input type="checkbox" checked={isSubscription} onChange={(e) => setIsSubscription(e.target.checked)} className="h-4 w-4 rounded text-indigo-600" />
          </label>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Lowest Global Tax-Handled MoR
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {fmtUsd(cheapestMor.totalFee)}<span className="text-xs font-normal text-slate-500">/mo ({cheapestMor.effectiveRatePct.toFixed(2)}%)</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-emerald-800">{cheapestMor.name}</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Annual Savings vs Stripe Managed
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                {fmtUsd(
                  Math.max(
                    0,
                    ((paymentResults.find((p) => p.id === 'stripe-managed')?.totalFee ?? cheapestMor.totalFee) -
                      cheapestMor.totalFee) *
                      12
                  )
                )}
              </div>
              <div className="mt-1 text-xs text-slate-300">Kept in your pocket every 12 months</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            {paymentResults.map((p) => {
              const barPct = Math.max(5, Math.round((p.totalFee / maxFee) * 100));
              const isBestMor = p.id === cheapestMor.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3.5 ${
                    isBestMor ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{p.name}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${p.globalTaxIncluded ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {p.globalTaxIncluded ? 'Global VAT/Tax Included' : 'You File Global Tax'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{p.payoutNotes}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-base font-extrabold text-slate-900">
                        {fmtUsd(p.totalFee)}<span className="text-xs font-normal text-slate-500">/mo</span>
                      </div>
                      <div className="text-[11px] font-semibold text-indigo-700">
                        Eff: {p.effectiveRatePct.toFixed(2)}% ({fmtUsd(p.annualFee)}/yr)
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div className={`h-full rounded-full ${isBestMor ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${barPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(['creem', 'polar', 'paddle'] as const).map((id) => (
              <a
                key={id}
                href={getAffiliateUrl(id, 'mor-calculator')}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="rounded-xl border border-slate-200 bg-white p-3.5 hover:border-indigo-400 shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{AFFILIATES[id].badge}</span>
                  <div className="mt-1 text-sm font-bold text-slate-900">{AFFILIATES[id].name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{AFFILIATES[id].highlightMetric}</div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  {AFFILIATES[id].ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION B: SAAS INFRA STACK ESTIMATOR */}
      <section className="grid gap-6 lg:grid-cols-12 pt-4 border-t border-slate-200">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Part 2: SaaS Infra Estimator</h2>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <label htmlFor="inf-seats">Deploying Team Seats</label>
              <span className="font-mono text-indigo-700">{teamSeats}</span>
            </div>
            <input id="inf-seats" type="range" min={1} max={15} value={teamSeats} onChange={(e) => setTeamSeats(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <label htmlFor="inf-mau">Monthly Active Users (MAU)</label>
              <span className="font-mono text-indigo-700">{mau.toLocaleString()}</span>
            </div>
            <input id="inf-mau" type="range" min={500} max={250_000} step={500} value={mau} onChange={(e) => setMau(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <label htmlFor="inf-bw">Monthly Egress / Bandwidth</label>
              <span className="font-mono text-indigo-700">{bandwidthGb.toLocaleString()} GB</span>
            </div>
            <input id="inf-bw" type="range" min={10} max={5000} step={50} value={bandwidthGb} onChange={(e) => setBandwidthGb(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <label htmlFor="inf-db">Postgres Storage</label>
              <span className="font-mono text-indigo-700">{dbStorageGb} GB</span>
            </div>
            <input id="inf-db" type="range" min={1} max={100} value={dbStorageGb} onChange={(e) => setDbStorageGb(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <label htmlFor="inf-cu">Active Serverless DB CU-Hours/Mo</label>
              <span className="font-mono text-indigo-700">{dbComputeHours} hrs</span>
            </div>
            <input id="inf-cu" type="range" min={50} max={730} step={10} value={dbComputeHours} onChange={(e) => setDbComputeHours(Number(e.target.value))} className="w-full" />
          </div>
        </div>

        <div className="lg:col-span-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Frontend / App Hosting</h3>
            {infraResults.hosts.map((h, i) => (
              <div key={h.id} className={`rounded-xl border p-3.5 ${i === 0 ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{h.name}</span>
                  <span className="font-mono text-base font-extrabold text-slate-900">{fmtUsd(h.monthlyUsd)}/mo</span>
                </div>
                <div className="text-[11px] font-semibold text-indigo-700 mt-0.5">{h.planName}</div>
                <p className="text-[11px] text-slate-500 mt-1">{h.breakdown}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Postgres Database Layer</h3>
            {infraResults.dbs.map((d, i) => (
              <div key={d.id} className={`rounded-xl border p-3.5 ${i === 0 ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{d.name}</span>
                  <span className="font-mono text-base font-extrabold text-slate-900">{fmtUsd(d.monthlyUsd)}/mo</span>
                </div>
                <div className="text-[11px] font-semibold text-indigo-700 mt-0.5">{d.planName}</div>
                <p className="text-[11px] text-slate-500 mt-1">{d.breakdown}</p>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              <a
                href={getAffiliateUrl('cloudflare', 'infra-calculator')}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                Cloudflare $0 Egress <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={getAffiliateUrl('supabase', 'infra-calculator')}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Supabase Pro <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
