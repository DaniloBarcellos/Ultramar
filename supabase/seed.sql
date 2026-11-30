-- Artistas de domínio público (sem login). Pode rodar mais de uma vez.
insert into public.profiles (id, kind, name) values
  ('33333333-3333-4333-8333-333333333302', 'public_domain', 'Ivan Aivazovsky'),
  ('33333333-3333-4333-8333-333333333303', 'public_domain', 'Briton Riviere'),
  ('33333333-3333-4333-8333-333333333304', 'public_domain', 'Peter Paul Rubens'),
  ('33333333-3333-4333-8333-333333333305', 'public_domain', 'Caravaggio')
on conflict (id) do nothing;
