-- Server-only, pre-payment context: optional tracking never changes prices/access.
create table public.payment_tracking_contexts (
  reference text primary key check (length(reference) between 1 and 300),
  fbc text check (length(fbc) <= 700),
  fbp text check (length(fbp) <= 700),
  source_url text not null check (length(source_url) <= 4096),
  client_ip text check (length(client_ip) <= 64),
  user_agent text check (length(user_agent) <= 1024),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);
alter table public.payment_tracking_contexts enable row level security;
revoke all on public.payment_tracking_contexts from public, anon, authenticated;
grant select, insert on public.payment_tracking_contexts to service_role;
create index payment_tracking_contexts_expiry_idx on public.payment_tracking_contexts(expires_at);
comment on table public.payment_tracking_contexts is 'Original buyer browser context, read only for 7 days; never use webhook sender IP/UA or replay old purchases.';
