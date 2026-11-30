/* QA (needs npm run dev): writing back kindly in the demo box. The sign and starters show, a starter starts the reply,
 * a line that might sting gets a gentle second look (never changed, never blocked), and reading it again selects it.
 *   node scripts/qa/kind-reply.mjs <out dir> */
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
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /you miss me/i.test(x.innerText))?.click()); await wait(900)
  await p.evaluate(() => document.querySelector('.wb-kind')?.scrollIntoView({ block: 'start' })); await wait(300)
  const shown = await p.evaluate(() => ({ sign: document.querySelector('.wb-kind-sign')?.innerText, starters: document.querySelectorAll('.wb-starter').length, promises: document.querySelectorAll('.wb-promises li').length }))
  await p.screenshot({ path: `${OUT}/guide-${w}.jpg`, type: 'jpeg', quality: 76 })
  // a starter starts the reply; then a line that might sting
  await p.evaluate(() => document.querySelector('.wb-starter')?.click()); await wait(200)
  const started = await p.$eval('#wb-reply-input', (e) => e.value)
  await p.type('#wb-reply-input', 'the long way home. You always made us late, but it was still a good day.')
  await p.evaluate(() => [...document.querySelectorAll('.wb-replies .wb-btn')].find((x) => /Send reply/.test(x.innerText))?.click()); await wait(400)
  const check = await p.evaluate(() => ({ title: document.querySelector('.wb-check-title')?.innerText, mark: document.querySelector('.wb-check-quote mark')?.innerText, quote: document.querySelector('.wb-check-quote')?.innerText }))
  await p.evaluate(() => document.querySelector('.wb-check')?.scrollIntoView({ block: 'center' })); await wait(200)
  await p.screenshot({ path: `${OUT}/check-${w}.jpg`, type: 'jpeg', quality: 76 })
  const before = await p.$eval('#wb-reply-input', (e) => e.value)
  await p.evaluate(() => [...document.querySelectorAll('.wb-check button')].find((x) => /Read it again/.test(x.innerText))?.click()); await wait(300)
  const after = await p.evaluate(() => { const e = document.getElementById('wb-reply-input'); return { same: e.value, selected: e.value.slice(e.selectionStart, e.selectionEnd), focused: document.activeElement === e, card: !!document.querySelector('.wb-check') } })
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth || [...document.querySelectorAll('.wb-sheet *')].some((el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible' && el.clientWidth > 0 && el.tagName !== 'svg'))
  console.log(w, '| guide:', JSON.stringify(shown), '| started:', JSON.stringify(started), '| check:', JSON.stringify(check), '| words unchanged:', before === after.same, '| reread selects:', JSON.stringify(after.selected), 'focused', after.focused, 'card gone', !after.card, '| overflow', over, errs.join(' | '))
  await p.close()
}
await b.close()
