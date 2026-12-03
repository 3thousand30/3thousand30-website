const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 768 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      for (const [url, title] of [
        ['/batchgen-video.html', 'Batch Generate Video'],
        ['/use-cases/batch-create-short-videos-from-images-and-quotes.html', 'Create a Batch of Short Videos From Images and Quotes']
      ]) {
        const response = await page.goto(`http://127.0.0.1:4173${url}`, { waitUntil: 'domcontentloaded' });
        if (!response.ok()) throw new Error(`${url} returned ${response.status()}`);
        if ((await page.locator('h1').innerText()).trim() !== title) throw new Error(`${url} has the wrong heading`);
        if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) throw new Error(`${url} overflows at ${viewport.width}px`);
        const brokenImages = await page.locator('img').evaluateAll((images) => images.filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src));
        if (brokenImages.length) throw new Error(`${url} has broken images: ${brokenImages.join(', ')}`);
      }
      if (errors.length) throw new Error(`JavaScript errors: ${errors.join('; ')}`);
      await page.close();
      console.log(`BGV product and use case passed at ${viewport.width}px.`);
    }
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
