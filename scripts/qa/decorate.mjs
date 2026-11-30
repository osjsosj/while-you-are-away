/* QA (needs npm run dev): decorate a letter story-style in the editor, then see it where the recipient will.
 * Adds a stamp and the sender's own words, moves and turns them, saves, and compares positions on the preview.
 *   node scripts/qa/decorate.mjs <out dir> */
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
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: false })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument((d) => { if (sessionStorage.getItem('qa-seeded')) return; sessionStorage.setItem('qa-seeded', '1'); localStorage.clear(); localStorage.setItem('lbs_draft', JSON.stringify(d)) }, DRAFT)
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') ? q.respond({ status: 503, body: '{}' }) : q.continue()))
  await p.goto('http://localhost:5173/editor', { waitUntil: 'networkidle0' }); await wait(800)
  await p.evaluate(() => document.querySelector('.we-row')?.click()); await wait(600)
  const slot = await p.evaluate(() => document.querySelector('#we-sheet-title')?.value || document.querySelector('#we-sheet-title')?.innerText)
  await p.evaluate(() => document.querySelector('.we-decorate')?.click()); await wait(800)
  // a stamp
  await p.evaluate(() => [...document.querySelectorAll('.ld-tools button')].find((x) => /Stamps/.test(x.innerText)).click()); await wait(300)
  await p.evaluate(() => document.querySelectorAll('.ld-piece')[8].click()); await wait(300)
  // move it to the upper right, then make it bigger and turn it
  const it = await p.$('.ld-item.is-sel')
  let bb = await it.boundingBox()
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 + 90, bb.y + bb.height / 2 - 120, { steps: 8 }); await p.mouse.up(); await wait(200)
  const h = await p.$('.ld-handle'); const hb = await h.boundingBox()
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down(); await p.mouse.move(hb.x + 30, hb.y - 10, { steps: 6 }); await p.mouse.up(); await wait(200)
  // their own words, on a label
  await p.evaluate(() => [...document.querySelectorAll('.ld-tools button')].find((x) => /Words/.test(x.innerText)).click()); await wait(300)
  await p.type('#ld-text', 'bear, the doors!')
  await p.evaluate(() => [...document.querySelectorAll('.ld-chip')].find((x) => /label/i.test(x.innerText)).click())
  await p.evaluate(() => document.querySelector('.ld-add').click()); await wait(300)
  await p.screenshot({ path: `${OUT}/decorate-${w}.jpg`, type: 'jpeg', quality: 76 })
  console.log('  editor title at', await p.evaluate(() => { const l = document.querySelector('.ld-sheet .lp'); const t = l?.querySelector('.lp-title'); return t ? ((t.getBoundingClientRect().top - l.getBoundingClientRect().top) / l.getBoundingClientRect().width).toFixed(3) : '-' }), 'letter widths')
  const edited = await p.evaluate(() => [...document.querySelectorAll('.ld-item')].map((e) => { const r = e.getBoundingClientRect(); const l = document.querySelector('.ld-sheet .lp').getBoundingClientRect(); return [(r.left + r.width / 2 - l.left) / l.width, (r.top + r.height / 2 - l.top) / l.width] }))
  const frameGap = await p.evaluate(() => { const a = document.querySelector('.ld-layer').getBoundingClientRect(); const b = document.querySelector('.ld-sheet .lp').getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width - b.width].map((v) => Math.round(v)).join(',') })
  console.log('  layer vs letter (dx,dy,dw px):', frameGap)
  await p.evaluate(() => document.querySelector('.ld-done').click()); await wait(400)
  const saved = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('lbs_draft')); return Object.values(d.capsuleData || {}).map((c) => c.deco).find((x) => x?.length) || [] })
  // where the recipient will see it: the preview page renders the real recipient view
  await p.goto('http://localhost:5173/preview', { waitUntil: 'networkidle0' }); await wait(900)
  // past the seal (and the opening film, if any) to the letters
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Open your letter box/.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(1200)
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /skip|close/i.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(800)
  const opened = await p.evaluate((t) => { const el = [...document.querySelectorAll('button, a')].find((x) => x.innerText.includes(t) || (x.getAttribute('aria-label') || '').startsWith(t)); el?.click(); return !!el }, slot)
  await wait(900)
  const shown = await p.evaluate(() => [...document.querySelectorAll('.dl-item')].map((e) => { const r = e.getBoundingClientRect(); const l = e.closest('.lp').getBoundingClientRect(); return [(r.left + r.width / 2 - l.left) / l.width, (r.top + r.height / 2 - l.top) / l.width] }))
  if (shown.length) await (await p.$('.dl-layer')).evaluate((el) => el.closest('.lp').scrollIntoView())
  await p.screenshot({ path: `${OUT}/recipient-${w}.jpg`, type: 'jpeg', quality: 76 })
  const titleGap = await p.evaluate(() => { const l = document.querySelector('.lp'); const t = l?.querySelector('.lp-title'); return t ? ((t.getBoundingClientRect().top - l.getBoundingClientRect().top) / l.getBoundingClientRect().width).toFixed(3) : '-' })
  console.log('  recipient title at', titleGap, 'letter widths')
  const drift = edited.map((e, i) => shown[i] ? Math.max(Math.abs(e[0] - shown[i][0]), Math.abs(e[1] - shown[i][1])).toFixed(3) : 'missing')
  console.log(w, '| letter:', slot, '| saved:', saved.map((d) => `${d.kind}${d.text ? `:${d.text}` : ''}@${d.x.toFixed(2)},${d.y.toFixed(2)}${d.at} s${d.s.toFixed(2)} r${d.r}`).join('  '), '| preview opened:', opened, '| shown:', shown.length, '| drift (letter widths):', drift.join(','), errs.join(' | '))
  await p.close()
}
await b.close()
