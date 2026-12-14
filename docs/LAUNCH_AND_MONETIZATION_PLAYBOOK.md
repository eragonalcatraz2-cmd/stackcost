# StackCost 出海上线、大陆无外卡/BTC 收款与变现实操手册

> 这份手册专为**中国大陆个人开发者（无海外银行卡、无海外公司 / Stripe）**编写，包含 **0 元部署上线 → Day 1 BTC 变现 → AdSense 电汇到国内卡 → Payoneer 接高佣金海外联盟** 的完整落地方案。

---

## 第一步：5 分钟 0 成本部署上线（无需海外信用卡）

本站是纯 Astro 静态站（`dist/` 全静态 HTML），**托管费 $0/月，全球无限流量**。

### 推荐托管：Cloudflare Pages（允许商业广告与联盟，完全免费）
1. 在 GitHub 新建一个仓库（Public 或 Private 均可），将 `stackcost` 目录推送上去：
   ```bash
   git init
   git add .
   git commit -m "Initial StackCost 2026 release"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/stackcost.git
   git push -u origin main
   ```
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)（用普通邮箱即可注册，**不需要绑信用卡**）→ 左侧 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 选中 `stackcost` 仓库，构建配置填：
   - **Framework preset**: `Astro`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. 点击 **Save and Deploy**，1 分钟内获得全球 HTTPS 网址（如 `https://stackcost.pages.dev`）。

### 关于自定义域名（申请 Google AdSense 必需）
- Google AdSense **必须绑定独立顶级域名**（不能用 `.pages.dev` 子域名审核）。
- 建议购买一个简短干净的 `.com` / `.dev` / `.tools` 域名（首年约 ¥70–¥90，可在阿里云/腾讯云/Spaceship/Namecheap 用支付宝购买，再把 DNS NS 指向 Cloudflare 免费解析）。
- 买好域名后，**只改 3 处即可全站同步**：
  1. `astro.config.mjs` 里的 `site: 'https://你的域名.com'`
  2. `src/config/site.ts` 里的 `SITE.url`、`SITE.email`、`MONETIZATION.cryptoSupport.btcAddress`
  3. `public/robots.txt` 里的 `Sitemap: https://你的域名.com/sitemap-index.xml`

---

## 第二步：四条大陆个人 100% 可收款变现渠道（按上线时间轴）

### 轨道 1（上线第 1 天立刻生效）：BTC 广告网 A-ADS + 直接赞助位
在等 Google AdSense 审核的 2–4 周空窗期，不要白白浪费首发 Reddit / Hacker News 流量：
1. **A-ADS（Anonymous Ads）**：
   - 前往 `https://aads.com/`，选择 **Earn -> Create Ad Unit**，填你的域名和你的 **BTC 钱包地址**（无需海外卡、无需复杂 KYC）。
   - 拿到数字 `Unit ID` 后，粘贴到 `src/config/site.ts` 的 `MONETIZATION.aAdsUnitId: '你的ID'`，推送代码即自动展示不扰民的科技横幅并按日结算 BTC。
2. **BTC 打赏与 B2B 直接赞助（`/sponsor` 页面已内置）**：
   - 把 `src/config/site.ts` 里的 `btcAddress` 换成你自己的 BTC 收款地址（推荐自己掌管私钥的硬件/软件钱包地址）。
   - 后续当某个计算器（例如 Zapier vs n8n 或 LLM API 计算器）有了每月几千精准流量，很多海外 AI/云厂商愿意花 **$250–$800/月** 买页面内的置顶赞助位，直接收 BTC / USDT，零汇率损失、零平台抽成。

---

### 轨道 2（第 2–4 周核心长期大头）：Google AdSense 中国大陆电汇
B2B 开发者、云计算、AI API 和支付工具是 Google AdSense **RPM（千次展示收入）最高**的赛道之一（欧美流量常年 $12–$35+ RPM）。

1. **站内过审条件我已全部内置好**：
   - 原创交互工具（5 个无登录实用计算器）+ 40+ 篇原创数据深度对比/拆解页
   - 完整必备合规页：`/about`、`/methodology`、`/privacy-policy`、`/terms`、`/affiliate-disclosure`
2. **申请与收款流程（纯中国大陆个人身份）**：
   - 绑定独立域名并被 Google 收录 15–30 页后，用中国大陆地区注册 Google AdSense。
   - 过审后把 `ca-pub-xxxxxxxxxxxxxxxx` 和广告位 ID 填入 `src/config/site.ts` 的 `MONETIZATION.adsenseClientId` 与 `adsenseSlots`（填上后会自动替换 A-ADS）。
   - **税务**：后台填写 **W-8BEN**（选非美国个人居民，享受中美税收协定，美国预扣税可降至 0%）。
   - **PIN 码**：收益满 $10 后 Google 会寄送平信到你的中国大陆地址（务必用精准拼音 + 手机号写在地址栏第二行方便邮局联系）。
   - **收款银行卡（推荐招商银行一卡通）**：
     - 账户姓名（拼音，名在前姓在后，如 `SAN ZHANG`）
     - 银行英文名：`China Merchants Bank, H.O.`
     - SWIFT BIC：`CMBCCNBS`（建议向招行客服二次核实你开户行代码）
     - 满 $100 每月 21–26 日自动电汇入账，在招行 App 完成“汇入申报”后一键结汇人民币（使用每年 5 万美元个人便利化额度）。

