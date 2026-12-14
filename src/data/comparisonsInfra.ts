import type { ComparisonArticle } from './comparisons';

export const COMPARISONS_INFRA: ComparisonArticle[] = [
  {
    slug: 'vercel-vs-cloudflare-pages-vs-netlify-pricing',
    title: 'Vercel vs Cloudflare Pages vs Self-Hosted VPS Pricing (2026)',
    metaDescription:
      'Compare 2026 seat taxes, bandwidth overages, and serverless compute costs across Vercel Pro, Cloudflare Pages/Workers ($0 egress), and Hetzner/Hostinger Coolify VPS.',
    category: 'Infrastructure',
    ogImage: '/images/og-infra.jpg',
    readingTime: '7 min read',
    verdictTitle: 'Quick Verdict: Zero-Egress Cloudflare Beats Seat Taxes Every Time',
    verdictSummary:
      'Vercel Pro ($20/deploying seat) delivers premier Next.js DX for 1–2 person teams under 1 TB transfer. For static/Astro sites, content publications, or bandwidth-heavy apps, Cloudflare Pages Free ($0 unlimited static bandwidth) + Workers Paid ($5/mo, $0 egress) eliminates surprise egress bills permanently.',
    calculatorHref: '/calculators/saas-infra-mor-fees',
    calculatorCta: 'Estimate Your Exact Hosting Bill →',
    quickTable: {
      headers: ['Platform', 'Base Plan', 'Included Bandwidth', 'Seat Tax', 'Overage Risk'],
      rows: [
        ['Cloudflare Pages/Workers', '$0 Free / $5 Paid', 'Unlimited static ($0 egress)', '$0/seat', 'Very Low ($0.30 / extra 1M Worker req)'],
        ['Vercel Pro', '$20/seat/mo ($20 credit)', '1 TB Fast Data Transfer', '$20 per deploying Git author', 'Medium-High on heavy media/SSR spikes'],
        ['Hetzner + Coolify VPS', '~€5.49 + €0.50 IPv4', '20 TB included traffic', '$0/seat', 'Near Zero (hard resource cap)'],
        ['Hostinger KVM VPS', 'From $6.49/mo promo', '4–32 TB generous cap', '$0/seat', 'Zero (flat monthly subscription)'],
      ],
    },
    sections: [
      {
        heading: 'Where Serverless Frontend Bills Unexpectedly Spike',
        paragraphs: [
          'Two mechanisms inflate PaaS hosting invoices as a SaaS grows: per-seat Git pusher fees and bandwidth egress. On Vercel Pro, adding five engineers who commit to main costs $100/month before serving a single customer, and serving high-resolution images or uncached SSR responses past 1 TB triggers metered transfer overages.',
          'Cloudflare’s economic advantage stems from owning its global edge network—allowing $0 egress across Pages, Workers, and R2 object storage. Even a 500,000-visit/month Astro documentation or calculator site routinely costs $0–$5/month on Cloudflare.',
        ],
      },
      {
        heading: 'When Self-Hosting on Hetzner or Hostinger with Coolify Wins',
        paragraphs: [
          'If your app runs long-lived WebSockets, heavy Node/Python background jobs, Puppeteer rendering, or Docker microservices (like n8n + Redis + Postgres), serverless execution timeouts fight against your architecture. Installing open-source Coolify on a $6.50/mo Hetzner CX23 or Hostinger KVM VPS reproduces Vercel-style Git push deploys with 20 TB free traffic and zero per-seat fees.',
        ],
      },
    ],
    recommendedPartners: ['cloudflare', 'hetzner', 'hostinger', 'digitalocean'],
    faqs: [
      {
        question: 'Can I host commercial affiliate or AdSense sites on Cloudflare Pages Free?',
        answer:
          'Yes. Unlike Vercel Hobby (which restricts commercial usage and requires upgrading to $20/mo Pro), Cloudflare Pages explicitly allows commercial websites on its Free tier with unlimited static requests and zero bandwidth fees.',
      },
      {
        question: 'How fast is an Astro static site on Cloudflare Pages?',
        answer:
          'Because Astro emits pre-rendered HTML and zero unnecessary client JavaScript, TTFB globally typically sits between 20ms and 60ms across Cloudflare’s edge PoPs, scoring 98–100 on Core Web Vitals.',
      },
    ],
    relatedSlugs: ['supabase-vs-neon-vs-planetscale-pricing', 'stripe-vs-lemon-squeezy-vs-paddle-fees'],
  },
  {
    slug: 'supabase-vs-neon-vs-planetscale-pricing',
    title: 'Supabase vs Neon vs DigitalOcean Managed Postgres Pricing (2026)',
    metaDescription:
      'Compare 2026 Postgres pricing: Supabase Pro ($25/org + Auth/Storage), Neon Launch pay-as-you-go ($0.106/CU-hr), and DigitalOcean Managed Postgres ($15 flat).',
    category: 'Infrastructure',
    ogImage: '/images/og-infra.jpg',
    readingTime: '7 min read',
    verdictTitle: 'Quick Verdict: Bundle Value vs. Scale-to-Zero Compute',
    verdictSummary:
      'Supabase Pro ($25/mo) is unbeatable when you use Postgres + Auth (100K MAU included) + Storage together. Neon Launch ($0 base, $0.106/CU-hr) wins for multi-project indie builders and intermittent dev/staging workloads that scale to zero. DigitalOcean ($15 flat) wins when you want predictable fixed bills with zero egress surprises.',
    calculatorHref: '/calculators/saas-infra-mor-fees',
    calculatorCta: 'Model Your Database Monthly Spend →',
    quickTable: {
      headers: ['Database', 'Entry Paid Price', 'Compute Billing', 'Storage & Egress', 'Best Use Case'],
      rows: [
        ['Supabase Pro', '$25/mo org ($10 credit)', '24/7 Micro included; +$10/extra proj', '8 GB disk, 250 GB egress ($0.09/GB extra)', 'Full SaaS backend (DB + 100K Auth + Storage)'],
        ['Neon Launch', '$0 fixed base (PAYG)', '$0.106 / CU-hour (scales to zero)', '$0.35/GB-mo; 500 GB free egress', 'Bursty apps, preview branches, 10+ side projects'],
        ['DigitalOcean Postgres', '$15/mo flat', 'Dedicated 1 GB RAM / 1 vCPU', '10 GB SSD; predictable flat billing', 'Steady 24/7 workloads avoiding egress traps'],
      ],
    },
    sections: [
      {
        heading: 'The Math: Active Compute Hours vs. 24/7 Always-On',
        paragraphs: [
          'A single Neon Compute Unit (1 CU ≈ 1 vCPU / 4 GB RAM) running 24/7 for 730 hours costs ~$77.38/month plus $0.35/GB storage. That is why Neon’s superpower is scale-to-zero: a low-traffic SaaS or internal tool active 4 hours/day (120 CU-hours/mo) pays only ~$12.72/month with zero base fee—and up to 100 free projects on the Free tier.',
          'Conversely, once your SaaS has steady global 24/7 traffic keeping connections warm all day, Supabase Pro ($25/mo including 100K Auth MAU) or DigitalOcean Managed Postgres ($15–$60/mo) beats metered serverless compute by 2x–3x.',
        ],
      },
      {
        heading: 'Watch Supabase Multi-Project & Egress Add-Ons',
        paragraphs: [
          'Supabase’s $25/mo Pro fee covers your organization plus one $10 compute credit (enough for one Micro project). Spinning up three production projects inside the same org adds ~$20/mo in additional compute instances. Always cache public read endpoints behind Cloudflare so you never pay $0.09/GB database egress on static queries.',
        ],
      },
    ],
    recommendedPartners: ['supabase', 'digitalocean', 'cloudflare'],
    faqs: [
      {
        question: 'Does Supabase Free pause my database in production?',
        answer:
          'Yes—Supabase Free projects automatically pause after 7 days of inactivity. Upgrade to Pro ($25/mo) or move low-traffic side projects to Neon Free (which wakes transparently on incoming queries in a few hundred milliseconds).',
      },
    ],
    relatedSlugs: ['vercel-vs-cloudflare-pages-vs-netlify-pricing', 'stripe-vs-lemon-squeezy-vs-paddle-fees'],
  },
  {
    slug: 'deepseek-vs-gpt-vs-claude-cost-per-million-tokens',
    title: 'DeepSeek V4.1 vs OpenAI GPT-6 vs Claude 5.5 Cost Per Million Tokens (2026)',
    metaDescription:
      'Exact 2026 cost-per-million-token analysis comparing DeepSeek V4.1-Flash & V4 Pro (peak vs off-peak) against GPT-6.1 and Claude 5.5.',
    category: 'LLM APIs',
    ogImage: '/images/og-llm.jpg',
    readingTime: '6 min read',
    verdictTitle: 'Quick Verdict: 5x–15x Cost Gap for Prefix-Heavy & Off-Peak Jobs',
    verdictSummary:
      'DeepSeek V4.1-Flash off-peak ($0.15 in / $0.003 cache hit / $0.60 out) and V4 Pro off-peak ($0.66 in / $1.98 out) undercut GPT-6.1 Sol and Claude Sonnet 5.5 ($2 in / $10 out) by 70%–94%—especially on prefix-cached RAG and weekend/overnight batch pipelines.',
    calculatorHref: '/calculators/llm-api-cost?req=100000&in=5000&out=700&cache=80&offpeak=80',
    calculatorCta: 'Compare DeepSeek vs GPT & Claude Live →',
    quickTable: {
      headers: ['Model', 'Standard Input', 'Cache Hit Input', 'Output / 1M', '100M Blended Token Est.*'],
      rows: [
        ['DeepSeek V4.1-Flash (Off-Peak)', '$0.15', '$0.003', '$0.60', '~$14–$28'],
        ['Claude Haiku 5.5', '$0.10', '$0.010', '$0.50', '~$16–$30'],
        ['DeepSeek V4 Pro (Off-Peak)', '$0.66', '$0.022', '$1.98', '~$55–$90'],
        ['Gemini 3.8 Flash (Intro)', '$0.75', '$0.075', '$3.75', '~$105–$160'],
        ['Claude Sonnet 5.5 / GPT-6.1 Sol', '$2.00', '$0.100', '$10.00', '~$260–$380'],
      ],
    },
    sections: [
      {
        heading: 'How DeepSeek’s Peak vs. Off-Peak Schedule Cuts Batch Bills in Half',
        paragraphs: [
          'Unlike flat-rate US providers, DeepSeek applies a 2x weekday peak multiplier during high-demand UTC business hours and drops rates by 50% during off-peak UTC hours, weekends, and holidays. For asynchronous data enrichment, translation, SEO categorization, or nightly evals, scheduling cron jobs inside off-peak windows instantly halves your bill without sacrificing reasoning depth.',
        ],
      },
      {
        heading: 'Data Residency & Compliance Trade-Offs',
        paragraphs: [
          'Cost alone is never the whole decision. Enterprise healthcare (HIPAA), EU financial services, and strict US-data-residency contracts (Anthropic offers explicit US inference_geo routing at a 1.1x multiplier) require zero-retention US/EU endpoints. If you want DeepSeek weights with strict Western data privacy, host open weights on RunPod Secure Cloud or route through a zero-data-retention API gateway.',
        ],
      },
    ],
    recommendedPartners: ['aimlapi', 'openrouter', 'runpod'],
    faqs: [
      {
        question: 'Is DeepSeek API compatible with the official OpenAI SDK?',
        answer:
          'Yes. DeepSeek exposes an OpenAI-compatible chat completions endpoint—you simply swap baseURL and apiKey, or route through a multi-model gateway like AI/ML API or OpenRouter.',
      },
    ],
    relatedSlugs: ['openai-vs-anthropic-vs-gemini-api-pricing', 'self-hosting-llm-vs-api-breakeven-cost'],
  },
  {
    slug: 'n8n-cloud-vs-self-hosted-vps-cost',
    title: 'n8n Cloud vs Self-Hosted VPS Cost (2026): When Does Self-Hosting Pay Off?',
    metaDescription:
      'Honest TCO comparison of n8n Cloud (€20–€145+/mo) versus self-hosted Docker n8n on Hetzner, Hostinger KVM, and DigitalOcean including DevOps time.',
    category: 'Automation',
    ogImage: '/images/og-automation.jpg',
    readingTime: '6 min read',
    verdictTitle: 'Quick Verdict: Cloud Wins Under 2,500 Runs; Self-Host Wins Above 10,000',
    verdictSummary:
      'If you run fewer than 2,500 monthly workflows, n8n Cloud Starter (€20/mo) is worth every cent to avoid maintaining SSL, backups, and upgrades. Above 10,000 runs/mo (€50–€145+/mo on Cloud), a $6.50–$24/mo VPS saves $500–$1,800+ per year while unlocking custom NPM packages and unlimited executions.',
    calculatorHref: '/calculators/automation-tco?runs=25000&steps=12&seats=2',
    calculatorCta: 'Calculate Your Cloud vs VPS Breakeven →',
    quickTable: {
      headers: ['Deployment', 'Monthly Cost', 'Monthly Executions', 'Concurrency', 'Maintenance Overhead'],
      rows: [
        ['n8n Cloud Starter', '€20/mo (~$21.60)', '2,500 runs', '5 concurrent', 'Zero (fully managed)'],
        ['n8n Cloud Pro', '€50–€145/mo', '10K–50K runs', '20–50 concurrent', 'Zero (auto-upgrades)'],
        ['Hostinger KVM 1/2 (1-Click)', '~$6.99/mo promo', '100K+ (hardware bound)', '10–25+ (queue mode)', 'Low (~30 min/mo updates)'],
        ['Hetzner CX23 (4 GB RAM)', '~$6.50/mo', '150K+ (with Redis)', '20–40+ (queue mode)', 'Medium (Docker Compose + Caddy)'],
        ['DigitalOcean 4 GB Droplet', '$24.00/mo', '150K+ (with Redis)', '20–40+ (queue mode)', 'Low-Medium (automated snapshots)'],
      ],
    },
    sections: [
      {
        heading: 'Include Your Own Time in the Self-Hosting Equation',
        paragraphs: [
          'Too many blog posts claim self-hosted n8n costs "$5/month" while ignoring initial setup, automated Postgres backups, TLS certificates, and monthly Docker image upgrades. Budget 2 hours for initial Docker Compose + Watchtower/backup setup and ~30 minutes per month of upkeep. Even valuing engineering time at $50/hr, self-hosting breaks cleanly ahead once your workload crosses n8n Cloud’s €50–€145/mo Pro brackets.',
        ],
      },
      {
        heading: '3 Capabilities You Only Unlock by Self-Hosting',
        paragraphs: ['Beyond pure dollar savings, self-hosting removes three technical ceilings:'],
        bullets: [
          'Community Nodes & Custom NPM Libraries: Install FFmpeg, Puppeteer, or custom Python/Node packages directly inside your container.',
          'Unlimited Webhook Debugging & Test Runs: Iterate freely on complex AI agent prompts without watching a monthly execution meter drain.',
          'Private VPC Access: Query internal Postgres databases or on-prem ERPs over Tailscale/WireGuard without exposing databases to the public internet.',
        ],
      },
    ],
    recommendedPartners: ['hostinger', 'hetzner', 'digitalocean', 'n8n'],
    faqs: [
      {
        question: 'Which VPS has the easiest setup if I am not a Linux sysadmin?',
        answer:
          'Hostinger KVM VPS offers a built-in 1-click n8n Docker template directly in hPanel with automatic reverse proxy setup, making it the fastest beginner route.',
      },
    ],
    relatedSlugs: ['zapier-vs-make-vs-n8n-pricing', 'vercel-vs-cloudflare-pages-vs-netlify-pricing'],
  },
  {
    slug: 'self-hosting-llm-vs-api-breakeven-cost',
    title: 'Self-Hosting Open-Weight LLMs vs Managed API: Exact 2026 Breakeven Math',
    metaDescription:
      'When does renting a 24/7 H100 or A100 GPU running vLLM actually beat OpenAI, Claude, Gemini, and DeepSeek API pricing? Full utilization math inside.',
    category: 'Cloud GPU',
    ogImage: '/images/og-llm.jpg',
    readingTime: '8 min read',
    verdictTitle: 'Quick Verdict: You Need ~200M+ Output Tokens/Mo to Beat Mid-Tier APIs',
    verdictSummary:
      'Renting a reliable 24/7 H100 (~$2,183/mo on RunPod Secure) only beats a $10/1M output API (Sonnet 5.5 / GPT-6.1 Sol) above ~218M output tokens/month—and almost never beats budget APIs ($0.50–$1.50/1M) on pure cost alone. Self-host for privacy, fine-tuned weights, or >250M steady monthly tokens.',
    calculatorHref: '/calculators/cloud-gpu-cost?tab=breakeven&tok=220',
    calculatorCta: 'Run Your Exact GPU vs API Breakeven →',
    quickTable: {
      headers: ['Target Managed API Rate', 'Monthly Cost of 1× H100 24/7', 'Exact Token Breakeven / Mo', 'Verdict Below 100M Tokens'],
      rows: [
        ['Flagship ($20/1M out — Opus 5.5 / Carbon)', '~$2,183/mo (RunPod Sec)', '~109M output tokens/mo', 'API wins below 109M/mo'],
        ['Workhorse ($10/1M out — Sonnet 5.5 / Sol)', '~$2,183/mo (RunPod Sec)', '~218M output tokens/mo', 'API wins decisively'],
        ['Fast Tier ($3.75/1M out — Gemini 3.8 Flash)', '~$2,183/mo (RunPod Sec)', '~582M output tokens/mo', 'API wins by 5x+'],
        ['Budget ($0.60–$1.20/1M — DeepSeek / Haiku)', '~$2,183/mo (RunPod Sec)', '1.8B–3.6B output tokens/mo', 'API wins unless compliance requires VPC'],
      ],
    },
    sections: [
      {
        heading: 'Why Naive "Tokens Per Second" Math Tricks Founders Into Overpaying',
        paragraphs: [
          'A single H100 running a quantized 70B model via vLLM with continuous batching can push 450+ aggregate output tokens/second—theoretically over 1.1 billion tokens/month. Dividing $2,183 by 1.1B yields a seductive "$0.002 per 1K tokens."',
          'In real production, traffic is never flat 24/7. You must provision GPUs for peak 2 PM weekday concurrency, leaving 60%–75% of overnight GPU capacity idle unless you run scale-to-zero Serverless (Modal / RunPod Serverless) or fill overnight idle capacity with async batch pipelines.',
        ],
      },
      {
        heading: 'Three Valid Reasons to Self-Host Even Below Cost Breakeven',
        paragraphs: ['Self-hosting is still the right engineering decision in three clear scenarios:'],
        bullets: [
          'Custom Fine-Tuned Domain Models: A LoRA-tuned 8B–32B model running on a single $0.34–$0.89/hr RTX 4090 ($250–$650/mo) can match a $20/1M flagship model on narrow extraction or domain classification tasks.',
          'Strict Regulatory Privacy / Zero Third-Party Retention: Healthcare, legal, defense, and enterprise banks often mandate single-tenant GPU pods.',
          'Rate-Limit Immunity & Latency Control: Dedicated vLLM pods eliminate shared-API 429 throttling during product launches or bulk batch runs.',
        ],
      },
    ],
    recommendedPartners: ['runpod', 'vastai', 'aimlapi'],
    faqs: [
      {
        question: 'Does Serverless GPU solve the utilization penalty for self-hosted LLMs?',
        answer:
          'Partially. Modal ($3.95/hr H100) and RunPod Serverless ($4.55/hr H100) eliminate overnight idle burn, dropping the breakeven point dramatically for spiky traffic—as long as your model weights load fast enough to keep cold starts under 3–8 seconds.',
      },
    ],
    relatedSlugs: ['runpod-vs-lambda-vs-modal-vs-vast-ai-gpu-pricing', 'deepseek-vs-gpt-vs-claude-cost-per-million-tokens'],
  },
];
