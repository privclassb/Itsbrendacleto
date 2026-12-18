-- Gestão Comercial / CRM — Fase 1
--
-- Rode este arquivo inteiro UMA VEZ no SQL Editor do Supabase
-- (dashboard do projeto > SQL Editor > New query > colar > Run).
-- É seguro rodar mais de uma vez: todas as mudanças são aditivas
-- (create table if not exists / add column if not exists) e não
-- apagam nem sobrescrevem nenhum dado existente de leads ou alunos.
--
-- O que este arquivo faz:
--   1. Cria as tabelas novas: campaigns, commercial_goals,
--      commercial_tasks (agenda/follow-up) e lead_referrals (indicação).
--   2. Acrescenta campos novos na tabela leads (qualificação, comercial,
--      comunidade do WhatsApp) sem mexer nos campos que já existem.
--   3. Separa "status de comunicação" (o campo leads.status de sempre)
--      de "etapa comercial" (campo novo leads.funnel_stage), migrando
--      os valores antigos com segurança — sem presumir informação que
--      não existia antes.
--
-- Depois de rodar isso, o campo leads.status continua funcionando
-- exatamente como hoje (novo / aguardando_resposta / respondeu /
-- parou_de_responder) nas telas que já existem. As telas novas da
-- Gestão Comercial passam a usar leads.funnel_stage pra etapa do funil.

-- ───────────────────────── 1. Tabelas novas ─────────────────────────

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'outros' check (type in ('indicacao','sazonal','recuperacao','comunidade','instagram','outros')),
  start_date date not null default current_date,
  end_date date,
  objective text,
  goal_enrollments integer,
  investment numeric(10,2),
  status text not null default 'ativa' check (status in ('ativa','pausada','encerrada')),
  regulation text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function campaigns_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists campaigns_updated_at on campaigns;
create trigger campaigns_updated_at
  before update on campaigns
  for each row execute function campaigns_set_updated_at();

