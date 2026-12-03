const products = require('../_src/_data/products.js');

const publisherCatalogUrl = new URL('https://apps.microsoft.com/api/Products/SearchByPublisherName');
publisherCatalogUrl.search = new URLSearchParams({
  publisherName: '3thousand30',
  gl: 'US',
  hl: 'en-US',
  exp: '0'
}).toString();

function storeIdFromUrl(storeUrl) {
  return new URL(storeUrl).pathname.split('/').filter(Boolean).pop().toUpperCase();
}

(async () => {
  const response = await fetch(publisherCatalogUrl, {
    headers: {
      Accept: 'application/json',
      Referer: 'https://apps.microsoft.com/',
      'User-Agent': '3thousand30-website-title-check/1.0'
    }
  });
  if (!response.ok) throw new Error(`Microsoft Store catalog returned HTTP ${response.status}.`);

  const catalog = await response.json();
  const storeProducts = catalog.productsList || [];
  const localById = new Map(products.map((product) => [storeIdFromUrl(product.storeUrl), product]));
  const storeById = new Map(storeProducts.map((product) => [product.productId.toUpperCase(), product]));
  const failures = [];
  let deferred = 0;

  for (const [storeId, product] of localById) {
    const storeProduct = storeById.get(storeId);
    if (!storeProduct) {
      if (product.status === 'release-candidate') {
        deferred += 1;
        console.log(`${product.code}: Store listing not yet in publisher catalog; title and price remain unverified.`);
        continue;
      }
      failures.push(`${product.code}: Store product ${storeId} is missing from the 3thousand30 publisher catalog.`);
      continue;
    }
    if (product.name !== storeProduct.title) {
      failures.push(`${product.code}: website uses "${product.name}"; Microsoft Store uses "${storeProduct.title}".`);
    }

    const storeCurrentPrice = Number(storeProduct.priceInfo?.price ?? storeProduct.price);
    const storeOriginalPrice = Number(storeProduct.priceInfo?.msrp);
    const storeDiscount = Number.parseInt(storeProduct.priceInfo?.badgeText?.replace(/[^0-9]/g, ''), 10);
    if (Number(product.price.current) !== storeCurrentPrice) {
      failures.push(`${product.code}: website current US price $${product.price.current}; Microsoft Store uses ${storeProduct.displayPrice}.`);
    }
    if (Number(product.price.original) !== storeOriginalPrice) {
      failures.push(`${product.code}: website original US price $${product.price.original}; Microsoft Store uses ${storeProduct.strikethroughPrice}.`);
    }
    if (product.price.discountPercent !== storeDiscount) {
      failures.push(`${product.code}: website discount -${product.price.discountPercent}%; Microsoft Store uses ${storeProduct.priceInfo?.badgeText}.`);
    }
  }

  for (const [storeId, storeProduct] of storeById) {
    if (!localById.has(storeId)) failures.push(`Microsoft Store product ${storeId} (${storeProduct.title}) is missing from the website.`);
  }

  if (failures.length) {
    console.error(`Microsoft Store title checks failed (${failures.length}):`);
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(`Microsoft Store checks passed: ${products.length - deferred} product titles and US prices match the publisher catalog; ${deferred} release-candidate listing(s) deferred.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
