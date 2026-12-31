const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const products = require(path.join(root, '_src', '_data', 'products.js'));
const useCases = require(path.join(root, '_src', '_data', 'useCases.js'));
const site = require(path.join(root, '_src', '_data', 'site.js'));
const failures = [];
let softwareSchemaCount = 0;

// Canonical display names from the Store catalog or owner-recorded Partner Center identity.
const officialStoreTitles = new Map([
  ['9N75DWR9X2S7', 'Batch Translate Text with any AI'],
  ['9N3S7ZRPXGPH', 'Batch Watermark Image'],
  ['9N1DBC2G87HT', 'Batch Compress Image'],
  ['9MXZ6FLXKHJF', 'Batch Compress Video'],
  ['9P13V309MK2S', 'Batch Watermark Video'],
  ['9NM4PKDTHCBL', 'Batch Resize Video'],
  ['9PPKDVXPTLV0', 'Batch Resize Image'],
  ['9N2VHG38SS00', 'Batch Enhance Image'],
  ['9PB3Q7K9FVZQ', 'Batch File Organiser'],
  ['9N3B1B8DT39F', 'Batch Generate Text with any AI'],
  ['9MVGDGPTDRCX', 'Batch Generate Video'],
  ['9MVQZQ55W9DT', 'Batch Folder Color and Icon'],
  ['9N052LR4S1VD', 'Desktop Snow and Rain'],
  ['9PFR4V6827XQ', 'Batch Generate Image with any AI'],
  ['9P6KHZWC9HNR', 'Background Music Generator with any AI'],
  ['9NVDT0TTN0WH', 'Batch Merge PDFs'],
  ['9MZKRHK6NRRS', 'Batch Split PDFs'],
  ['9NS1L0DK0FQL', 'Batch Text to PDF'],
  ['9NNPJR6NP2S3', 'Batch Compress PDF'],
  ['9N5C4HHWCR6R', 'Batch Watermark PDF'],
  ['9N16J4D2MDM1', 'Batch Protect PDF'],
  ['9PL9P5D26FH6', 'Batch eSign PDF'],
  ['9N4L59QNL7P2', 'Personal Workspace'],
  ['9MW7722B1026', 'Key Rush'],
  ['9PG2KT0L8FQS', 'Chess with any AI'],
  ['9NWQFGC2VS2J', 'Night Hunter: Farm'],
  ['9N97B3HMR2GG', 'Little Desktop Pals'],
  ['9NCBXLVLR8J4', 'Night Hunter: Forest']
]);

const highIntentUseCaseSlugs = [
  'compress-pdfs-without-uploading-them',
  'reduce-scanned-pdfs-for-email-and-archiving',
  'add-watermarks-to-pdf-documents-in-batches',
  'watermark-client-pdf-proofs-before-sharing',
  'protect-pdf-deliverables-with-passwords',
  'convert-markdown-files-to-pdf-in-bulk',
  'resize-hundreds-of-images-at-once',
  'translate-multiple-documents-with-ai',
  'generate-product-descriptions-from-csv-with-ai',
  'split-multiple-pdfs-into-separate-pages'
];

if (JSON.stringify(site.priorityUseCaseSlugs) !== JSON.stringify(highIntentUseCaseSlugs)) {
  fail('Use-case directory priority does not match the approved high-intent set.');
}
for (const slug of site.featuredUseCaseSlugs) {
  if (!highIntentUseCaseSlugs.includes(slug)) fail(`Homepage features a non-priority use case: ${slug}.`);
}

function fail(message) {
  failures.push(message);
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '_src') return [];
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

