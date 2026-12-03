-- Hearth update: the Today list. Adds the day an entry is planned for.
-- Run once in Supabase → SQL Editor. Safe to run again; it only adds one empty field.

alter table public.items add column if not exists planned_for date;
