-- Ejecutá este SQL en el SQL Editor de tu proyecto en Supabase

create table if not exists public.recipes (
  id text primary key,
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

-- Índice para filtrar rápido por categoría
create index if not exists recipes_category_idx on public.recipes (category);

-- Habilitar Row Level Security (RLS)
alter table public.recipes enable row level security;

-- Política abierta para uso personal rápido (podés restringirla con auth.uid() si agregás login)
create policy "Permitir lectura pública de recetas"
  on public.recipes for select
  using (true);

create policy "Permitir crear recetas"
  on public.recipes for insert
  with check (true);

create policy "Permitir actualizar recetas"
  on public.recipes for update
  using (true);

create policy "Permitir eliminar recetas"
  on public.recipes for delete
  using (true);