function routeForFile(file) {
  const relative = path.relative(root, file).replace(/\\/g, '/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return `/${relative.slice(0, -'index.html'.length)}`;
  return `/${relative}`;
}

function localTargetExists(url, sourceFile) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.split('#')[0].split('?')[0]);
  } catch {
    pathname = url.split('#')[0].split('?')[0];
  }
  if (!pathname) return true;

  const candidate = pathname.startsWith('/')
    ? path.join(root, pathname.slice(1))
    : path.resolve(path.dirname(sourceFile), pathname);
  const resolved = pathname.endsWith('/') ? path.join(candidate, 'index.html') : candidate;
  return fs.existsSync(resolved);
}

function structuredDataNodes(html) {
  return Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)).flatMap((match) => {
    try {
      const document = JSON.parse(match[1]);
      return document['@graph'] || [document];
    } catch {
      return [];
    }
  });
}

const productCodes = new Set(products.map((product) => product.code));
const useCaseSlugs = new Set(useCases.map((useCase) => useCase.slug));
const useCaseIds = new Set(useCases.map((useCase) => useCase.id));
if (useCaseSlugs.size !== useCases.length) fail('Use cases: duplicate slug found.');
if (useCaseIds.size !== useCases.length) fail('Use cases: duplicate ID found.');

for (const useCase of useCases) {
  for (const code of useCase.products) {
    if (!productCodes.has(code)) fail(`${useCase.slug}: unknown product code ${code}.`);
  }
  for (const relatedSlug of useCase.relatedUseCases) {
    if (!useCaseSlugs.has(relatedSlug)) fail(`${useCase.slug}: unknown related use case ${relatedSlug}.`);
    if (relatedSlug === useCase.slug) fail(`${useCase.slug}: use case links to itself.`);
  }
}

for (const slug of highIntentUseCaseSlugs) {
  const useCase = useCases.find((item) => item.slug === slug);
  if (!useCase) {
    fail(`High-intent use case missing: ${slug}.`);
    continue;
  }
  if (useCase.steps.length < 5) fail(`${slug}: needs at least five distinct workflow steps.`);
  if (useCase.inputs.length < 4) fail(`${slug}: needs at least four concrete inputs.`);
  if (useCase.review.length < 4) fail(`${slug}: needs at least four human-review checks.`);
  if (useCase.faq.length < 2) fail(`${slug}: needs at least two specific FAQ answers.`);
  const editorialText = [useCase.summary, useCase.scenario, useCase.outcome, ...useCase.steps.map((step) => `${step.title} ${step.body}`), ...useCase.review, useCase.limitation, useCase.privacy].join(' ');
  if (editorialText.trim().split(/\s+/).length < 250) fail(`${slug}: content is too thin for a standalone high-intent page.`);
}

