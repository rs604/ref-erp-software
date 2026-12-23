/* A TAX CATEGORY CAN NAME TWO RATES. THE LIVE ONE IS THE GST ONE.

   busy_items_list derived gst_rate by taking the FIRST percentage in the
   tax category. Two of Busy's categories carry the old pre-GST rate first
   and the GST rate in brackets after it:

     Services 12%, (GST 18%)      2 items -- really 18%
     5.5% + 10%, (GST 18%)      474 items -- really 18%

   Read first-number-first, "Services 12%, (GST 18%)" came back as 12 and
   the screen put those 2 items on the red "a slab that no longer exists"
   chip, which counted 20 where the honest figure is 18. They are on 18%
   and 18% is alive. The other 474 read as 5.5 -- not a dead slab, so it
   never showed, but it was the same wrong number.

   So: where the category names a GST rate, that is the rate. Only where
   it names none does the first percentage stand. Nothing else changes --
   the categories themselves are Busy's own text and are not rewritten,
   and no item is merged with anything. The abolished slabs are 12% and
   28%, gone on 22 September 2025.

   Checked against all 2,843 rows in the live table:
     GST 18%                 1336 -> 18
     <<---None--->>          1007 -> null
     5.5% + 10%, (GST 18%)    474 -> 18   (was 5.5)
     GST 12%                   16 -> 12   dead
     GST 5%                     5 ->  5
     Services 12%, (GST 18%)    2 -> 18   (was 12, wrongly dead)
     GST 28%                    2 -> 28   dead
     Exempt                     1 -> null
   Items on a dead slab: 18, all REF. */

create or replace function public.busy_items_list(p_company text)
 returns table(item_code text, item text, hsn text, unit text, unit_in_busy text, alt_unit text, alt_unit_in_busy text, tax_category text, gst_rate numeric, busy_group text, fy text)
 language plpgsql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
begin
  if not (public.has_permission('busy_data.view') or public.is_owner()) then
    raise exception 'You do not have permission to see Busy data.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_company is null or p_company not in ('REF','RS') then
    raise exception 'A company must be named, and it must be REF or RS.'
      using errcode = 'check_violation';
  end if;

  return query
  select i.item_code, i.item, i.hsn, i.unit, i.unit_in_busy,
         i.alt_unit, i.alt_unit_in_busy, i.tax_category,
         coalesce(
           nullif((regexp_match(coalesce(i.tax_category,''),
                   'GST\s*([0-9]+(?:\.[0-9]+)?)\s*%', 'i'))[1], ''),
           nullif((regexp_match(coalesce(i.tax_category,''),
                   '([0-9]+(?:\.[0-9]+)?)\s*%'))[1], '')
         )::numeric,
         i.busy_group, i.fy
  from public.busy_items i
  where i.company = p_company
  order by i.item;
end;
$function$;