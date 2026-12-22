-- Ejecutá este SQL en el SQL Editor de tu proyecto en Supabase

create table if not exists public.recipes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  image_url text not null default '/images/carbonara.jpg',
  source_url text not null default '',
  platform text not null default 'manual',
  author text,
  category text not null default 'Almuerzo y Cena',
  prep_time text,
  servings text,
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  shopping_list jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);

-- Índices para filtrar rápido por usuario y categoría
create index if not exists recipes_user_id_idx on public.recipes (user_id);
create index if not exists recipes_category_idx on public.recipes (category);

-- Habilitar Row Level Security (RLS) para que cada usuario vea solo sus recetas
alter table public.recipes enable row level security;

drop policy if exists "Permitir lectura pública de recetas" on public.recipes;
drop policy if exists "Permitir crear recetas" on public.recipes;
drop policy if exists "Permitir actualizar recetas" on public.recipes;
drop policy if exists "Permitir eliminar recetas" on public.recipes;

create policy "Cada usuario ve sus propias recetas"
  on public.recipes for select
  using (auth.uid() = user_id);

create policy "Cada usuario crea sus propias recetas"
  on public.recipes for insert
  with check (auth.uid() = user_id);

create policy "Cada usuario actualiza sus propias recetas"
  on public.recipes for update
  using (auth.uid() = user_id);

create policy "Cada usuario elimina sus propias recetas"
  on public.recipes for delete
  using (auth.uid() = user_id);