for (const product of products) {
  const storeId = product.storeUrl.split('/').pop().split('?')[0].toUpperCase();
  const officialTitle = officialStoreTitles.get(storeId);
  if (!officialTitle) {
    fail(`${product.code}: Microsoft Store ID ${storeId} is missing from the canonical title map.`);
    continue;
  }
  if (product.name !== officialTitle) fail(`${product.code}: product name must be "${officialTitle}", found "${product.name}".`);
  if (product.shortName !== officialTitle) fail(`${product.code}: short name must preserve the exact Store title "${officialTitle}".`);
  const titleSeparators = [' | ', ': ', ` ${String.fromCharCode(0x2014)} `];
  if (!titleSeparators.some((separator) => product.seoTitle.startsWith(officialTitle + separator))) fail(`${product.code}: SEO title must begin with the exact Store title.`);
  if (!/^\d+\.\d{2}$/.test(product.price?.current)) fail(`${product.code}: current US price is missing or malformed.`);
  if (!/^\d+\.\d{2}$/.test(product.price?.original)) fail(`${product.code}: original US price is missing or malformed.`);
  // The shown discount must follow from the two prices. 0 means no sale.
  const expectedDiscount = Math.round((1 - Number(product.price?.current) / Number(product.price?.original)) * 100);
  if (product.price?.discountPercent !== expectedDiscount) fail(`${product.code}: expected a ${expectedDiscount}% Store discount.`);
  if (product.price?.currency !== 'USD' || product.price?.region !== 'US') fail(`${product.code}: price must identify the US Store and USD.`);

  const generatedProductPage = path.join(root, product.url.slice(1));
  if (fs.existsSync(generatedProductPage)) {
    const productHtml = fs.readFileSync(generatedProductPage, 'utf8');
    if (!productHtml.includes(`<title>${product.seoTitle}</title>`)) fail(`${product.code}: generated page title does not match product SEO title.`);
    if (!productHtml.includes(`>${officialTitle}</h1>`)) fail(`${product.code}: generated h1 does not use the exact Store title.`);
    if (!productHtml.includes(`$${product.price.current}`)) fail(`${product.code}: generated page is missing the current US price.`);
    if (product.price.discountPercent > 0 && !productHtml.includes(`$${product.price.original}`)) fail(`${product.code}: generated page is missing the original US price.`);
    if (product.price.discountPercent > 0 && !productHtml.includes(`-${product.price.discountPercent}%`)) fail(`${product.code}: generated page is missing the Store discount.`);
    if (product.price.discountPercent === 0 && /-0%/.test(productHtml)) fail(`${product.code}: generated page shows a false zero-percent promotion.`);
    if ((product.status === 'release-candidate' || product.status === 'coming-soon') && (product.storeId !== storeId || !product.storeIdentity)) fail(`${product.code}: release-candidate Store identity metadata is incomplete.`);
    if (!productHtml.includes(`"priceCurrency": "${product.price.currency}"`)) fail(`${product.code}: generated SoftwareApplication offer is missing its price currency.`);
    if (/priceValidUntil/i.test(productHtml)) fail(`${product.code}: generated price offer must not publish an end date.`);

    const nodes = structuredDataNodes(productHtml);
    const software = nodes.find((node) => node['@type'] === 'SoftwareApplication');
    const webPage = nodes.find((node) => node['@type'] === 'WebPage');
    const organization = nodes.find((node) => node['@id'] === 'https://3thousand30.com/#organization');
    const softwareId = `https://3thousand30.com${product.url}#software`;
    if (!software) {
      fail(`${product.code}: SoftwareApplication structured data is missing.`);
    } else {
      softwareSchemaCount += 1;
      if (software['@id'] !== softwareId) fail(`${product.code}: SoftwareApplication @id is incorrect.`);
      if (software.name !== product.name) fail(`${product.code}: SoftwareApplication name is incorrect.`);
      if (software.operatingSystem !== 'Windows') fail(`${product.code}: SoftwareApplication operating system is missing.`);
      if (software.installUrl !== product.storeUrl || software.downloadUrl !== product.storeUrl) fail(`${product.code}: SoftwareApplication Store identity is incomplete.`);
      if (software.offers?.price !== product.price.current || software.offers?.priceCurrency !== product.price.currency) fail(`${product.code}: SoftwareApplication Offer price is incorrect.`);
      if (product.status === 'coming-soon' && software.offers?.availability !== 'https://schema.org/OutOfStock') fail(`${product.code}: coming-soon product is advertised as available.`);
      if (software.offers?.seller?.['@id'] !== 'https://3thousand30.com/#organization') fail(`${product.code}: SoftwareApplication Offer seller is missing.`);
      if (!Array.isArray(software.screenshot) || software.screenshot.length !== product.screenshotItems.length) fail(`${product.code}: SoftwareApplication screenshots do not match the product page.`);
      if (software.aggregateRating && (Number(software.aggregateRating.ratingValue) <= 0 || Number(software.aggregateRating.ratingCount || software.aggregateRating.reviewCount) <= 0)) fail(`${product.code}: invalid or fabricated aggregate rating.`);
    }
    if (webPage?.mainEntity?.['@id'] !== softwareId) fail(`${product.code}: WebPage does not identify the software as its main entity.`);
    if (!organization) fail(`${product.code}: publisher Organization entity is missing.`);
  }
}
if (officialStoreTitles.size !== products.length) {
  fail(`Canonical Store title map has ${officialStoreTitles.size} entries for ${products.length} products.`);
}
if (softwareSchemaCount !== products.length) {
  fail(`SoftwareApplication schema found on ${softwareSchemaCount} of ${products.length} product pages.`);
}

