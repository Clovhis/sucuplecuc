-- Keep both public scales without granting clients access to individual votes.
-- The private view exposes only grouped data. Clients cannot resolve private names.
set local lock_timeout = '3s';
create schema if not exists cineposta_ratings_private;
revoke all on schema cineposta_ratings_private from public, anon, authenticated;
alter table public.movie_ratings enable row level security;
revoke all on public.movie_ratings from public, anon, authenticated;

create or replace view cineposta_ratings_private.summary
with (security_barrier = true) as
select movie_slug,
       round(avg(rating * 5.0 / rating_scale), 2) as avg_5,
       round(avg(rating * 10.0 / rating_scale), 2) as avg_10,
       count(*)::integer as vote_count
from public.movie_ratings
group by movie_slug;
revoke all on cineposta_ratings_private.summary from public, anon, authenticated;
grant select on cineposta_ratings_private.summary to anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on cineposta_ratings_private.summary to service_role;
  end if;
end $$;

create or replace view public.movie_rating_stats with (security_invoker = true) as
select movie_slug, avg_5 as avg_rating, vote_count from cineposta_ratings_private.summary;
create or replace view public.movie_rating_stats_v2 with (security_invoker = true) as
select movie_slug, avg_10 as avg_rating, vote_count from cineposta_ratings_private.summary;
revoke all on public.movie_rating_stats, public.movie_rating_stats_v2 from public, anon, authenticated;
grant select on public.movie_rating_stats, public.movie_rating_stats_v2 to anon, authenticated;

alter function public.set_movie_ratings_updated_at() set search_path = pg_catalog;
