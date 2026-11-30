import { randomBytes } from 'node:crypto'
import { db, isPaid, paidTier, hasKeepsake, upgradeBase } from './_lib/server.js'
import { recipientView, allItems, trustedToday } from '../src/utils/boxModel.js'
import { changedFacts, changedReady } from '../src/utils/lettersChanged.js'
import { readChanged } from './_lib/changed.js'

/**
 * /api/box
 *   POST {action:'publish'}  + Authorization: Bearer <supabase access token>  → { token }
 *   POST {action:'relink'}   + Authorization: Bearer …  → { token } (a new link; the old one stops working)
 *   POST {action:'keepsake'} + Authorization: Bearer …  → { tier, book? } (every letter and reply, for the keepsake book)
 *   GET  ?token=…&today=YYYY-MM-DD                                           → recipient view
 *   POST ?token=… {action:'reply', itemId, body} | {action:'open', itemId}    → { ok }
 *   POST ?token=… {action:'changed'} → { changed } · {action:'hideMoment', id} → { ok }  (What these letters changed)
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const token = typeof req.query?.token === 'string' ? req.query.token : ''
  try {
    if (!token) {
      if (req.method === 'POST' && req.body?.action === 'publish') return await publish(req, res)
      if (req.method === 'POST' && req.body?.action === 'relink') return await relink(req, res)
      if (req.method === 'POST' && req.body?.action === 'keepsake') return await keepsake(req, res)
      return res.status(400).json({ error: 'missing_token' })
    }
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return res.status(404).json({ error: 'not_found' })
    const box = await loadBox(token)
    if (!box) return res.status(404).json({ error: 'not_found' })
    if (req.method === 'GET') return await view(req, res, box)
    if (req.method === 'POST') return await act(req, res, box)
    return res.status(405).json({ error: 'method_not_allowed' })
  } catch (err) {
    console.error('box api error:', err?.message || err)
    return res.status(500).json({ error: 'server_error' })
  }
}

/** The signed-in sender, from the Supabase access token, or null. */
async function senderOf(req) {
  const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const { data, error } = await db().auth.getUser(jwt)
  return error ? null : data?.user || null
}

/**
 * A new link for the same box, when the old one went to the wrong person or was shared too widely.
 * Letters, replies and opened letters belong to the sender's box, not the link, so nothing is lost;
 * the old link answers "This letter box isn't here" from now on.
 */
async function relink(req, res) {
  const user = await senderOf(req)
  if (!user) return res.status(401).json({ error: 'sign_in_required' })
  const { data: existing } = await db().from('boxes').select('share_token, stripe_session_id').eq('user_id', user.id).maybeSingle()
  if (!existing) return res.status(404).json({ error: 'no_box' })
  if (!(await isPaid(existing.stripe_session_id))) return res.status(402).json({ error: 'payment_required' })
  const shareToken = randomBytes(16).toString('base64url')
  const { error } = await db().from('boxes').update({ share_token: shareToken, updated_at: new Date().toISOString() }).eq('user_id', user.id)
  if (error) throw error
  return res.status(200).json({ token: shareToken })
}

/**
 * The sender's keepsake book: every letter as it will read once all are open, with photos signed and every reply.
 * Only with the keepsake (bought with the box, or added later); otherwise just which tier they have.
 */
async function keepsake(req, res) {
  const user = await senderOf(req)
  if (!user) return res.status(401).json({ error: 'sign_in_required' })
  const [{ data: draftRow }, { data: row }] = await Promise.all([
    db().from('drafts').select('data').eq('user_id', user.id).maybeSingle(),
    db().from('boxes').select('stripe_session_id').eq('user_id', user.id).maybeSingle(),
  ])
  let draft = draftRow?.data || {}
  const main = row?.stripe_session_id || draft.paymentSessionId
  // just back from adding the keepsake: the page hands over that checkout in case its own save didn't reach us.
  // It counts only if it was paid and was added to this sender's own letter box; then it's kept on the draft
  // so the recipient's box knows too.
  const claimed = typeof req.body?.keepsakeSessionId === 'string' ? req.body.keepsakeSessionId.slice(0, 200) : ''
  if (claimed && claimed !== draft.keepsakeSessionId && main && (await upgradeBase(claimed)) === main) {
    draft = { ...draft, keepsakeSessionId: claimed }
    const { error } = await db().from('drafts').update({ data: draft, updated_at: new Date().toISOString() }).eq('user_id', user.id)
    if (error) console.warn('keepsake save', error.message)
  }
  if (!(await hasKeepsake(draft, main))) return res.status(200).json({ tier: (await paidTier(main)) ? 'box' : null })
  const book = await bookOf(draft, user.id, '9999-12-31')
  return res.status(200).json({ tier: 'keepsake', book })
}

