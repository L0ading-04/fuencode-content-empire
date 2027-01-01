-- Privacidad con la que se envió cada vídeo: cambiar la de la cuenta no cambia los ya publicados.
alter table public.publications
  add column privacy text check (privacy in ('private', 'unlisted', 'public'));
