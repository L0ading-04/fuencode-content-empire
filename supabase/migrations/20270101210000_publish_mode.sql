-- Cómo sale cada vídeo aprobado: auto (solo, en su fecha), semi (espera a que Thomas pulse «Publicar ahora») o manual (lo sube él).
alter table public.publications
  add column publish_mode text not null default 'auto' check (publish_mode in ('auto', 'semi', 'manual')),
  add column confirmed_at timestamptz;
comment on column public.publications.confirmed_at is 'Cuándo pulsó Thomas «Publicar ahora» en un envío semiautomático. Sin esto el publicador no lo envía.';
