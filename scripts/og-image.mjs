/*
 * The link preview image (1200x630) shown when the site, a guide or a letter box link is shared.
 * Drawn from the paper kit (needs npm run dev for /paper files):  node scripts/og-image.mjs
 * Output: public/og.jpg. It says nothing about any one person, so it's safe on private box links too.
 */
import puppeteer from 'puppeteer-core'

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&family=Schibsted+Grotesk:wght@500;600&display=swap">
<style>
  html, body { margin: 0; }
  .og { position: relative; width: 1200px; height: 630px; overflow: hidden; background: radial-gradient(circle at 18% 22%, #16224A 0, #0A1230 55%, #060B1A 100%); font-family: 'Schibsted Grotesk', sans-serif; color: #EEF0F5; }
  .copy { position: absolute; left: 76px; top: 120px; width: 520px; }
  .mark { display: flex; align-items: center; gap: 14px; font-size: 26px; font-weight: 600; }
  .mark i { width: 20px; height: 20px; border-radius: 50%; background: #F0B341; box-shadow: 0 0 0 5px rgba(240, 179, 65, .22); }
  h1 { margin: 46px 0 22px; font-family: 'Literata', serif; font-weight: 500; font-size: 72px; line-height: 1.04; letter-spacing: -.01em; }
  .copy p { margin: 0; font-size: 26px; line-height: 1.45; color: #B4BCCB; }
  .sheet { position: absolute; right: 70px; top: 70px; width: 430px; height: 520px; background: #F6F3EA; transform: rotate(4deg); box-shadow: 0 40px 70px -30px rgba(0,0,0,.8); padding: 168px 46px 0; box-sizing: border-box; color: #2A2420; }
  .sheet::before { content: ''; position: absolute; inset: 0; background: url(/paper/paper-night.webp) center top / 100% auto repeat-y; mix-blend-mode: multiply; opacity: .75; }
  .tape { position: absolute; top: -26px; left: 50%; width: 190px; transform: translateX(-50%) rotate(-3deg); }
  .stamp { position: absolute; top: 34px; right: 34px; width: 110px; transform: rotate(5deg); filter: drop-shadow(0 3px 4px rgba(0,0,0,.2)); }
  .seal { position: absolute; bottom: 34px; right: 40px; width: 96px; transform: rotate(-8deg); filter: drop-shadow(0 4px 5px rgba(0,0,0,.3)); }
  .opens { position: relative; margin: 0 0 16px; font-size: 18px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: #8A6A2E; }
  .line { position: relative; margin: 0 0 26px; font-family: 'Literata', serif; font-size: 40px; line-height: 1.15; color: #1B2536; }
  .rule { position: relative; height: 1px; margin: 0 0 34px; background: rgba(60, 50, 40, .22); }
  .rule:nth-of-type(odd) { width: 86%; }
</style></head><body>
<div class="og">
  <div class="copy">
    <div class="mark"><i></i>While You’re Away</div>
    <h1>Goodbyes can be prepared.</h1>
    <p>Write the letters before you part. They open one at a time, on their day.</p>
  </div>
  <div class="sheet">
    <img class="tape" src="/paper/tape-masking.webp" alt="">
    <img class="stamp" src="/paper/stamp-plane.webp" alt="">
    <p class="opens">Opens the night you part</p>
    <p class="line">Read this tonight</p>
    <div class="rule"></div><div class="rule"></div><div class="rule"></div><div class="rule"></div>
    <img class="seal" src="/paper/seal-oxblood.webp" alt="">
  </div>
</div></body></html>`

const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const page = await b.newPage()
await page.setViewport({ width: 1200, height: 630 })
await page.goto('http://localhost:5173/guides/index.html')
await page.setContent(html, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88 })
await b.close()
console.log('public/og.jpg')
