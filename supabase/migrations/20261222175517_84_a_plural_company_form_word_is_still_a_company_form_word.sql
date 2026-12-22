-- ==============================================================================
-- 84 A PLURAL COMPANY-FORM WORD IS STILL A COMPANY-FORM WORD
--
-- Of the five near-duplicate pairs Raghbir named, four already flagged. This
-- one did not:
--
--     SETH INDUSTRIAL CORPORATION    core name  SETH INDUSTRIAL
--     SETH INDUSTRIAL CORPORATIONS   core name  SETH INDUSTRIAL CORPORATION
--
-- busy_core_name does two things: it drops company-form words (PVT, LTD,
-- CORPORATION and the rest) and it trims a trailing S off anything longer
-- than three letters. It did them in that order, on the RAW word -- so
-- CORPORATION was dropped and CORPORATIONS was not, because the plural is
-- not in the list. The two names then differed by a word and the flag never
-- fired, on the one pair where the names are a letter apart.
--
-- Now the trailing S comes off FIRST and the form-word test is applied to
-- what is left. CORPORATIONS becomes CORPORATION, which is in the list, and
-- goes. INDUSTRIES becomes INDUSTRIE either way, as before.
--
-- NOTHING ELSE CHANGES. Every word that was dropped before is still dropped:
-- none of the eleven form words ends in S, so singularising leaves each of
-- them exactly as it was. The only names that move are the ones carrying a
-- PLURAL form word, which is the fault being fixed.
--
-- IT ONLY EVER FLAGS. busy_core_name feeds busy_similar_ledgers and
-- busy_similar_groups, and both of those put a marker on a screen. Nothing
-- in the ERP merges two ledgers, sums them, or treats them as one party --
-- a wider core name can only ever raise one more marker to read past.
-- ==============================================================================

create or replace function public.busy_core_name(p_text text)
returns text
language sql
immutable parallel safe
set search_path to 'public', 'pg_temp'
as $function$
  with w as (
    select ord,
           -- The plural comes off BEFORE the word is judged, not after.
           case when length(word) > 3 and right(word, 1) = 'S' and right(word, 2) <> 'SS'
                then left(word, length(word) - 1) else word end as word
    from regexp_split_to_table(
           regexp_replace(upper(coalesce(p_text, '')), '[^A-Z0-9]+', ' ', 'g'), '\s+')
         with ordinality as t(word, ord)
    where word <> ''
  )
  select coalesce(string_agg(word, ' ' order by ord), '')
  from w
  where word not in ('PVT','PRIVATE','LTD','LIMITED','CO','COMPANY',
                     'CORP','CORPORATION','INC','LLP','AND');
$function$;