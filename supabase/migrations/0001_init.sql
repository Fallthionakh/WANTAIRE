-- WANTAIRE : schéma initial
create extension if not exists pgcrypto;

-- PROFILS -----------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  avatar_url text,
  phone text,
  city text,
  bio text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profils visibles par tous" on public.profiles for select using (true);
create policy "chacun modifie son profil" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, city)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'city');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- CATEGORIES ----------------------------------------------------------------
create table public.categories (
  id serial primary key,
  name text not null,
  slug text not null unique,
  icon text,
  position int not null default 0
);
alter table public.categories enable row level security;
create policy "categories visibles par tous" on public.categories for select using (true);
insert into public.categories (name, slug, icon, position) values
 ('Électronique','electronique','Smartphone',1),
 ('Maison & Meubles','maison','Sofa',2),
 ('Vêtements','vetements','Shirt',3),
 ('Véhicules','vehicules','Car',4),
 ('Immobilier','immobilier','Home',5),
 ('Outils','outils','Wrench',6),
 ('Livres & Loisirs','loisirs','BookOpen',7),
 ('Services','services','HandHelping',8),
 ('Autres','autres','Package',9);

-- ANNONCES ------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'bien' check (kind in ('bien','service')),
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '',
  category_id int references public.categories(id),
  destiny text not null check (destiny in ('vendre','echanger','offrir','preter','louer')),
  price numeric(14,2) check (price is null or price >= 0),
  currency text not null default 'FCFA',
  rent_unit text check (rent_unit in ('heure','jour','semaine','mois')),
  exchange_wish text,
  loan_max_days int check (loan_max_days is null or loan_max_days > 0),
  condition text check (condition in ('neuf','tres_bon','bon','usage')),
  location text,
  quantity int not null default 1 check (quantity >= 0),
  low_stock_threshold int not null default 1 check (low_stock_threshold >= 0),
  status text not null default 'disponible' check (status in ('disponible','reserve','indisponible','archive')),
  photos text[] not null default '{}',
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prix_obligatoire check (destiny not in ('vendre','louer') or price is not null),
  constraint unite_location check (destiny <> 'louer' or rent_unit is not null),
  constraint photos_max check (coalesce(array_length(photos,1),0) <= 6)
);
create index items_owner_idx on public.items(owner_id);
create index items_destiny_idx on public.items(destiny);
create index items_category_idx on public.items(category_id);
create index items_created_idx on public.items(created_at desc);
alter table public.items enable row level security;
create policy "annonces publiques visibles" on public.items for select
  using (status <> 'archive' or owner_id = auth.uid());
create policy "le membre crée ses annonces" on public.items for insert with check (owner_id = auth.uid());
create policy "le membre modifie ses annonces" on public.items for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "le membre supprime ses annonces" on public.items for delete using (owner_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();

-- Nettoyage des champs selon la destinée + statut selon le stock
create or replace function public.items_normalize() returns trigger language plpgsql as $$
begin
  if new.destiny not in ('vendre','louer') then new.price := null; end if;
  if new.destiny <> 'louer' then new.rent_unit := null; end if;
  if new.destiny <> 'echanger' then new.exchange_wish := null; end if;
  if new.destiny <> 'preter' then new.loan_max_days := null; end if;
  if new.quantity = 0 and new.status in ('disponible','reserve') then new.status := 'indisponible'; end if;
  return new;
end $$;
create trigger items_normalize before insert or update on public.items for each row execute function public.items_normalize();

create or replace function public.increment_item_views(p_item uuid) returns void
language sql security definer set search_path = public as $$
  update public.items set views = views + 1 where id = p_item and status <> 'archive';
$$;

-- STOCK ---------------------------------------------------------------------
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  movement_type text not null check (movement_type in
    ('entree','sortie','ajustement','pret_sorti','retour_pret','location_sortie','retour_location')),
  quantity int not null check (quantity >= 0),
  quantity_after int,
  note text,
  created_at timestamptz not null default now()
);
create index stock_item_idx on public.stock_movements(item_id, created_at desc);
alter table public.stock_movements enable row level security;
create policy "le membre voit son stock" on public.stock_movements for select using (owner_id = auth.uid());
create policy "le membre enregistre ses mouvements" on public.stock_movements for insert
  with check (owner_id = auth.uid() and exists (select 1 from public.items i where i.id = item_id and i.owner_id = auth.uid()));

