-- Apply after the CineCríptico base, players, day boundary and start gate.
begin;

create function cinecriptico_private.title_key(p_text text) returns text
language sql immutable strict set search_path='' as $$
 select regexp_replace(cinecriptico_private.word(p_text), '[- .,:;!?¿¡''’"…]', '', 'g');
$$;
revoke all on function cinecriptico_private.title_key(text) from public,anon,authenticated;

alter table cinecriptico_private.puzzles
 drop constraint puzzles_answer_check,
 drop constraint puzzles_check,
 add constraint puzzles_answer_format_check check (
  case when proof ->> 'op' = 'film' then
   movie_slug is not null and char_length(answer)<=48
   and cinecriptico_private.title_key(answer) ~ '^[A-Z0-9]{3,24}$'
   and char_length(cinecriptico_private.title_key(answer))=letters
  else answer ~ '^[[:alpha:]]{3,24}$' and char_length(answer)=letters
  end
 );

create or replace function cinecriptico_private.state(p_uid uuid) returns jsonb
language plpgsql set search_path='' as $$
declare d date:=cinecriptico_private.day_at(clock_timestamp()); p cinecriptico_private.puzzles;
 g cinecriptico_private.games; result jsonb;
begin
 select * into p from cinecriptico_private.puzzles where day=d;
 result:=jsonb_build_object('day',d,'serverNow',clock_timestamp(),
  'nextAt',((d+1)::timestamp at time zone 'America/Argentina/Buenos_Aires'),
  'available',found);
 if p.day is null then return result; end if;
 select * into g from cinecriptico_private.games where owner_id=p_uid and day=d;
 -- Reading the lobby must not reveal any puzzle content before the authoritative start.
 if g.id is null then return result||jsonb_build_object('game',null); end if;
 result:=result||jsonb_build_object('clue',p.clue,'letters',p.letters,'difficulty',p.difficulty,
  'answerFormat',case when p.proof ->> 'op' = 'film' then 'title' else 'word' end,
  'game',case when g.id is null then null else jsonb_build_object('id',g.id,'phase',g.phase,
   'revision',g.revision,'mistakes',g.mistakes,'hintsUsed',g.hints_used,'score',g.score,
   'guesses',g.guesses,'hints',coalesce((select jsonb_agg(value order by ordinality)
    from jsonb_array_elements(p.hints) with ordinality where ordinality<=g.hints_used),'[]')) end);
 if g.phase in ('solved','lost','given_up') then
  result:=result||jsonb_build_object('reveal',jsonb_build_object('answer',p.answer,
   'explanation',p.explanation,'reference',p.reference,'referenceUrl',p.reference_url,'movieSlug',p.movie_slug));
 end if;
 return result;
end;
$$;

-- One mutation per revision, serialized by owner. Replays return current state without effects.
create or replace function public.cinecriptico_play(p_action text default 'state', p_request_id uuid default null,
 p_revision integer default null, p_guess text default null, p_day date default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); d date:=cinecriptico_private.day_at(clock_timestamp());
 g cinecriptico_private.games; p cinecriptico_private.puzzles; e cinecriptico_private.events;
 pid uuid; guess text; correct boolean; title_round boolean;
