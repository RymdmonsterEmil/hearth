-- Hearth update: priority 1–5 (1 is highest) for items.
-- Run once in Supabase → SQL Editor. Safe to run again.

alter table public.items
  add column if not exists priority smallint check (priority between 1 and 5);

-- Anything already marked "Urgent" becomes priority 1.
update public.items set priority = 1 where urgent and priority is null;
