-- The public showroom bootstrap reads site_settings with select('*').
-- These fields are public-facing configuration (including published contact and wallet receiving details).
-- Keep row visibility restricted to the singleton public settings row by RLS.
grant select on table public.site_settings to anon;