/** Every letter open on `today`, photos signed, with the replies: the keepsake book's pages. */
async function bookOf(draft, userId, today) {
  const data = recipientView(draft, today)
  await signMedia([...data.items.map((it) => [it, 'photo']), ...data.items.flatMap((it) => (it.deco || []).filter((d) => d.kind === 'photo').map((d) => [d, 'src']))], userId)
  const { data: replies } = await db().from('box_replies').select('item_id, body, created_at').eq('box_user_id', userId).order('created_at', { ascending: true })
  return { box: data.box, items: data.items.filter((it) => it.open), replies: replies || [] }
}

async function publish(req, res) {
  const user = await senderOf(req)
  if (!user) return res.status(401).json({ error: 'sign_in_required' })

  const { data: draftRow } = await db().from('drafts').select('data').eq('user_id', user.id).maybeSingle()
  const draft = draftRow?.data
  if (!draft?.phase1) return res.status(400).json({ error: 'no_draft' })
  const sessionId = draft.paymentSessionId
  if (!(await isPaid(sessionId))) return res.status(402).json({ error: 'payment_required' })

  const { data: existing } = await db().from('boxes').select('share_token').eq('user_id', user.id).maybeSingle()
  const shareToken = existing?.share_token || randomBytes(16).toString('base64url')
  const row = { user_id: user.id, share_token: shareToken, stripe_session_id: sessionId, updated_at: new Date().toISOString() }
  const { error } = existing
    ? await db().from('boxes').update(row).eq('user_id', user.id)
    : await db().from('boxes').insert(row)
  if (error) throw error
  return res.status(200).json({ token: shareToken })
}

async function loadBox(token) {
  const { data: box } = await db().from('boxes').select('user_id, share_token, stripe_session_id').eq('share_token', token).maybeSingle()
  if (!box) return null
  const { data: draftRow } = await db().from('drafts').select('data').eq('user_id', box.user_id).maybeSingle()
  return { userId: box.user_id, sessionId: box.stripe_session_id, draft: draftRow?.data || {} }
}

async function view(req, res, box) {
  const today = trustedToday(req.query?.today)
  const data = recipientView(box.draft, today)

  // sign every media file the recipient may see (6 hours; the page refreshes them on each visit)
  const slots = [] // [object, field]
  for (const it of data.items) for (const f of ['photo', 'voice', 'video']) slots.push([it, f])
  for (const it of data.items) for (const d of it.deco || []) if (d.kind === 'photo') slots.push([d, 'src'])
  if (data.film) {
    for (const p of data.film.photos) slots.push([p, 'photo'])
    slots.push([data.film, 'voice'])
  }
  if (data.box.sealVoice) slots.push([data.box, 'sealVoice'])
  await signMedia(slots, box.userId)
  if (data.film) {
    data.film.photos = data.film.photos.filter((p) => p.photo)
    if (!data.film.photos.length) data.film = null
  }

  const [{ data: replies }, { data: opens }] = await Promise.all([
    db().from('box_replies').select('item_id, body, created_at').eq('box_user_id', box.userId).order('created_at', { ascending: true }),
    db().from('box_opens').select('item_id').eq('box_user_id', box.userId).order('opened_at', { ascending: true }),
  ])
  // from the day they meet again, a box with the keepsake lets the recipient keep every letter too
  const ret = data.box.returnDate
  const keepsakeOpen = !!ret && today >= ret && (await hasKeepsake(box.draft, box.sessionId))
  return res.status(200).json({ ...data, today, replies: replies || [], opened: (opens || []).map((o) => o.item_id), ...(keepsakeOpen ? { keepsake: true } : {}) })
}

async function act(req, res, box) {
  const { action, itemId, body } = req.body || {}
  if (action === 'changed') return await changed(req, res, box)
  if (action === 'hideMoment') return await hideMoment(req, res, box)
  if (typeof itemId !== 'string' || itemId.length > 80) return res.status(400).json({ error: 'invalid_item' })
  const today = trustedToday(req.body?.today)
  const item = allItems(box.draft).find((it) => it.id === itemId)
  if (!item || (item.opensOn && item.opensOn > today)) return res.status(403).json({ error: 'locked' })

  if (action === 'open') {
    const { error } = await db().from('box_opens').upsert({ box_user_id: box.userId, item_id: itemId }, { onConflict: 'box_user_id,item_id', ignoreDuplicates: true })
    if (error) throw error
    return res.status(200).json({ ok: true })
  }
  if (action === 'reply') {
    const text = typeof body === 'string' ? body.trim() : ''
    if (!text || text.length > 5000) return res.status(400).json({ error: 'invalid_body' })
    const { data, error } = await db().from('box_replies').insert({ box_user_id: box.userId, item_id: itemId, body: text }).select('item_id, body, created_at').single()
    if (error) throw error
    return res.status(200).json({ ok: true, reply: data })
  }
  return res.status(400).json({ error: 'invalid_action' })
}

