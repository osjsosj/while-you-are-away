/* QA (needs npm run dev): "What these letters changed" inside the offer to write back before they meet (the demo box),
 * and gone from the demo hand-over page
 * (the sender), with the local sample in place of the AI. Opens a group, hides a moment.
 *   node scripts/qa/letters-changed.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { DRAFT } from '../shots/story.mjs'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
const read = (p) => p.evaluate(() => { const s = document.querySelector('.wb-before .lc') || document.querySelector('.lc'); s?.scrollIntoView({ block: 'start' }); return s ? { facts: [...s.querySelectorAll('.lc-facts div')].map((d) => d.innerText.replace(/\s+/g, ' ')), groups: [...s.querySelectorAll('.lc-head')].map((h) => h.innerText.replace(/\s+/g, ' ')), quotes: s.querySelectorAll('.lc-quote').length, wait: s.querySelector('.lc-wait')?.innerText || '' } : null })
for (const w of [375, 320]) {
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)))
  await p.setBypassServiceWorker(true)
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument((d) => { localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify(d)); for (const k of ['wya_seen_demo', 'wya_film_demo', 'wya_hint_demo']) localStorage.setItem(k, 'true') }, DRAFT)
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 204, body: '' }) : q.continue()))
  // the recipient
  await p.goto('http://localhost:5173/b/demo', { waitUntil: 'networkidle0' }); await wait(900)
  await p.evaluate(() => [...document.querySelectorAll('.la-tab, button')].find((x) => /Until/.test(x.innerText))?.click()); await wait(700)
  const box = await read(p); await wait(300)
  await p.screenshot({ path: `${OUT}/recipient-${w}.jpg`, type: 'jpeg', quality: 76 })
  const before = await p.evaluate(() => document.querySelectorAll('.lc-moment').length)
  await p.evaluate(() => document.querySelector('.lc-hide')?.click()); await wait(300)
  const after = await p.evaluate(() => document.querySelectorAll('.lc-moment').length + document.querySelectorAll('.lc-group:not(.is-open)').length)
  // the sender
  await p.goto('http://localhost:5173/export?demo=live', { waitUntil: 'networkidle0' }); await wait(1200)
  const sender = await read(p); await wait(300)
  await p.screenshot({ path: `${OUT}/sender-${w}.jpg`, type: 'jpeg', quality: 76 })
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(w, '| recipient:', JSON.stringify(box), '| moments open before/after hide:', before, after, '| sender:', JSON.stringify(sender), '| overflow', over, errs.join(' | '))
  await p.close()
}
await b.close()
