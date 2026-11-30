/* QA (needs npm run dev): the decorator's own-piece moving, Korean lettering and photo fallback; then the ticket stub
 * on the preview: a countdown mid-way, and on the return day the last letter opening by tearing the stub.
 *   node scripts/qa/lift-stub.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { DRAFT } from '../shots/story.mjs'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const PHOTO = 'public/paper/atlas/card-birthday.webp'
// a written last letter, so the return day has something to tear open
const SEED = { ...DRAFT, capsuleData: { ...DRAFT.capsuleData, l0: { letter: 'You are home. I kept the porch light on the whole time.' } } }
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: false })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument((d) => { if (sessionStorage.getItem('qa-seeded')) return; sessionStorage.setItem('qa-seeded', '1'); localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify(d)) }, SEED)
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 503, body: '{}' }) : q.continue()))
  await p.goto('http://localhost:5173/editor', { waitUntil: 'networkidle0' }); await wait(800)
  // the first letter whose paper has pieces of its own (a stamp, tape, a pressed flower)
  const rows = await p.evaluate(() => document.querySelectorAll('.we-row').length)
  for (let i = 0; i < rows; i++) {
    await p.evaluate((n) => document.querySelectorAll('.we-row')[n]?.click(), i); await wait(500)
    await p.evaluate(() => document.querySelector('.we-decorate')?.click()); await wait(700)
    const has = await p.evaluate(() => !!document.querySelector('.ld') && [...document.querySelectorAll('.ld-paper .lp img')].some((x) => /\/paper\/(stamp|tape|flower|seal|object)-/.test(x.getAttribute('src'))))
    if (has || i === rows - 1) break
    await p.evaluate(() => document.querySelector('.ld-link')?.click()); await wait(300)
    await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^Done$/.test(x.innerText.trim()) && !x.closest('.ld'))?.click()); await wait(400)
  }
  const note = await p.evaluate(() => document.querySelector('.ld-note')?.innerText || '')
  const own = await p.evaluate(() => [...document.querySelectorAll('.ld-paper .lp img')].filter((x) => /\/paper\/(stamp|tape|flower|seal|object)-/.test(x.getAttribute('src')) && !x.classList.contains('dl-piece')).map((x) => x.getAttribute('src')))
  let lifted = 'none on this letter'
  if (own.length) {
    const el = await p.evaluateHandle((src) => [...document.querySelectorAll('.ld-paper .lp img')].find((x) => x.getAttribute('src') === src && !x.classList.contains('dl-piece')), own[0])
    await el.evaluate((x) => x.scrollIntoView({ block: 'center' })); await wait(200)
    const bb = await el.boundingBox()
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 - 60, bb.y + bb.height / 2 + 40, { steps: 8 }); await p.mouse.up(); await wait(300)
    lifted = await p.evaluate((src) => ({ items: [...document.querySelectorAll('.ld-item img')].filter((x) => x.getAttribute('src') === src).length, hiddenOriginal: [...document.querySelectorAll('.ld-paper .lp img')].filter((x) => x.getAttribute('src') === src && !x.classList.contains('dl-piece')).every((x) => getComputedStyle(x).visibility === 'hidden'), handle: document.querySelector('.ld-handle')?.getBoundingClientRect().width }), own[0])
  }
  // Korean words
  await p.evaluate(() => [...document.querySelectorAll('.ld-tools button')].find((x) => /Words/.test(x.innerText)).click()); await wait(300)
  await p.type('#ld-text', '곰아, 문 닫혀!')
  await p.evaluate(() => document.querySelector('.ld-add').click()); await wait(1800)
  const ko = await p.evaluate(async () => { await document.fonts.ready; return { pen: document.fonts.check('24px "Nanum Pen Script"', '곰'), link: !!document.getElementById('deco-ko-fonts') } })
  // a photo, with saving down (no Supabase here): kept as a small copy
  const input = await p.$('.ld-tools input[type=file]')
  await input.uploadFile(PHOTO); await wait(1500)
  const photo = await p.evaluate(() => ({ note: document.querySelector('.ld-note')?.innerText || '', placed: !!document.querySelector('.ld-item .dl-photo img') }))
  await p.screenshot({ path: `${OUT}/decorate-${w}.jpg`, type: 'jpeg', quality: 76 })
  await p.evaluate(() => document.querySelector('.ld-done').click()); await wait(400)
  const saved = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('lbs_draft')); const c = Object.values(d.capsuleData || {}).find((x) => x.deco?.length) || {}; return { deco: (c.deco || []).map((x) => x.kind + (x.src?.startsWith('data:') ? ':data' : '')).join(','), lift: c.lift || [] } })
  console.log(w, '| hint:', JSON.stringify(note), '| own pieces:', own.length, '| lifted:', JSON.stringify(lifted), '| korean:', JSON.stringify(ko), '| photo:', JSON.stringify(photo), '| saved:', JSON.stringify(saved))

  // the preview: the ticket's stub
  await p.goto('http://localhost:5173/preview', { waitUntil: 'networkidle0' }); await wait(900)
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Open your letter box/.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(1200)
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /skip|close/i.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(800)
  const setDay = async (frac) => { await p.evaluate((f) => { const r = document.querySelector('.wp-day input[type=range]'); const v = Math.round(Number(r.min || 0) + f * (Number(r.max) - Number(r.min || 0))); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, String(v)); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })) }, frac); await wait(700) }
  const openLabel = async (re) => p.evaluate((src) => { const rx = new RegExp(src, 'i'); const el = [...document.querySelectorAll('button')].find((x) => rx.test(x.getAttribute('aria-label') || x.innerText)); el?.click(); return el ? (el.getAttribute('aria-label') || el.innerText).slice(0, 60) : null }, re)
  const close = async () => { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^(close|back)/i.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(500) }
  await setDay(0.5)
  const t1 = await openLabel('read this tonight')
  await wait(800)
  const mid = await p.evaluate(() => ({ stub: document.querySelector('.lpf-ticket-stub')?.getAttribute('aria-label') || document.querySelector('.lpf-ticket-stub')?.innerText, w: document.querySelector('.lpf-ticket-stub')?.scrollWidth, cw: document.querySelector('.lpf-ticket-stub')?.clientWidth }))
  await (await p.$('.lpf-ticket'))?.evaluate((x) => x.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: `${OUT}/stub-mid-${w}.jpg`, type: 'jpeg', quality: 76 })
  await close()
  await setDay(1)
  const t2 = await openLabel('meet again')
  await wait(800)
  const day = await p.evaluate(() => ({ title: document.querySelector('#wb-sheet-title')?.innerText, tear: !!document.querySelector('.lpf-stub-tear'), note: document.querySelector('.lpf-tear-note')?.innerText }))
  await (await p.$('.lpf-ticket'))?.evaluate((x) => x.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: `${OUT}/stub-day-${w}.jpg`, type: 'jpeg', quality: 76 })
  await p.evaluate(() => document.querySelector('.lpf-stub-tear')?.click()); await wait(900)
  const after = await p.evaluate(() => ({ title: document.querySelector('#wb-sheet-title')?.innerText, form: [...(document.querySelector('.lp')?.classList || [])].find((c) => c.startsWith('lp--form-')) }))
  console.log(w, '| mid-way opened:', t1, JSON.stringify(mid), '| return day tapped:', t2, JSON.stringify(day), '| after tearing:', JSON.stringify(after), errs.join(' | '))
  await p.close()
}
await b.close()
