# StackCost English Launch & Distribution Kit

> Replace `https://stackcost-dev.pages.dev` with your live custom domain before posting.
> Every post below is written in a **value-first, zero-hype, engineering-native tone** specifically crafted to pass strict moderator rules on Hacker News, Reddit, and Dev.to while driving high-intent traffic and organic backlinks.

---

## 1. Hacker News — Show HN Submission

**Title (keep under 80 chars, factual & punchy):**
`Show HN: StackCost – Interactive 2026 cost calculators for LLM APIs, n8n, GPUs, MoRs`

**URL:**
`https://stackcost-dev.pages.dev`

**Top-level Founder Comment (post immediately after submitting):**
> Hey HN, I got tired of seeing AI and SaaS pricing pages hide the real unit economics behind "$0.10/1M" or "$12/mo" starter headlines, so I built a zero-login, client-side calculator suite with verified Dec 2026 rates.
>
> A few things I tried to model accurately that most spreadsheet templates ignore:
> 1. **LLM APIs** (`/calculators/llm-api-cost`): Models OpenAI's >272K long-context cliff (2x input / 1.5x output), Anthropic's 1.25x cache write surcharge vs 95% read savings, DeepSeek's 50% off-peak UTC discount, and 50% Batch tiers across GPT-6, Claude 5.5, Gemini 4, and DeepSeek V4.1.
> 2. **Automation TCO** (`/calculators/automation-tco`): Zapier bills action tasks, Make bills every module/filter, n8n Cloud bills per full run, and self-hosted n8n is fixed VPS cost (plus an optional DevOps time slider for honesty).
> 3. **GPU vs API Breakeven** (`/calculators/cloud-gpu-cost`): Models realistic diurnal utilization (25–45%) rather than theoretical 100% vLLM tok/s benchmarks. Against a $10/1M API, a 24/7 RunPod Secure H100 (~$2,183/mo) breaks even around ~218M output tokens/mo.
> 4. **Lemon Squeezy Mar 2027 Migration** (`/calculators/saas-infra-mor-fees`): Compares Stripe Managed Payments (6.4%+$0.30) vs Creem (3.9%+$0.40), Polar.sh tiers ($1,379/mo Pro breakeven), and Paddle.
>
> Every calculator supports URL query-param sharing and 1-click Markdown table export for RFCs/GitHub issues. All pricing files are audited static data; would love corrections if I missed a hidden surcharge on any vendor!

---

## 2. Reddit `r/n8n` (High-Conversion Automation Traffic)

**Title:**
`I modeled exact Zapier vs Make vs n8n Cloud vs Self-Hosted VPS costs across 4-to-20 step AI workflows (free interactive calculator, no signup)`

**Body:**
> When people compare Zapier, Make, and n8n, they usually compare the $12–$20 starter plans and miss how fast step count explodes costs on AI agent workflows.
>
> Example: **15,000 runs/month with 10 steps per run** (webhook -> lookup -> enrich -> LLM -> JSON parse -> CRM -> Slack, 3 seats):
> - **Zapier:** ~135,000 billable tasks -> ~$740+/mo (annual Pro + Team tier)
> - **Make.com:** ~150,000 module credits -> ~$129–$390/mo depending on Core vs Teams
> - **n8n Cloud:** 15,000 full executions (unlimited users) -> ~€145/mo (50K bracket)
> - **Self-Hosted n8n (Docker + Postgres + Redis):** ~$6.50/mo (Hetzner CX23) to $24/mo (DigitalOcean 4GB) + optional maintenance allowance
>
> I put all of the December 2026 tier brackets into a free static calculator where you can adjust runs, steps, seats, and even add a monthly DevOps maintenance cost slider to get an honest TCO number (and export a Markdown table for clients):
>
> https://stackcost-dev.pages.dev/calculators/automation-tco?runs=15000&steps=10&seats=3
>
> Curious what monthly execution threshold made everyone here switch from n8n Cloud to self-hosting? For most setups I benchmarked, staying on Cloud Starter (€20) under 2.5K runs makes total sense, while self-hosting pays off fast once you pass 10K runs.

