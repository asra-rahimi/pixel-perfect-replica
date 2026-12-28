create view public.car_latest_prices with (security_invoker = true) as
with m as (
  select car_id, market_price, observed_at, has_time, source_name, source_url, model_year,
         row_number() over (partition by car_id order by observed_at desc, id desc) as rn
  from public.car_prices where market_price is not null
), f as (
  select distinct on (car_id) car_id, factory_price, observed_at, has_time, source_name, source_url, model_year
  from public.car_prices where factory_price is not null order by car_id, observed_at desc, id desc
)
select coalesce(m1.car_id, f.car_id) as car_id,
       m1.market_price, m1.observed_at as market_at, m1.has_time as market_has_time, m1.source_name as market_source, m1.source_url as market_source_url,
       coalesce(m1.model_year, f.model_year) as model_year,
       m2.market_price as previous_market_price, m2.observed_at as previous_market_at,
       f.factory_price, f.observed_at as factory_at, f.has_time as factory_has_time, f.source_name as factory_source, f.source_url as factory_source_url
from (select * from m where rn = 1) m1
full join f on f.car_id = m1.car_id
left join (select * from m where rn = 2) m2 on m2.car_id = m1.car_id;
grant select on public.car_latest_prices to anon, authenticated, service_role;