begin
 if uid is null then raise exception 'authentication required'; end if;
 if p_action is null or p_action not in ('state','start','guess','hint','giveup') then raise exception 'invalid action'; end if;
 if p_action='state' then return cinecriptico_private.state(uid); end if;
 if p_day is distinct from d then return cinecriptico_private.state(uid); end if;
 if p_request_id is null then raise exception 'request required'; end if;
 perform pg_advisory_xact_lock(hashtextextended('cinecriptico:'||uid::text,0));
 d:=cinecriptico_private.day_at(clock_timestamp());
 if p_day is distinct from d then return cinecriptico_private.state(uid); end if;
 select * into e from cinecriptico_private.events where owner_id=uid and request_id=p_request_id;
 if found then
  if e.action is distinct from p_action or e.payload is distinct from p_guess or e.revision is distinct from coalesce(p_revision,0)
   then raise exception 'request conflict'; end if;
  return cinecriptico_private.state(uid);
 end if;
 select * into p from cinecriptico_private.puzzles where day=d;
 if not found then return cinecriptico_private.state(uid); end if;
 select id into pid from cinecriptico_private.players where owner_id=uid;
 if pid is null then raise exception 'player required'; end if;
 select * into g from cinecriptico_private.games where owner_id=uid and day=d for update;
 if p_action='start' then
  if g.id is not null then return cinecriptico_private.state(uid); end if;
  insert into cinecriptico_private.games(owner_id,player_id,day) values(uid,pid,d) returning * into g;
 else
  if g.id is null then raise exception 'start required'; end if;
  if g.phase<>'playing' then return cinecriptico_private.state(uid); end if;
  if p_revision is distinct from g.revision then return cinecriptico_private.state(uid); end if;
  if g.last_action_at > clock_timestamp()-interval '2 seconds' then
   return cinecriptico_private.state(uid)||jsonb_build_object('notice','Esperá dos segundos entre jugadas.');
  end if;
  if p_action='hint' then
   if g.hints_used=3 then return cinecriptico_private.state(uid); end if;
   g.hints_used:=g.hints_used+1;
  elsif p_action='giveup' then g.phase:='given_up';
  else
   if p_guess is null or char_length(p_guess)>48 then raise exception 'invalid word'; end if;
   title_round:=coalesce(p.proof ->> 'op' = 'film',false);
   if title_round then
    guess:=cinecriptico_private.title_key(p_guess);
    if guess !~ '^[A-Z0-9]{3,24}$' or char_length(guess)<>p.letters then raise exception 'invalid word'; end if;
    if exists(select 1 from jsonb_array_elements_text(g.guesses) as attempts(value)
              where cinecriptico_private.title_key(value)=guess) then
     return cinecriptico_private.state(uid)||jsonb_build_object('notice','Ya probaste ese título. No gastaste otro intento.');
    end if;
    correct:=guess=cinecriptico_private.title_key(p.answer);
    g.guesses:=g.guesses||jsonb_build_array(btrim(p_guess));
   else
    guess:=cinecriptico_private.word(p_guess);
    if guess !~ '^[A-Z]{3,24}$' or char_length(guess)<>p.letters then raise exception 'invalid word'; end if;
    if g.guesses @> jsonb_build_array(guess) then
     return cinecriptico_private.state(uid)||jsonb_build_object('notice','Ya probaste esa palabra. No gastaste otro intento.');
    end if;
    correct:=guess=cinecriptico_private.word(p.answer);
    g.guesses:=g.guesses||jsonb_build_array(guess);
   end if;
   if correct then
    g.phase:='solved'; g.score:=greatest(100,1000-180*g.hints_used-100*g.mistakes);
   else
    g.mistakes:=g.mistakes+1;
    if g.mistakes=6 then g.phase:='lost'; end if;
   end if;
  end if;
  update cinecriptico_private.games set phase=g.phase,score=g.score,mistakes=g.mistakes,
   hints_used=g.hints_used,guesses=g.guesses,revision=revision+1,last_action_at=clock_timestamp(),
   review_flags=case when g.phase='solved' and clock_timestamp()-g.created_at<interval '3 seconds' then array['fast_solve']
     when g.phase='lost' and clock_timestamp()-g.created_at<interval '15 seconds' then array['rapid_exhaustion'] else review_flags end,
   finished_at=case when g.phase<>'playing' then clock_timestamp() else null end
   where owner_id=uid and day=d;
 end if;
 insert into cinecriptico_private.events(owner_id,request_id,day,action,payload,revision)
  values(uid,p_request_id,d,p_action,p_guess,coalesce(p_revision,0));
 return cinecriptico_private.state(uid);
end;
$$;

commit;