---

## 3. Reddit `r/SaaS` & `r/indiehackers` (Lemon Squeezy 2027 Sunset Wave!)

**Title:**
`Before Lemon Squeezy winds down in March 2027, I ran the exact fee math on Stripe Managed (6.4%) vs Polar vs Creem vs Paddle`

**Body:**
> With standalone Lemon Squeezy processing scheduled to end March 31, 2027, a lot of founders are getting nudged toward **Stripe Managed Payments**.
>
> Before auto-migrating, check the effective take rate: Stripe Managed adds a flat **+3.5% MoR surcharge** on top of standard processing -> **6.4% + $0.30** US domestic (+1.5% international cards).
>
> On **$10,000/mo revenue ($29 plan, 45% non-US buyers)**, here's how the real monthly & annual fees stack up:
> - **Creem.io** (3.9% + $0.40, $0/mo): ~$528/mo (~5.28% eff.)
> - **Polar.sh Pro** ($20/mo + 3.8% + $0.40 + 1.5% intl): ~$605/mo (~6.05% eff.) — *note: Polar Pro beats Starter once you cross ~$1,379/mo GMV*
> - **Paddle** (5.0% + $0.50 all-in): ~$672/mo (~6.72% eff.)
> - **Stripe Managed Payments**: ~$811/mo (~8.11% eff.) -> **~$2,500–$3,400/yr more** than Creem/Polar Pro on $10K MRR.
>
> Built a free no-login calculator so you can plug in your exact AOV (fixed $0.50 fees destroy $9 plans!) and non-US buyer ratio:
> https://stackcost-dev.pages.dev/calculators/saas-infra-mor-fees?gmv=10000&aov=29
>
> Which MoR are you migrating to before March 2027?

---

## 4. Reddit `r/LocalLLaMA` (GPU vs API Breakeven)

**Title:**
`Exact math: When does renting a 24/7 H100 actually beat 2026 LLM API pricing? (Spoiler: ~218M output tokens/mo against $10/1M APIs)`

**Body:**
> I kept seeing people divide 24/7 H100 cost by theoretical 100% peak vLLM tokens/sec and conclude self-hosting is always 10x cheaper. In reality, production traffic is diurnal—your GPU sits at 25%–45% sustained utilization across 24 hours unless you run overnight batch jobs or scale-to-zero Serverless.
>
> Using verified Dec 2026 rates (RunPod Secure H100 ~$2.99/hr = ~$2,183/mo):
> - vs **$20/1M flagship API** (Opus 5.5 / Gemini 4 Carbon): breakeven ≈ **109M output tokens/mo**
> - vs **$10/1M workhorse API** (Sonnet 5.5 / GPT-6.1 Sol): breakeven ≈ **218M output tokens/mo**
> - vs **$1.20/1M budget API** (DeepSeek V4.1-Flash / Haiku 5.5): dedicated GPUs almost never beat API on cost alone—you only self-host for VPC privacy or fine-tuned domain LoRAs.
> - Also: **Modal Serverless H100 ($3.95/hr active)** beats dedicated 24/7 H100 whenever active duty cycle stays under ~55%.
>
> Made a live two-tab calculator (Provider Benchmark + GPU-vs-API Breakeven) if anyone wants to tweak utilization % or swap RTX 4090 / A100 / H100:
> https://stackcost-dev.pages.dev/calculators/cloud-gpu-cost?tab=breakeven&tok=220

---

## 5. X / Twitter Launch Thread (6 Tweets)

