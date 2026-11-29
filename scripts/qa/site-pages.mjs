/* QA (needs npm run dev): full-page captures of the public site and the first steps, to judge the images on each.
 *   node scripts/qa/site-pages.mjs <out dir> [width] */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
const W = Number(process.argv[3] || 1280)
fs.mkdirSync(OUT, { recursive: true })
const PAGES = ['/', '/services', '/about', '/interview', '/start', '/b/demo']
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const r of PAGES) {
  const p = await b.newPage()
  await p.setViewport({ width: W, height: 900, deviceScaleFactor: 1, isMobile: W < 800 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { localStorage.clear(); for (const k of ['wya_seen_demo', 'wya_film_demo', 'wya_hint_demo']) localStorage.setItem(k, 'true') })
  await p.goto(`http://localhost:5173${r}`, { waitUntil: 'networkidle0' })
  await p.evaluate(async () => { document.querySelectorAll('[data-rise]').forEach((e) => { e.dataset.rise = 'in' }); for (const img of document.querySelectorAll('img')) { img.loading = 'eager'; await img.decode().catch(() => {}) } })
  await new Promise((res) => setTimeout(res, 900))
  const name = r === '/' ? 'home' : r.replace(/\W+/g, '-').replace(/^-/, '')
  await p.screenshot({ path: `${OUT}/${name}-${W}.jpg`, type: 'jpeg', quality: 60, fullPage: true })
  console.log('saved', name)
  await p.close()
}
await b.close()
