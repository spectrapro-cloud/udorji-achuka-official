-- Editing an existing campaign draft PATCHes /rest/v1/social_promotions, which
-- requires UPDATE. The earlier migration only granted select, insert, delete,
-- so saving edits to a draft failed with a permission error.
-- Idempotent: safe to run on a database that already applied the earlier file.
grant select, insert, update, delete on table public.social_promotions to service_role;

-- Publish jobs and account connections are updated in place as well.
grant select, insert, update, delete on table public.social_publish_jobs to service_role;
grant select, insert, update, delete on table public.social_account_connections to service_role;