const htmlFiles = walk(root).filter((file) => file.endsWith('.html'));
const expectedHtmlCount = site.staticPages.length + products.length + useCases.length + 2; // 404 and the legacy /works/ redirect
if (htmlFiles.length !== expectedHtmlCount) {
  fail(`Expected ${expectedHtmlCount} generated HTML files, found ${htmlFiles.length}.`);
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file).replace(/\\/g, '/');
  const expectedCanonical = `https://3thousand30.com${routeForFile(file)}`;

  if (!/<html\s+lang="en"/.test(html)) fail(`${relative}: missing html lang.`);
  if (!/<meta\s+name="viewport"/.test(html)) fail(`${relative}: missing viewport.`);
  if (!/<meta\s+name="description"\s+content="[^"]+"/.test(html)) fail(`${relative}: missing description.`);
  if (!new RegExp(`<link rel="canonical" href="${expectedCanonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html)) {
    fail(`${relative}: canonical does not match ${expectedCanonical}.`);
  }
  const h1Count = (html.match(/<h1\b/g) || []).length;
  if (h1Count !== 1) fail(`${relative}: expected one h1, found ${h1Count}.`);
  if (!html.includes('<script src="/site.js"></script>')) fail(`${relative}: site.js missing.`);
  if (!html.includes('<script src="/cookie-banner.js"></script>')) fail(`${relative}: analytics consent script missing.`);
  if (/googletagmanager\.com\/(?:gtag\/js|gtm\.js|ns\.html)/i.test(html)) fail(`${relative}: Google tag embedded before consent.`);
  if (/fonts\.(?:googleapis|gstatic)\.com/i.test(html)) fail(`${relative}: fonts must load from this site, not Google.`);
  if (/bat\.bing\.(?:com|net)\/bat\.js/i.test(html)) fail(`${relative}: Microsoft UET embedded before consent.`);
  if (/max-h-\[72vh\]|overflow-y-auto[^"\n]*scrollbar-hide|auto-expand/i.test(html)) fail(`${relative}: legacy nested-scroll or auto-expand architecture found.`);

  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (match) => match[1]);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicateIds.length) fail(`${relative}: duplicate IDs ${Array.from(new Set(duplicateIds)).join(', ')}.`);

  for (const match of html.matchAll(/<img\b([^>]+)>/g)) {
    if (!/\salt="[^"]*"/.test(match[1])) fail(`${relative}: image without alt attribute.`);
  }

  for (const match of html.matchAll(/<(?:a|link|script|img)\b[^>]*\s(?:href|src)="([^"]+)"/g)) {
    const url = match[1];
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|#)/i.test(url)) continue;
    if (!localTargetExists(url, file)) fail(`${relative}: missing local target ${url}.`);
  }

  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      fail(`${relative}: invalid JSON-LD (${error.message}).`);
    }
  }
}

const sitemapPath = path.join(root, 'sitemap.xml');
const sitemap = fs.readFileSync(sitemapPath, 'utf8');
const sitemapUrls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
const expectedSitemapUrls = [
  ...site.staticPages.map((item) => `https://3thousand30.com${item.url}`),
  ...products.map((product) => `https://3thousand30.com${product.url}`),
  ...useCases.map((useCase) => `https://3thousand30.com${useCase.url}`)
];

for (const url of expectedSitemapUrls) {
  if (!sitemapUrls.includes(url)) fail(`sitemap.xml: missing ${url}.`);
}
for (const product of products) {
  const expectedEntry = `<loc>https://3thousand30.com${product.url}</loc>`;
  const entryStart = sitemap.indexOf(expectedEntry);
  const entryEnd = sitemap.indexOf('</url>', entryStart);
  const entry = entryStart >= 0 && entryEnd >= 0 ? sitemap.slice(entryStart, entryEnd) : '';
  if (!entry.includes(`<lastmod>${product.lastmod}</lastmod>`)) fail(`sitemap.xml: ${product.code} lastmod does not match ${product.lastmod}.`);
}
if (sitemapUrls.length !== expectedSitemapUrls.length) {
  fail(`sitemap.xml: expected ${expectedSitemapUrls.length} URLs, found ${sitemapUrls.length}.`);
}
if (sitemapUrls.includes('https://3thousand30.com/404.html')) fail('sitemap.xml: 404 page must not be included.');

const btp = fs.readFileSync(path.join(root, 'batch-text-to-pdf.html'), 'utf8');
for (const required of ['9NS1L0DK0FQL', '$4.99', 'USD price shown']) {
  if (!btp.includes(required)) fail(`BTP page: missing required text ${required}.`);
}
if (/coming soon|certification|preparing for release/i.test(btp)) {
  fail('BTP page: contains forbidden pre-release wording.');
}
if (/launch discount through|6 August 2027/i.test(btp)) fail('BTP page: contains an obsolete promotion end date.');

const productCards = fs.readFileSync(path.join(root, '_src', '_includes', 'components', 'cards.njk'), 'utf8');
if (productCards.includes('item.priceLabel')) fail('Product cards: legacy priceLabel presentation remains.');
if (/card-status[^\n]*released|>released</i.test(productCards)) fail('Product cards: redundant released status remains.');
if (!productCards.includes('item.price.current') || !productCards.includes('item.price.discountPercent')) fail('Product cards: current Store pricing is missing.');
if (productCards.includes('field tested') || !productCards.includes('{{ item.steps.length }} steps')) fail('Use-case cards: objective workflow depth must replace unsupported status claims.');
if (!productCards.includes('<span class="card-license"><i>//</i> buy once</span>')) {
  fail('Product cards: shared buy-once label is missing.');
}

const analytics = fs.readFileSync(path.join(root, 'cookie-banner.js'), 'utf8');
for (const required of [
  "MEASUREMENT_ID = 'G-8N64KW0ELL'",
  "GOOGLE_ADS_ID = 'AW-18647123848'",
  "readConsent() !== 'granted'",
  "script.src = 'https://www.googletagmanager.com/gtag/js?id='",
  "window.gtag('config', GOOGLE_ADS_ID",
  "window.gtag('config', MEASUREMENT_ID",
  "window.gtag('consent', 'update'",
  "AD_CONSENT_KEY = 'advertising_consent'",
  "AD_CONSENT_VERSION_KEY = 'advertising_consent_version'",
  "AD_CONSENT_VERSION = 'google-microsoft-clarity-2026-12-25'",
  "readAdvertisingConsent() === 'granted'",
  'ti: "343294288",enableAutoSpaTracking: true',
  "window.uetq.push('consent', 'default', { ad_storage: 'denied' })",
  "window.uetq.push('consent', 'update', { ad_storage: 'denied' })",
  "action = 'microsoft_store_click'",
  "action = 'amazon_click'",
  'deleteMeasurementCookies(!google, !microsoft)',
  "if (url.hostname === 'apps.microsoft.com') return;"
]) {
  if (!analytics.includes(required)) fail(`cookie-banner.js: missing analytics safeguard ${required}.`);
}

if (failures.length) {
  console.error(`Site checks failed (${failures.length}):`);
  failures.forEach((message) => console.error(`- ${message}`));
  process.exit(1);
}

console.log(`Site checks passed: ${htmlFiles.length} HTML pages, ${products.length} products with SoftwareApplication + Offer schema, ${useCases.length} use cases, ${sitemapUrls.length} sitemap URLs.`);
