/* QA (needs npm run dev): the fox beside the replies on the hand-over page (/export?demo=live, two sample replies).
 *   node scripts/qa/fox-news.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { DRAFT } from '../shots/story.mjs'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)))
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument((d) => { localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify(d)) }, DRAFT)
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 204, body: '' }) : q.continue()))
  await p.goto('http://localhost:5173/export?demo=live', { waitUntil: 'networkidle0' }); await wait(900)
  const fox = await p.evaluate(() => { const s = document.querySelector('.fx'); s?.scrollIntoView({ block: 'start' }); return s ? { line: s.querySelector('.fx-line')?.innerText, news: s.querySelector('.fx-news')?.innerText, kept: [...s.querySelectorAll('.fx-kept li')].map((li) => [li.querySelector('img')?.getAttribute('src'), li.innerText]), egg: !!s.querySelector('.fx-egg') } : null })
  await wait(300)
  await p.screenshot({ path: `${OUT}/fox-${w}.jpg`, type: 'jpeg', quality: 76 })
  const broken = await p.evaluate(() => [...document.querySelectorAll('.fx-kept img')].filter((i) => !i.complete || !i.naturalWidth).length)
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(w, '|', JSON.stringify(fox), '| broken images', broken, '| overflow', over, errs.join(' | '))
  await p.close()
}
await b.close()
