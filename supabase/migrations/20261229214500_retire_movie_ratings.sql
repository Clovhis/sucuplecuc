-- Apply after deploying the vote-free UI. Keep historical records and RLS.
set local lock_timeout = '3s';

revoke all privileges on function
    public.submit_movie_rating(text, text, integer),
    public.submit_movie_rating_v2(text, text, integer),
    public.get_movie_rating(text, text),
    public.get_movie_rating_v2(text, text),
    public.canonical_rating_movie_slug(text),
    public.set_movie_ratings_updated_at()
from public, anon, authenticated;

revoke all privileges on table
    public.movie_ratings,
    public.movie_rating_stats,
    public.movie_rating_stats_v2,
    cineposta_ratings_private.summary
from public, anon, authenticated;
