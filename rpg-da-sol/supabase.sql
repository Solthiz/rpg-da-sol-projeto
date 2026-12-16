-- Execute este script no SQL Editor do seu projeto Supabase.
-- A chave primária garante que cada cadeira só possa ser reservada uma vez.

create table if not exists public.reservations (
  seat_id integer primary key check (seat_id between 1 and 5),
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 24),
  created_at timestamptz not null default now()
);

alter table public.reservations enable row level security;

-- Visitantes podem consultar os nomes e lugares reservados.
create policy "Public can view reservations"
on public.reservations for select
to anon, authenticated
using (true);

-- Visitantes podem reservar um assento livre.
create policy "Public can create reservations"
on public.reservations for insert
to anon, authenticated
with check (
  seat_id between 1 and 5
  and char_length(trim(guest_name)) between 1 and 24
);

-- Não habilite UPDATE ou DELETE para visitantes.
-- O assento SOL não está na lista de assentos 1 a 6 e não existe no banco.

-- Ative Realtime para a tabela:
-- Supabase Dashboard > Database > Replication > habilite reservations
