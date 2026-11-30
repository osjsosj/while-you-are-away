/* QA (needs npm run dev): a letter opened for the first time ends with "Letter opened" (docs/recipient-rules.md);
 * "Write back" goes straight to the reply box; a letter already read ends quietly.   node scripts/qa/letter-done.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)))
  await p.setBypassServiceWorker(true)
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { localStorage.clear(); for (const k of ['wya_seen_demo', 'wya_film_demo', 'wya_hint_demo']) localStorage.setItem(k, 'true') })
  await p.goto('http://localhost:5173/b/demo', { waitUntil: 'networkidle0' }); await wait(800)
  const openIt = () => p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /you miss me/i.test(x.innerText))?.click())
  await openIt(); await wait(900)
  await p.evaluate(() => document.querySelector('.wb-close')?.click()); await wait(700)
  const done = await p.$('.wb-done')
  const text = done ? await p.$eval('.wb-done', (e) => e.innerText.replace(/\s+/g, ' ')) : 'NO ENDING'
  if (done) await p.screenshot({ path: `${OUT}/done-${w}.jpg`, type: "jpeg", quality: 78 })
  // Write back: the letter opens again with the reply box focused
  await p.evaluate(() => [...document.querySelectorAll('.wb-done button')].find((x) => /Write back/.test(x.innerText))?.click()); await wait(1000)
  const focused = await p.evaluate(() => document.activeElement?.id)
  // closing a letter already read ends quietly
  await p.evaluate(() => document.querySelector('.wb-close')?.click()); await wait(500)
  await openIt(); await wait(800)
  await p.evaluate(() => document.querySelector('.wb-close')?.click()); await wait(600)
  const again = !!(await p.$('.wb-done'))
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(w, '|', text.slice(0, 200), '| reply focused:', focused === 'wb-reply-input', '| ending again on re-read:', again, '| overflow', over, errs.join(' | '))
  await p.close()
}
await b.close()