create table if not exists commercial_goals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date not null,
  end_date date not null,
  target_enrollments integer not null,
  avg_installment_value numeric(10,2),
  estimated_duration_installments integer,
  responsavel uuid references profiles(id),
  notes text,
  status text not null default 'ativa' check (status in ('ativa','concluida','cancelada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function commercial_goals_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists commercial_goals_updated_at on commercial_goals;
create trigger commercial_goals_updated_at
  before update on commercial_goals
  for each row execute function commercial_goals_set_updated_at();

-- Agenda comercial / follow-up
create table if not exists commercial_tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  task_type text not null default 'follow_up' check (task_type in ('primeiro_contato','follow_up','qualificacao','envio_proposta','negociacao','nivelamento','reativacao','fechamento','outros')),
  due_at timestamptz not null,
  responsavel uuid references profiles(id),
  description text,
  completed boolean not null default false,
  completed_at timestamptz,
  result text,
  next_action text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists commercial_tasks_lead_id_idx on commercial_tasks(lead_id);
create index if not exists commercial_tasks_due_at_idx on commercial_tasks(due_at);

create or replace function commercial_tasks_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists commercial_tasks_updated_at on commercial_tasks;
create trigger commercial_tasks_updated_at
  before update on commercial_tasks
  for each row execute function commercial_tasks_set_updated_at();

-- Programa "Indique e Ganhe" — uma linha por indicação
create table if not exists lead_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_student_id uuid references profiles(id),
  referrer_name text,
  lead_id uuid references leads(id) on delete set null,
  referral_date date not null default current_date,
  status text not null default 'registrada' check (status in ('registrada','em_atendimento','matricula_pendente','aguardando_pagamento','aguardando_liberacao','aprovado','programado','aplicado','cancelado')),
  contract_date date,
  first_payment_confirmed boolean not null default false,
  eligibility_date date,
  referrer_installment_value numeric(10,2),
  discount_value numeric(10,2),
  scheduled_installment_label text,
  applied_date date,
  approved_by uuid references profiles(id),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lead_referrals_lead_id_idx on lead_referrals(lead_id);
create index if not exists lead_referrals_referrer_idx on lead_referrals(referrer_student_id);

create or replace function lead_referrals_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists lead_referrals_updated_at on lead_referrals;
create trigger lead_referrals_updated_at
  before update on lead_referrals
  for each row execute function lead_referrals_set_updated_at();

-- ───────────────────── 2. Campos novos em leads ─────────────────────
-- Todos opcionais (sem "not null"), pra não travar cadastros
-- existentes nem exigir preenchimento completo no cadastro inicial.

alter table leads
  -- Captação
  add column if not exists como_conheceu text,
  add column if not exists indicado_por text,
  add column if not exists indicado_por_student_id uuid references profiles(id),
  add column if not exists campaign_id uuid references campaigns(id),
  add column if not exists responsavel_atendimento uuid references profiles(id),

  -- Qualificação (complementam objetivo/modelo/horario_preferido/experiencia já existentes)
  add column if not exists nivel_ingles text,
  add column if not exists previsao_inicio text,
  add column if not exists dificuldades text,
  add column if not exists necessidades_especificas text,
  add column if not exists objecoes text,

  -- Etapa comercial (separada do status de comunicação — ver seção 3)
  add column if not exists funnel_stage text,
  add column if not exists priority text not null default 'nao_classificada',

  -- Proposta / negociação
  add column if not exists modalidade_oferecida text,
  add column if not exists valor_parcela_proposta numeric(10,2),
  add column if not exists qtd_parcelas integer,
  add column if not exists valor_total_proposto numeric(10,2),
  add column if not exists data_envio_proposta date,

  -- Acompanhamento comercial
  add column if not exists data_ultimo_contato date,
  add column if not exists data_proximo_contato timestamptz,
  add column if not exists proxima_acao text,
  add column if not exists motivo_perda text,

  -- Matrícula efetivada (preenchido na conversão — ver seção "Registro de matrículas")
  add column if not exists modalidade_contratada text,
  add column if not exists professor_responsavel uuid references profiles(id),
  add column if not exists valor_parcela_contratada numeric(10,2),
  add column if not exists qtd_parcelas_contratada integer,
  add column if not exists valor_total_contratado numeric(10,2),
  add column if not exists data_formalizacao date,
  add column if not exists data_primeiro_pagamento date,
  add column if not exists data_matricula_efetivada date,
  add column if not exists data_conversao date,

  -- Comunidade do WhatsApp
  add column if not exists comunidade_whatsapp boolean not null default false,
  add column if not exists comunidade_data_entrada date,
  add column if not exists comunidade_interesse text,
  add column if not exists comunidade_convite_feito boolean not null default false;

create index if not exists leads_funnel_stage_idx on leads(funnel_stage);
create index if not exists leads_campaign_id_idx on leads(campaign_id);

-- ───────── 3. Migração segura dos status antigos pro funil novo ─────────
-- leads.status continua existindo e funcionando igual (é o "status de
-- comunicação"). leads.funnel_stage é novo e guarda a "etapa comercial".
-- Mapeamento (ver seção 6.3 do documento):
--   novo              -> funnel_stage = novo_lead
--   convertido        -> funnel_stage = convertido      (status antigo é preservado como está)
--   descartado        -> funnel_stage = perdido          (status antigo é preservado como está)
--   aguardando_resposta / respondeu / parou_de_responder
--                     -> funnel_stage = pendente_classificacao
--                        (continuam sendo status de comunicação válidos;
--                        só não dá pra saber a etapa comercial sem
--                        reclassificar manualmente, então fica sinalizado
--                        em vez de presumir)
-- data_conversao fica em branco pros leads antigos já convertidos: não
-- existe registro confiável da data real de conversão deles, e o
-- documento pede explicitamente pra não presumir informação comercial
-- que não existe.

update leads set funnel_stage = 'novo_lead'
  where funnel_stage is null and (status is null or status = 'novo');

update leads set funnel_stage = 'convertido'
  where funnel_stage is null and status = 'convertido';

update leads set funnel_stage = 'perdido'
  where funnel_stage is null and status = 'descartado';

update leads set funnel_stage = 'pendente_classificacao'
  where funnel_stage is null;

-- ───────────────────────── 4. RLS das tabelas novas ─────────────────────────
-- Mesmo padrão já usado em leads/lead_contacts: administrativo e
-- professora (o filtro "só a Brenda" continua sendo feito na tela,
-- igual já é feito hoje pra leads).

alter table campaigns enable row level security;
drop policy if exists "Equipe comercial lê campanhas" on campaigns;
create policy "Equipe comercial lê campanhas" on campaigns for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));
drop policy if exists "Equipe comercial gerencia campanhas" on campaigns;
create policy "Equipe comercial gerencia campanhas" on campaigns for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));