- **Tweet 1:** Most devs lose $2,000–$15,000/yr to hidden SaaS & AI pricing mechanics—not bad code. I audited verified Dec 2026 pricing across OpenAI, Claude, Gemini, DeepSeek, Zapier, Make, n8n, RunPod, Modal, Polar & Creem and built 5 free interactive calculators. Here are the 4 biggest traps I found 🧵👇
- **Tweet 2 (LLMs):** Trap #1: Reasoning tokens & >272K cliffs. On GPT-6, crossing 272K input tokens triggers 2x input / 1.5x output multipliers, and thinking tokens bill at the 5x output rate. Meanwhile fixing a timestamp at line 1 of your system prompt unlocks 90–95% cache savings. Calculator: https://stackcost-dev.pages.dev/calculators/llm-api-cost
- **Tweet 3 (Automation):** Trap #2: Per-step billing on AI agents. 15K runs/mo × 10 steps costs ~$740+/mo on Zapier, ~$129–$390 on Make, ~€145 on n8n Cloud, or $6.50–$24/mo self-hosting n8n on VPS. Run your exact step count: https://stackcost-dev.pages.dev/calculators/automation-tco
- **Tweet 4 (Payments):** Trap #3: Blindly auto-migrating off Lemon Squeezy (sunsetting Mar 2027) onto Stripe Managed Payments (6.4% + $0.30). Switching to Creem (3.9%+$0.40) or Polar Pro ($20 + 3.8%+$0.40) saves $2.5K–$3.4K/yr at $10K MRR. Check your AOV take rate: https://stackcost-dev.pages.dev/calculators/saas-infra-mor-fees
- **Tweet 5 (GPUs):** Trap #4: Assuming self-hosting an H100 beats APIs at small scale. At realistic 35% diurnal utilization, a 24/7 RunPod Secure H100 (~$2,183/mo) needs ~218M output tokens/mo to beat $10/1M APIs—and Modal scale-to-zero beats dedicated whenever duty cycle is <55%. Math: https://stackcost-dev.pages.dev/calculators/cloud-gpu-cost
- **Tweet 6 (CTA):** All 5 calculators are 100% free, zero login, shareable via URL, and export Markdown tables for Slack/GitHub RFCs. Bookmark StackCost before your next infra or renewal review: https://stackcost-dev.pages.dev

---

## 6. Dev.to / Hashnode Syndication Checklist (Free DR 80+ Backlinks)

Publish 2 shortened engineering articles during Week 1:
1. *"How We Cut LLM API Bills by 80% Using Prefix Caching & Tiered Routing (2026 Numbers)"* -> Set `canonical_url` to `https://stackcost-dev.pages.dev/guides/how-to-cut-llm-api-costs-by-80-percent`
2. *"Zapier vs Make vs Self-Hosted n8n: The Exact Math Behind Multi-Step AI Workflows"* -> Set `canonical_url` to `https://stackcost-dev.pages.dev/compare/zapier-vs-make-vs-n8n-pricing`

---

## 7. Agent-Native Launch Post (`r/ClaudeAI`, `r/cursor`, `r/MCP`, `r/LocalLLaMA`)

**Title:**
`I built a zero-auth MCP server + llms.txt + live JSON pricing API so Claude Code & Cursor stop hallucinating 2026 LLM, n8n, and GPU costs`

**Body:**
> Every time I asked an AI coding agent "what will 50K runs of Claude Sonnet vs DeepSeek cost with prompt caching?" or "compare Zapier vs Make vs self-hosted n8n", it guessed outdated 2024 prices or ignored >272K context multipliers and Zapier per-step multiplication.
>
> So I exposed all of StackCost's audited December 2026 benchmarks as pure agent-readable endpoints (no API keys, no signup):
> - **`/llms.txt`** & **`/llms-full.txt`**: https://stackcost-dev.pages.dev/llms.txt
> - **Static JSON Pricing API**: https://stackcost-dev.pages.dev/api/v1/pricing.json
> - **Zero-dependency Stdio MCP server** (`packages/stackcost-mcp/index.mjs` on GitHub): exposes `estimate_llm_api_cost`, `compare_automation_tco`, `compare_mor_payment_fees` (for Lemon Squeezy Mar 2027 sunset alternatives), and `gpu_vs_api_breakeven`.
>
> Every MCP response also gives you a pre-filled interactive URL so you can open the live sliders and copy a Markdown budget table for your team. Repo + MCP setup: https://stackcost-dev.pages.dev/for-agents

