-- ZeroShock — an account that posts in the public Community feed cannot stay private: a hidden
-- profile with a post everyone can see is contradictory. Make the seeded feed authors public.

update public.community_profiles
set is_private = false
where username in ('narmin.art', 'murad_routes');

update public.community_posts
set author_is_private = false
where author_username in ('narmin.art', 'murad_routes');
