/* QA (needs npm run dev): the first screen of the homepage and the About gallery, at 1280, 375 and 320.
 *   node scripts/qa/hero-shots.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const [w, h] of [[1280, 800], [375, 812], [320, 640]]) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 800 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.goto('http://localhost:5173/', { waitUntil: 'networkidle0' })
  await new Promise((r) => setTimeout(r, 700))
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  await p.screenshot({ path: `${OUT}/hero-${w}.jpg`, type: 'jpeg', quality: 72 })
  await p.goto('http://localhost:5173/about', { waitUntil: 'networkidle0' })
  await p.evaluate(async () => { document.querySelectorAll('[data-rise]').forEach((e) => { e.dataset.rise = 'in' }); for (const i of document.querySelectorAll('img')) { i.loading = 'eager'; await i.decode().catch(() => {}) } })
  const g = await p.$('.ab-then')
  if (g) await g.screenshot({ path: `${OUT}/about-${w}.jpg`, type: 'jpeg', quality: 70 })
  console.log(w, 'overflow', over)
  await p.close()
}
await b.close()
