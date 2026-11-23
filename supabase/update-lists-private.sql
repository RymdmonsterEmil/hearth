-- Hearth update: the four lists (House Fix, Planning and Social, Girls, Shopping),
-- priorities, and private entries.
-- Run once in Supabase → SQL Editor. Safe to run again. It changes no item text.

-- Priorities 1–5 (1 is highest). Anything marked "Urgent" becomes priority 1.
alter table public.items
  add column if not exists priority smallint check (priority between 1 and 5);
update public.items set priority = 1 where urgent and priority is null;

-- The four lists. Old "Routines" items move to House Fix and keep repeating.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.items'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%'
  loop
    execute format('alter table public.items drop constraint %I', c);
  end loop;
end $$;
update public.items set kind = 'fix' where kind not in ('fix', 'social', 'girls', 'shopping');
alter table public.items add constraint items_kind_check
  check (kind in ('fix', 'social', 'girls', 'shopping'));

-- Private entries: only the person who created one can see or change it.
alter table public.items add column if not exists private boolean not null default false;

drop policy if exists "household items" on public.items;
create policy "household items" on public.items for all to authenticated
  using      (household_id = public.my_household() and (not private or created_by = auth.uid()))
  with check (household_id = public.my_household() and (not private or created_by = auth.uid()));