/*
 * What these letters changed (docs/pet-rules.md): the moments found in the open letters and the replies, each with the
 * exact quotes it came from. Read once and kept; read again only when something new was written, at most once a day,
 * so a box costs a few cents now and then, not on every visit. Either of them can hide a moment, for both.
 */
const READ_GAP_MS = 20 * 3600 * 1000
const missingTable = (error) => error && (error.code === '42P01' || /box_changed/.test(error.message || ''))

async function changed(req, res, box) {
  const today = trustedToday(req.body?.today)
  const view = recipientView(box.draft, today)
  const { data: replies } = await db().from('box_replies').select('item_id, body, created_at').eq('box_user_id', box.userId).order('created_at', { ascending: true })
  const all = replies || []
  const facts = changedFacts(view.items, all, view.box.partDate, view.box.returnDate)
  const base = { facts, partDate: view.box.partDate, returnDate: view.box.returnDate }
  if (!changedReady(all, view.box.returnDate, today)) return res.status(200).json({ changed: { ...base, ready: false, moments: [] } })

  const { data: row, error } = await db().from('box_changed').select('moments, hidden, source_key, made_at').eq('box_user_id', box.userId).maybeSingle()
  if (missingTable(error)) return res.status(200).json({ changed: null })
  if (error) throw error
  const key = `${view.items.filter((it) => it.open && it.letter).length}:${all.length}`
  let moments = row?.moments || []
  const hidden = row?.hidden || []
  const due = !row || (row.source_key !== key && Date.now() - Date.parse(row.made_at) > READ_GAP_MS)
  if (due) {
    try {
      const out = await readChanged({ items: view.items, replies: all, fromName: view.box.fromName, toName: view.box.toName })
      moments = out.moments
      if (out.usage) console.log('changed read', JSON.stringify({ in: out.usage.input_tokens, cached: out.usage.cache_read_input_tokens || 0, out: out.usage.output_tokens, moments: moments.length }))
      const { error: saveError } = await db().from('box_changed').upsert({ box_user_id: box.userId, moments, hidden, source_key: key, made_at: new Date().toISOString() }, { onConflict: 'box_user_id' })
      if (saveError) console.warn('changed save', saveError.message)
    } catch (err) {
      console.warn('changed read failed', err?.message || err)
    }
  }
  return res.status(200).json({ changed: { ...base, ready: true, moments: moments.filter((m) => !hidden.includes(m.id)) } })
}

async function hideMoment(req, res, box) {
  const id = typeof req.body?.id === 'string' ? req.body.id.slice(0, 20) : ''
  if (!/^[a-z0-9]{1,20}$/.test(id)) return res.status(400).json({ error: 'invalid_id' })
  const { data: row, error } = await db().from('box_changed').select('hidden').eq('box_user_id', box.userId).maybeSingle()
  if (error || !row) return res.status(404).json({ error: 'not_found' })
  const hidden = [...new Set([...(row.hidden || []), id])].slice(-200)
  const { error: saveError } = await db().from('box_changed').update({ hidden }).eq('box_user_id', box.userId)
  if (saveError) throw saveError
  return res.status(200).json({ ok: true })
}

/** Replace media refs with signed URLs, in place. Refs outside the sender's own folder are dropped. */
async function signMedia(slots, userId) {
  const paths = []
  for (const [obj, f] of slots) {
    const v = obj[f]
    if (typeof v === 'string' && v.startsWith('media:')) {
      const p = v.slice(6)
      if (p.startsWith(`${userId}/`)) paths.push(p)
      else delete obj[f]
    }
  }
  let signed = {}
  if (paths.length) {
    const { data: urls } = await db().storage.from('media').createSignedUrls([...new Set(paths)], 6 * 3600)
    signed = Object.fromEntries((urls || []).filter((u) => u.signedUrl).map((u) => [u.path, u.signedUrl]))
  }
  for (const [obj, f] of slots) {
    const v = obj[f]
    if (typeof v === 'string' && v.startsWith('media:')) {
      const p = v.slice(6)
      if (signed[p]) obj[f] = { url: signed[p], key: p }
      else delete obj[f]
    } else if (typeof v === 'string' && v.startsWith('data:')) {
      obj[f] = { url: v, key: null } // legacy inline media
    }
  }
}
