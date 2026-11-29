-- Calls the `alerts` function every 10 minutes. It does nothing until both Vault secrets exist:
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<same value as the CRON_SECRET function secret>', 'cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.run_alerts() returns void
language plpgsql security definer set search_path = '' as $$
declare
  base_url text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret');
begin
  if base_url is null or secret is null then return; end if;
  perform net.http_post(
    url := base_url || '/functions/v1/alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb
  );
end $$;
revoke all on function public.run_alerts() from public, anon, authenticated;

select cron.schedule('zeroshock-alerts', '*/10 * * * *', 'select public.run_alerts()');
