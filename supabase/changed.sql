-- What these letters changed (docs/pet-rules.md). Run once in the Supabase SQL Editor (after boxes.sql).
--
-- The moments the AI found in a letter box's letters and replies, each with the exact quotes it came from, and the
-- ones either person chose to hide. Written only by /api/box with the service role; kept apart from public.drafts so a
-- sender's draft saves never erase it.

create table if not exists public.box_changed (
  box_user_id uuid primary key references public.boxes (user_id) on delete cascade,
  moments jsonb not null default '[]'::jsonb,   -- [{ id, one, many, quotes: [{ who, source, text }], date }]
  hidden jsonb not null default '[]'::jsonb,    -- moment ids either of them hid
  source_key text not null default '',          -- what it was read from (letters open : replies), to read again only when it changes
  made_at timestamptz not null default now()
);
alter table public.box_changed enable row level security;
create policy "changed_select_own" on public.box_changed for select using (auth.uid() = box_user_id);
