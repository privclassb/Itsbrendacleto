-- Edição de aulas (slides) — permite à professora adicionar/remover slides,
-- editar o texto e inserir imagens direto na apresentação, com a edição
-- salva de verdade (abre igual em qualquer computador depois, sem precisar
-- mandar o arquivo pra ninguém publicar).
--
-- Rode este arquivo inteiro UMA VEZ no SQL Editor do Supabase
-- (dashboard do projeto > SQL Editor > New query > colar > Run).
-- Depois disso o botão "Editar" nas apresentações já consegue salvar e
-- ler as edições normalmente.

create table if not exists lesson_overrides (
  lesson_slug text primary key,
  stage_html text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references profiles(id)
);

create or replace function lesson_overrides_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists lesson_overrides_updated_at on lesson_overrides;
create trigger lesson_overrides_updated_at
  before update on lesson_overrides
  for each row execute function lesson_overrides_set_updated_at();

-- RLS: qualquer pessoa pode LER a edição salva de uma aula (mesma aula que
-- hoje já abre sem exigir login). Só contas com profiles.role = 'professora'
-- podem CRIAR ou ATUALIZAR uma edição.
alter table lesson_overrides enable row level security;

drop policy if exists "Qualquer um lê edições de aula" on lesson_overrides;
create policy "Qualquer um lê edições de aula"
  on lesson_overrides for select
  using (true);

drop policy if exists "Professoras criam edições de aula" on lesson_overrides;
create policy "Professoras criam edições de aula"
  on lesson_overrides for insert
  with check (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'professora')
  );

drop policy if exists "Professoras atualizam edições de aula" on lesson_overrides;
create policy "Professoras atualizam edições de aula"
  on lesson_overrides for update
  using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'professora')
  )
  with check (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'professora')
  );

drop policy if exists "Professoras restauram (apagam) edições de aula" on lesson_overrides;
create policy "Professoras restauram (apagam) edições de aula"
  on lesson_overrides for delete
  using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'professora')
  );

-- Bucket de armazenamento pras imagens que a professora inserir nos slides.
-- Público pra leitura (mesma lógica das aulas, que também abrem sem login),
-- mas só professora pode enviar imagem nova.
insert into storage.buckets (id, name, public)
values ('lesson-images', 'lesson-images', true)
on conflict (id) do nothing;

drop policy if exists "Leitura pública de imagens de aula" on storage.objects;
create policy "Leitura pública de imagens de aula"
  on storage.objects for select
  using (bucket_id = 'lesson-images');

drop policy if exists "Professoras enviam imagens de aula" on storage.objects;
create policy "Professoras enviam imagens de aula"
  on storage.objects for insert
  with check (
    bucket_id = 'lesson-images'
    and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'professora')
  );
