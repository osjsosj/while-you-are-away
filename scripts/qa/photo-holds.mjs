/* QA (needs npm run dev): letters with photos in the demo keepsake book, to see the tape or clip that holds each photo.
 *   node scripts/qa/photo-holds.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
const p = await b.newPage()
await p.setViewport({ width: 375, height: 900, deviceScaleFactor: 2, isMobile: true })
await p.goto('http://localhost:5173/keepsake?demo=book', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 600))
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.innerText === 'Open the book')?.click())
await new Promise((r) => setTimeout(r, 900))
const pages = await p.$$('.kb-page')
let n = 0
for (const pg of pages) {
  if (await pg.$(process.env.SEL || '.lp-photo')) { await pg.screenshot({ path: `${OUT}/photo-${n++}.jpg`, type: 'jpeg', quality: 72 }); if (n >= 3) break }
}
console.log('photo pages', n, await p.evaluate(() => [...document.querySelectorAll('.lp-tape')].map((i) => i.src.split('/paper/')[1]).join(' ')))
await b.close()
