/* QA (needs npm run dev): the four edges of today's screens at 375 and 320. For each, every visible control's distance
 * to the left, right, top and bottom of the screen, anything sticking out sideways, and a screenshot.
 *   node scripts/qa/edges.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { DRAFT } from '../shots/story.mjs'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const SEED = { ...DRAFT, capsuleData: { ...DRAFT.capsuleData, l0: { letter: 'You are home. I kept the porch light on the whole time.' } } }
const edges = (sel) => (s) => {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight
  const out = []
  for (const el of document.querySelectorAll(s)) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    out.push(`${(el.className || el.tagName).toString().split(' ')[0]} L${Math.round(r.left)} R${Math.round(vw - r.right)} T${Math.round(r.top)} B${Math.round(vh - r.bottom)}`)
  }
  return { wide: document.documentElement.scrollWidth > vw, list: out }
}
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: false })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument((d) => { if (sessionStorage.getItem('qa-seeded')) return; sessionStorage.setItem('qa-seeded', '1'); localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify(d)) }, SEED)
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 503, body: '{}' }) : q.continue()))
  const shot = async (name, sel) => { const e = await p.evaluate(edges(), sel); console.log(w, name, e.wide ? 'SIDE-SCROLL' : '', '\n   ', e.list.join('\n    ')); await p.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 74 }) }

  await p.goto('http://localhost:5173/editor', { waitUntil: 'networkidle0' }); await wait(800)
  await p.evaluate(() => document.querySelector('.we-row')?.click()); await wait(600)
  await p.evaluate(() => document.querySelector('.we-decorate')?.scrollIntoView({ block: 'center' })); await wait(300)
  await shot('editor-button', '.we-decorate, .we-decorate-main, .we-decorate-sub')
  await p.evaluate(() => document.querySelector('.we-decorate')?.click()); await wait(900)
  await shot('decorator', '.ld-top, .ld-link, .ld-done, .ld-note, .ld-tools, .ld-tools button')
  await p.evaluate(() => [...document.querySelectorAll('.ld-tools button')].find((x) => /Stamps/.test(x.innerText)).click()); await wait(400)
  await shot('tray-pieces', '.ld-tray, .ld-group-name, .ld-grid')
  await p.evaluate(() => document.querySelectorAll('.ld-piece')[3].click()); await wait(300)
  await shot('selected', '.ld-selbar, .ld-selbar button, .ld-item.is-sel, .ld-handle')
  await p.evaluate(() => [...document.querySelectorAll('.ld-tools button')].find((x) => /Words/.test(x.innerText)).click()); await wait(400)
  await shot('tray-words', '.ld-tray, .ld-input, .ld-row, .ld-add')
  await p.close()
}
await b.close()
