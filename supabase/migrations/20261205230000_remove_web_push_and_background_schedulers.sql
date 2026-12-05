-- Remove Web Push and all scheduled background processing.
drop trigger if exists dispatch_push_notification on public.notifications;
drop function if exists private.dispatch_push_notification();
drop function if exists public.get_push_runtime_config();
drop table if exists public.push_subscriptions;
drop table if exists public.notification_preferences;
delete from vault.secrets where name in ('agaby_cron_secret','aghapy_push_vapid_private_key','aghapy_push_webhook_secret');
drop extension if exists pg_net;
drop extension if exists pg_cron;
