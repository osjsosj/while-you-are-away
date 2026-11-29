/* QA (needs npm run dev): the homepage's seven kinds of letter, at 375 and desktop, with their paper pieces.
 *   node scripts/qa/kinds-shot.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320, 1280]) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: 900, deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.goto('http://localhost:5173/', { waitUntil: 'networkidle0' })
  const el = await p.$('.sc-kinds')
  await el.scrollIntoView()
  await new Promise((r) => setTimeout(r, 600))
  const imgs = await p.$$eval('.sc-kind-art', (a) => a.map((i) => `${i.getAttribute('src').split('/').pop()}:${i.naturalWidth ? 'ok' : 'missing'}`))
  console.log(w, imgs.join(' '))
  await el.screenshot({ path: `${OUT}/kinds-${w}.jpg`, type: 'jpeg', quality: 72 })
  await p.close()
}
await b.close()