alter table commercial_goals enable row level security;
drop policy if exists "Equipe comercial lê metas" on commercial_goals;
create policy "Equipe comercial lê metas" on commercial_goals for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));
drop policy if exists "Equipe comercial gerencia metas" on commercial_goals;
create policy "Equipe comercial gerencia metas" on commercial_goals for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));

alter table commercial_tasks enable row level security;
drop policy if exists "Equipe comercial lê tarefas" on commercial_tasks;
create policy "Equipe comercial lê tarefas" on commercial_tasks for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));
drop policy if exists "Equipe comercial gerencia tarefas" on commercial_tasks;
create policy "Equipe comercial gerencia tarefas" on commercial_tasks for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));

alter table lead_referrals enable row level security;
drop policy if exists "Equipe comercial lê indicações" on lead_referrals;
create policy "Equipe comercial lê indicações" on lead_referrals for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));
drop policy if exists "Equipe comercial gerencia indicações" on lead_referrals;
create policy "Equipe comercial gerencia indicações" on lead_referrals for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('administrativo','professora')));

-- ───────────────────────── 5. Meta "Operação 20 Matrículas" ─────────────────────────
-- Cadastro inicial pedido no documento. Se já existir uma meta com esse
-- nome e período, não duplica.

insert into commercial_goals (name, start_date, end_date, target_enrollments, avg_installment_value, estimated_duration_installments, notes, status)
select 'Operação 20 Matrículas', '2026-12-16', '2027-01-31', 20, 310.00, 12,
  'Meta inicial do módulo de Gestão Comercial. Receita mensal adicional estimada: R$ 6.200. Valor contratual bruto estimado: R$ 74.400 (projeções, não resultados realizados).',
  'ativa'
where not exists (
  select 1 from commercial_goals where name = 'Operação 20 Matrículas' and start_date = '2026-12-16'
);

-- ───────────────────────── 6. Programa "Indique e Ganhe" ─────────────────────────
-- Cadastro da campanha de indicação lançada em 16/12/2026, sem data de
-- encerramento definida (end_date fica em branco de propósito).

insert into campaigns (name, type, start_date, end_date, objective, regulation, status)
select 'Indique e Ganhe', 'indicacao', '2026-12-16', null,
  'Programa de indicação de alunos ativos, sem prazo de encerramento definido.',
  '1. Campanha exclusiva para alunos ativos. 2. A indicação deve ser identificada no início do atendimento comercial. 3. O benefício é liberado após a formalização do contrato e o pagamento da primeira parcela pelo aluno indicado. 4. O aluno indicador recebe 50% de desconto sobre o valor da sua parcela, limitado a R$ 200 por indicação convertida. 5. Sem limite de indicações por aluno. 6. Cada indicação convertida gera um benefício individual. 7. Descontos não são cumulativos na mesma parcela — indicações múltiplas são distribuídas entre parcelas futuras distintas. 8. O benefício não pode ser convertido em dinheiro.',
  'ativa'
where not exists (
  select 1 from campaigns where name = 'Indique e Ganhe' and start_date = '2026-12-16'
);

-- ───────────────────────── 7. Cancelamento de tarefas da agenda ─────────────────────────
-- Cancelar uma tarefa não é a mesma coisa que concluí-la: fica registrada
-- (histórico preservado), só não entra mais nas contagens de pendentes.

alter table commercial_tasks
  add column if not exists cancelled boolean not null default false;

-- ───────────────────────── 8. Notificação push de leads novos / follow-ups ─────────────────────────
-- Suporte pro robô de notificações (scripts/send-notifications.js) avisar o
-- time comercial (Douglas/administrativo e a Brenda) direto no celular —
-- não só quando alguém abre a plataforma.
--
-- Importante: faz o backfill de leads.push_notified_at pros leads que já
-- existem, senão o robô mandaria notificação retroativa de "lead novo" pra
-- toda a base de leads antigos assim que essa coluna aparecer. Só leads
-- cadastrados DEPOIS desta migração entram como "novos" pro robô.

alter table leads
  add column if not exists push_notified_at timestamptz;

update leads
  set push_notified_at = coalesce(push_notified_at, submitted_at, now())
  where push_notified_at is null;

alter table profiles
  add column if not exists last_overdue_followups_push_at timestamptz;