---

### 轨道 3（高佣金美金复利）：Payoneer / PingPong + 大陆可收款联盟池
> **关键防坑**：我已在站内**刻意剔除了强依赖 Stripe 收款的商家**（如 Railway 等），主推位全部锁定为支持 **Payoneer/PingPong 虚拟美金户** 或 **支付宝/稳定币** 的高单价项目！

#### 第 1 步：免费开一个收款中转账户（只需大陆身份证 + 国内卡）
- 注册 **Payoneer（派安盈）** 或 **PingPong**，通过身份证实名后免费开通 **Global Payment Service（美国 ACH / 欧洲本地虚拟银行收款账号）**。
- 佣金到账后直接提现人民币到国内个人银行卡或支付宝。

#### 第 2 步：按优先级申请这 6 个高佣金联盟（审批通过后只改 `src/config/affiliates.ts` 一处！）

| 优先级 | 商家 / 平台 | 佣金比例 | 大陆收款路径 | 站内对应流量页 | 申请入口 |
|---|---|---|---|---|---|
| **P0** | **Hostinger KVM VPS** | **40%+ / 单**（30天 Cookie） | Payoneer / 电汇直连 | Automation 计算器、n8n VPS 攻略 | `https://www.hostinger.com/affiliates` |
| **P0** | **AI/ML API Gateway** | **30% 持续**（90天 Cookie） | Payoneer / 电汇直连 | LLM API 计算器、OpenAI/Claude 对比 | `https://aimlapi.com/affiliate-program` |
| **P0** | **DigitalOcean** | **10% 持续 12 个月** | CJ Affiliate → Payoneer ACH | VPS/SaaS 计算器、DO/n8n 攻略 | `https://www.digitalocean.com/affiliate-program` |
| **P1** | **Make.com** | **20%–35% 持续** | Impact / Partner → Payoneer | Zapier vs Make vs n8n 全系页 | `https://www.make.com/en/partners-directory` |
| **P1** | **Vultr Cloud** | **最高 $100 / 有效新客** | CJ / Impact / Direct → Payoneer | Cloud GPU & VPS 攻略页 | `https://www.vultr.com/affiliate/` |
| **P1** | **Creem.io / Paddle** | 合作分成 + MoR 返佣 | Creem 支持支付宝/稳定币；Paddle 支持 Payoneer | Lemon Squeezy 2027 迁移全系页 | `https://www.creem.io/` & `https://www.paddle.com/partners` |

> **如何一键替换全站联盟链接**：拿到推广链接后，打开 `src/config/affiliates.ts`，把对应商家的 `url` 字段替换成你的专属推广链接，`git push` 后全站 51 个页面的所有推荐按钮会自动生效。

---

### 轨道 4（进阶叠加）：用 Creem 顺带卖 $19「2026 全套 Excel 财务测算模型包」
当你发现某个计算器流量起量后，可以用 **Creem.io**（支持中国大陆身份证注册、**直接提现人民币到支付宝或稳定币**）上架一个 $19 的“CTO 预算汇报 Excel/Notion 模板包”，把结账链接填进 `src/config/site.ts` 的 `MONETIZATION.proExportCheckoutUrl`，直接把纯流量站升级成 **“广告 + 联盟 + 数字产品”三引擎印钞机**。

---

## 第三步：上线后 30 天冷启动与 SEO 加速清单

### 第 1 周：提交搜索引擎 + 拿第一批高质量自然外链
1. **Google Search Console**：验证域名 → 提交 `https://你的域名/sitemap-index.xml` → 手动对 5 个计算器页和首页点“请求编入索引”。
2. **Bing Webmaster Tools**：一键从 Google Search Console 导入（同时覆盖 Bing、DuckDuckGo、Yahoo 和 ChatGPT 搜索引用！）。
3. **发首波冷启动帖子**（直接复制 `docs/DISTRIBUTION_KIT.md` 里的英文模板）：
   - Day 2：发 **Show HN**（Hacker News 对“免登录开源/免费定价计算器”非常友好，一旦上首页单日 1 万–5 万精准开发者访问 + 数十条高权重博客外链！）
   - Day 3：发 Reddit `r/n8n`（带 Zapier vs n8n 真实账单数据，不要发硬广链接，用干货讨论自然附计算器链接）
   - Day 4：发 Reddit `r/SaaS` & `r/indiehackers`（切中 **Lemon Squeezy 2027 年 3 月关停迁移** 痛点！）
   - Day 5：发 Reddit `r/LocalLLaMA`（切中 **自建 H100 vs API 218M Token 盈亏平衡点** 痛点！）
   - Day 7：把 2 篇深度攻略发到 **Dev.to** 和 **Hashnode**，务必在文章设置里填写 `canonical_url` 指向你自己的独立站页面（白嫖 DR 80+ 外链和收录提速）。

### 第 2–4 周：数据迭代与每月定价微调
- 免费开启 **Cloudflare Web Analytics**（把 token 填进 `src/config/site.ts`），观察哪 2 个计算器和对比页自然搜索量最高。
- 每月初花 15 分钟检查一遍各厂商定价是否有变动，直接修改 `src/data/*.ts` 并把 `src/config/site.ts` 的 `lastVerifiedDate` 更新为当月（例如 `January 2027`）——Google 极其偏爱持续保持最新月份的 `pricing 2027` 工具站！
