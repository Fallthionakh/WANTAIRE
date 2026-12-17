-- Données de démonstration (facultatif). À exécuter une fois dans l'éditeur SQL de Supabase.
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-4000-8000-00000000d3e0', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'demo@wantaire.local', '{"full_name":"Équipe WANTAIRE","city":"Dakar"}', now(), now())
on conflict (id) do nothing;

update public.profiles set bio = 'Compte de démonstration : ces annonces montrent ce que l''on peut déclarer sur WANTAIRE.'
where id = '00000000-0000-4000-8000-00000000d3e0';

insert into public.items (owner_id, kind, title, description, category_id, destiny, price, rent_unit, exchange_wish, loan_max_days, condition, location, quantity, photos)
select '00000000-0000-4000-8000-00000000d3e0', v.kind, v.title, v.descr, (select id from public.categories where slug = v.cat), v.destiny, v.price, v.unit, v.wish, v.loan, v.cond, v.loc, v.qty, v.photos
from (values
  ('bien','Vélo VTT 26 pouces','VTT en très bon état, freins révisés, 21 vitesses.','loisirs','vendre',45000::numeric,null,null,null::int,'tres_bon','Dakar, Mermoz',1,array['https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=800']),
  ('bien','Perceuse visseuse sans fil','Perceuse 18V avec 2 batteries et coffret de mèches.','outils','louer',2500,'jour',null,null,'bon','Dakar, Plateau',2,array['https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800']),
  ('bien','Canapé 3 places','Canapé en tissu gris, à venir chercher sur place.','maison','offrir',null,null,null,null,'usage','Thiès',1,array['https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800']),
  ('bien','Lot de romans africains','Une vingtaine de romans (Mariama Bâ, Sembène Ousmane…).','loisirs','echanger',null,null,'Des bandes dessinées ou des livres pour enfants',null,'bon','Saint-Louis',1,array['https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800']),
  ('bien','Tente de camping 4 places','Tente facile à monter, idéale pour un week-end.','loisirs','preter',null,null,null,7,'tres_bon','Dakar, Ouakam',1,array['https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800']),
  ('service','Cours de mathématiques (collège, lycée)','Professeur expérimenté, cours à domicile ou en ligne.','services','louer',5000,'heure',null,null,null,'Dakar',1,array['https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800']),
  ('bien','Smartphone Samsung Galaxy A54','128 Go, débloqué, avec chargeur et coque.','electronique','vendre',150000,null,null,null,'tres_bon','Dakar, Sacré-Cœur',3,array['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800']),
  ('bien','Chaises pliantes pour événements','Lot de 50 chaises pour baptêmes, mariages, réunions.','maison','louer',300,'jour',null,null,'bon','Rufisque',50,array['https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800'])
) as v(kind,title,descr,cat,destiny,price,unit,wish,loan,cond,loc,qty,photos)
where not exists (select 1 from public.items where owner_id = '00000000-0000-4000-8000-00000000d3e0');
