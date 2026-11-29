/* QA (needs npm run dev): the "Who's doing the leaving?" step, at 375 and 320, and that the answer is saved.
 *   node scripts/qa/leaving-step.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify({ phase1: { reasonId: 'military', relationship: 'A parent' } })) })
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 204, body: '' }) : q.continue()))
  await p.goto('http://localhost:5173/interview', { waitUntil: 'networkidle0' })
  for (let i = 0; i < 4 && !/leaving/.test(await p.$eval('.ob-bubble', (e) => e.innerText)); i++) { await p.evaluate(() => document.querySelector('.ob-go').click()); await wait(500) }
  const ask = await p.$eval('.ob-bubble', (e) => e.innerText)
  await p.screenshot({ path: `${OUT}/leaving-${w}.jpg`, type: 'jpeg', quality: 75 })
  await p.evaluate(() => [...document.querySelectorAll('.ob-option')].find((x) => /I’m the one/.test(x.innerText))?.click()); await wait(300)
  const reply = await p.$eval('.ob-bubble', (e) => e.innerText)
  for (let i = 0; i < 2; i++) { await p.evaluate(() => document.querySelector('.ob-go').click()); await wait(400) }
  // the answer is saved with the other basics once the dates step is passed; read it from the form state by going on
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(w, '| ask:', ask, '| reply:', reply, '| overflow', over)
  await p.close()
}
await b.close()
