/**
 * StackCost Automated Production Build, SEO, Internal Link & JSON-LD Auditor
 * Run via: `npm run audit:site` after `npm run build`
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  console.error('❌ dist/ directory not found. Run `npm run build` first.');
  process.exit(1);
}

function walkHtml(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkHtml(full));
    } else if (entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

const htmlFiles = walkHtml(distDir);
const routeSet = new Set();

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  if (rel === 'index.html') {
    routeSet.add('/');
  } else if (rel.endsWith('/index.html')) {
    routeSet.add('/' + rel.slice(0, -'/index.html'.length));
  } else if (rel.endsWith('.html')) {
    routeSet.add('/' + rel.slice(0, -'.html'.length));
  }
}

const errors = [];
const warnings = [];
const seenTitles = new Map();
let totalJsonLdBlocks = 0;
let totalInternalLinksChecked = 0;

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  const is404 = rel === '404.html' || rel === '404/index.html';

  // 1. Title check
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch || titleMatch[1].trim().length < 10) {
    errors.push(`[${rel}] Missing or too-short <title>`);
  } else {
    const t = titleMatch[1].trim();
    if (seenTitles.has(t)) {
      errors.push(`[${rel}] Duplicate <title> "${t}" (also in ${seenTitles.get(t)})`);
    } else {
      seenTitles.set(t, rel);
    }
  }

  // 2. Meta description check
  if (!is404) {
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    if (!descMatch || descMatch[1].trim().length < 40) {
      errors.push(`[${rel}] Missing or too-short meta description`);
    }
  }

  // 3. Canonical check
  if (!/<link\s+rel="canonical"\s+href="https?:\/\/[^"]+"/i.test(html)) {
    errors.push(`[${rel}] Missing canonical link tag`);
  }

  // 4. OG Image exists in dist/
  const ogImgMatch = html.match(/<meta\s+property="og:image"\s+content="https?:\/\/[^/]+(\/[^"]+)"/i);
  if (ogImgMatch) {
    const assetPath = path.join(distDir, ogImgMatch[1].replace(/^\//, ''));
    if (!fs.existsSync(assetPath)) {
      errors.push(`[${rel}] OG image asset missing in dist: ${ogImgMatch[1]}`);
    }
  } else {
    errors.push(`[${rel}] Missing og:image meta tag`);
  }

  // 5. JSON-LD syntax validation
  const ldRegex = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let ldMatch;
  let pageLdCount = 0;
  while ((ldMatch = ldRegex.exec(html)) !== null) {
    pageLdCount++;
    totalJsonLdBlocks++;
    try {
      const parsed = JSON.parse(ldMatch[1]);
      if (!parsed['@context'] || !parsed['@type']) {
        errors.push(`[${rel}] JSON-LD missing @context or @type`);
      }
    } catch (e) {
      errors.push(`[${rel}] Invalid JSON-LD syntax: ${e.message}`);
    }
  }
  if (pageLdCount === 0) {
    warnings.push(`[${rel}] Zero JSON-LD blocks`);
  }

  // 6. Internal link integrity check
  const hrefRegex = /href="(\/[^"#?]*)(?:[?#][^"]*)?"/gi;
  let hrefMatch;
  while ((hrefMatch = hrefRegex.exec(html)) !== null) {
    const rawTarget = hrefMatch[1];
    if (
      rawTarget.startsWith('/_astro/') ||
      rawTarget.startsWith('/images/') ||
      rawTarget.startsWith('/api/') ||
      rawTarget.startsWith('/.well-known/') ||
      rawTarget === '/llms.txt' ||
      rawTarget === '/llms-full.txt' ||
      rawTarget === '/favicon.svg' ||
      rawTarget === '/robots.txt' ||
      rawTarget.endsWith('.xml')
    ) {
      const assetPath = path.join(distDir, rawTarget.replace(/^\//, ''));
      if (!fs.existsSync(assetPath)) {
        errors.push(`[${rel}] Broken static asset/API link: ${rawTarget}`);
      }
      continue;
    }
    const normalized = rawTarget.length > 1 ? rawTarget.replace(/\/$/, '') : '/';
    totalInternalLinksChecked++;
    if (!routeSet.has(normalized)) {
      errors.push(`[${rel}] Broken internal route link: ${rawTarget}`);
    }
  }
}

// 7. Sitemap, robots.txt & Agent GEO endpoints check
for (const reqFile of [
  'robots.txt',
  'sitemap-index.xml',
  'sitemap-0.xml',
  'favicon.svg',
  'llms.txt',
  'llms-full.txt',
  'api/v1/pricing.json',
  '.well-known/agent.json',
]) {
  const fullReq = path.join(distDir, reqFile);
  if (!fs.existsSync(fullReq)) {
    errors.push(`Missing required root/agent file in dist/: ${reqFile}`);
  } else if (reqFile.endsWith('.json')) {
    try {
      JSON.parse(fs.readFileSync(fullReq, 'utf8'));
    } catch (e) {
      errors.push(`Invalid JSON in ${reqFile}: ${e.message}`);
    }
  }
}

console.log('====================================================');
console.log('StackCost Production SEO & Build Audit Summary');
console.log('====================================================');
console.log(`Built HTML pages:          ${htmlFiles.length}`);
console.log(`Unique page titles:        ${seenTitles.size}`);
console.log(`Valid JSON-LD blocks:      ${totalJsonLdBlocks}`);
console.log(`Internal links verified:   ${totalInternalLinksChecked}`);
console.log(`Warnings:                  ${warnings.length}`);
console.log(`Errors:                    ${errors.length}`);

if (warnings.length > 0) {
  console.log('\nWarnings:');
  warnings.forEach((w) => console.log('  ⚠️ ', w));
}

if (errors.length > 0) {
  console.error('\n❌ Audit FAILED with errors:');
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

console.log('\n✅ ALL SEO, JSON-LD, OG ASSET, SITEMAP & INTERNAL LINK CHECKS PASSED!');