create or replace function public.apply_stock_movement() returns trigger
language plpgsql security definer set search_path = public as $$
declare cur int; nxt int; st text;
begin
  select quantity, status into cur, st from public.items where id = new.item_id for update;
  if new.movement_type in ('entree','retour_pret','retour_location') then nxt := cur + new.quantity;
  elsif new.movement_type = 'ajustement' then nxt := new.quantity;
  else nxt := cur - new.quantity;
  end if;
  if nxt < 0 then raise exception 'Stock insuffisant : % disponible(s)', cur; end if;
  if nxt = 0 and st in ('disponible','reserve') then st := 'indisponible';
  elsif nxt > 0 and st = 'indisponible' then st := 'disponible';
  end if;
  update public.items set quantity = nxt, status = st where id = new.item_id;
  new.quantity_after := nxt;
  return new;
end $$;
create trigger stock_apply before insert on public.stock_movements for each row execute function public.apply_stock_movement();

-- MESSAGERIE ----------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.items(id) on delete set null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  guest_name text,
  guest_email text,
  guest_phone text,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);
create index conv_owner_idx on public.conversations(owner_id, last_message_at desc);
create index conv_member_idx on public.conversations(member_id, last_message_at desc);
alter table public.conversations enable row level security;
create policy "participants voient la conversation" on public.conversations for select
  using (auth.uid() = owner_id or auth.uid() = member_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  from_owner boolean not null default false,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index msg_conv_idx on public.messages(conversation_id, created_at);
alter table public.messages enable row level security;

create or replace function public.is_participant(p_conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations c where c.id = p_conv and (c.owner_id = auth.uid() or c.member_id = auth.uid()));
$$;
create policy "participants lisent les messages" on public.messages for select using (public.is_participant(conversation_id));
create policy "participants écrivent" on public.messages for insert
  with check (sender_id = auth.uid() and public.is_participant(conversation_id));
create policy "participants marquent comme lu" on public.messages for update using (public.is_participant(conversation_id));

create or replace function public.messages_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;
create or replace function public.messages_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.sender_id is not null then
    new.from_owner := exists (select 1 from public.conversations c where c.id = new.conversation_id and c.owner_id = new.sender_id);
  end if;
  return new;
end $$;
create trigger msg_before before insert on public.messages for each row execute function public.messages_before_insert();
create trigger msg_after after insert on public.messages for each row execute function public.messages_after_insert();

-- Contacter le dépositaire (visiteur ou membre)
create or replace function public.contact_owner(p_item uuid, p_message text, p_name text default null,
  p_email text default null, p_phone text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_conv uuid; v_uid uuid := auth.uid();
begin
  select owner_id into v_owner from public.items where id = p_item and status <> 'archive';
  if v_owner is null then raise exception 'Annonce introuvable'; end if;
  if p_message is null or char_length(trim(p_message)) = 0 then raise exception 'Message vide'; end if;
  if v_uid is not null then
    if v_uid = v_owner then raise exception 'Vous êtes le dépositaire de cette annonce'; end if;
    select id into v_conv from public.conversations where item_id = p_item and member_id = v_uid limit 1;
    if v_conv is null then
      insert into public.conversations(item_id, owner_id, member_id) values (p_item, v_owner, v_uid) returning id into v_conv;
    end if;
    insert into public.messages(conversation_id, sender_id, from_owner, body) values (v_conv, v_uid, false, trim(p_message));
  else
    if p_name is null or p_email is null or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      raise exception 'Nom et email valides requis';
    end if;
    insert into public.conversations(item_id, owner_id, guest_name, guest_email, guest_phone)
      values (p_item, v_owner, left(p_name,120), left(p_email,200), left(p_phone,40)) returning id into v_conv;
    insert into public.messages(conversation_id, sender_id, from_owner, body) values (v_conv, null, false, trim(p_message));
  end if;
  return v_conv;
end $$;
grant execute on function public.contact_owner(uuid,text,text,text,text) to anon, authenticated;
grant execute on function public.increment_item_views(uuid) to anon, authenticated;

-- STOCKAGE (photos et avatars) ------------------------------------------------
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict (id) do nothing;
create policy "media lecture publique" on storage.objects for select using (bucket_id = 'media');
create policy "media upload dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media suppression de ses fichiers" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Temps réel pour la messagerie
alter publication supabase_realtime add table public.messages;
