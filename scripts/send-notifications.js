// Robô de notificações push (OneSignal) do itsbrendacleto.
// Roda periodicamente via GitHub Actions (.github/workflows/notifications.yml).
//
// Lembretes:
//   1. Aula em 1h (aluno)
//   2. Prática — 3 dias sem atividade (aluno)
//   3. Relatório de aula pendente (professora)
//   4. Relatório mensal pendente, a partir do dia 10 (professora)
//   5. Novo relatório mensal publicado (aluno)
//   6. Curtida em post da Comunidade
//   7. Comentário em post da Comunidade
//   8. Nova enquete publicada na Comunidade
//   9. Aniversário de alguém da Comunidade (avisa todo mundo)
//   10. Mensagem recebida no mural de aniversário (avisa o aniversariante)
//   11. Lead novo no formulário "Quero ser aluno" (Douglas/administrativo + Brenda)
//   12. Follow-ups comerciais atrasados, recapitulação 1x por dia (Douglas/administrativo + Brenda)

const SUPABASE_URL = 'https://vbqumpzlxseakvmyvkem.supabase.co';
const ONESIGNAL_APP_ID = '58dbb455-e1d0-4871-9919-bdf37b56aafe';
const SITE_URL = 'https://privclassb.github.io/Itsbrendacleto/';
const PROFESSORA_URL = SITE_URL + 'painel-professora.html';
const COMUNIDADE_URL = SITE_URL + 'comunidade.html';
const COMERCIAL_URL = SITE_URL + 'painel-comercial.html';

const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;
const DRY_RUN = process.env.DRY_RUN === 'true';

if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error('Faltando SUPABASE_SERVICE_ROLE_KEY');
if (!ONESIGNAL_REST_API_KEY) throw new Error('Faltando ONESIGNAL_REST_API_KEY');

const TZ = 'America/Sao_Paulo';

function nowParts() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const parts = {};
  for (const p of fmt.formatToParts(new Date())) parts[p.type] = p.value;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
    day: Number(parts.day),
    year: Number(parts.year),
    month: Number(parts.month)
  };
}

function minutesUntil(dateStr, timeStr, todayStr, nowTimeStr) {
  if (dateStr !== todayStr) return null;
  const [h1, m1] = nowTimeStr.split(':').map(Number);
  const [h2, m2] = timeStr.split(':').map(Number);
  return (h2 * 60 + m2) - (h1 * 60 + m1);
}

function daysBetween(isoA, isoB) {
  return (new Date(isoB) - new Date(isoA)) / 86400000;
}

function dateNDaysBefore(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function sb(path, opts = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      'apikey': SUPABASE_SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': opts.method === 'PATCH' ? 'return=minimal' : 'return=representation',
      ...(opts.headers || {})
    }
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Supabase ${opts.method || 'GET'} ${path} -> ${res.status}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function sendPush(externalIds, heading, content, url) {
  if (!externalIds.length) return;
  const payload = {
    app_id: ONESIGNAL_APP_ID,
    target_channel: 'push',
    include_aliases: { external_id: externalIds },
    headings: { en: heading },
    contents: { en: content },
    url: url || SITE_URL
  };
  if (DRY_RUN) {
    console.log('[DRY_RUN] enviaria push pra', externalIds, '->', heading, '|', content);
    return;
  }
  const res = await fetch('https://api.onesignal.com/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`
    },
    body: JSON.stringify(payload)
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`OneSignal -> ${res.status}: ${body}`);
  // A resposta pode vir com status 200 mesmo quando o OneSignal não aceitou
  // o destinatário (ex.: invalid_aliases) — sem isso, o robô registraria
  // "enviado" pra uma notificação que nunca chegou em lugar nenhum.
  let parsed;
  try { parsed = JSON.parse(body); } catch (e) { parsed = null; }
  if (parsed && parsed.errors) throw new Error(`OneSignal aceitou a requisição mas recusou o envio: ${body}`);
  console.log('push enviado pra', externalIds.length, 'destinatário(s):', heading, '| resposta OneSignal:', body);
}

// ─── 1. Lembrete de aula em 1h (aluno) ──────────────────────────────────
async function classReminders(now) {
  const logs = await sb(
    `class_logs?select=id,student_id,turma_id,class_date,start_time&status=eq.pendente&reminder_sent_at=is.null&class_date=eq.${now.date}`
  );
  const due = logs.filter((l) => {
    const mins = minutesUntil(l.class_date, l.start_time, now.date, now.time);
    return mins !== null && mins > 0 && mins <= 60;
  });
  for (const log of due) {
    let studentIds = [];
    if (log.student_id) {
      studentIds = [log.student_id];
    } else if (log.turma_id) {
      const members = await sb(`profiles?select=id&turma_id=eq.${log.turma_id}`);
      studentIds = members.map((m) => m.id);
    }
    if (studentIds.length) {
      await sendPush(studentIds, 'Aula em 1 hora! 📚', `Sua aula de inglês começa às ${log.start_time.slice(0, 5)}. Até já!`);
    }
    if (!DRY_RUN) {
      await sb(`class_logs?id=eq.${log.id}`, { method: 'PATCH', body: JSON.stringify({ reminder_sent_at: new Date().toISOString() }) });
    }
  }
  return due.length;
}

// ─── 2. Lembrete de prática — 3 dias sem atividade (aluno) ──────────────
async function practiceNudges(now) {
  const students = await sb(`profiles?select=id,created_at,last_practice_nudge_at&role=in.(adulto,kids)`);
  const progress = await sb(`lesson_progress?select=user_id,completed_at&order=completed_at.desc`);
  const lastActivity = {};
  for (const p of progress) {
    if (!lastActivity[p.user_id]) lastActivity[p.user_id] = p.completed_at;
  }
  const nowIso = new Date().toISOString();
  let sent = 0;
  for (const s of students) {
    const reference = lastActivity[s.id] || s.created_at;
    if (!reference) continue;
    if (daysBetween(reference, nowIso) < 3) continue;
    if (s.last_practice_nudge_at && daysBetween(s.last_practice_nudge_at, nowIso) < 3) continue;
    await sendPush([s.id], 'Hora de praticar! 📖', 'Já faz alguns dias que você não pratica inglês por aqui. Que tal um exercício rapidinho hoje?');
    if (!DRY_RUN) {
      await sb(`profiles?id=eq.${s.id}`, { method: 'PATCH', body: JSON.stringify({ last_practice_nudge_at: nowIso }) });
    }
    sent++;
  }
  return sent;
}

// ─── 3. Relatório de aula pendente (professora) ─────────────────────────
const REPORT_LOOKBACK_DAYS = 7;
const MAX_DATES_IN_MESSAGE = 5;

async function classReportReminders(now) {
  const sinceDate = dateNDaysBefore(now.date, REPORT_LOOKBACK_DAYS);
  const logs = await sb(
    `class_logs?select=id,class_date,created_by&status=eq.realizada&report_reminder_sent_at=is.null&class_date=lt.${now.date}&class_date=gte.${sinceDate}`
  );
  if (!logs.length) return 0;
  const ids = logs.map((l) => l.id).join(',');
  const reports = await sb(`reports?select=class_log_id&class_log_id=in.(${ids})`);
  const hasReport = new Set(reports.map((r) => r.class_log_id));
  const missing = logs.filter((l) => !hasReport.has(l.id));
  if (!missing.length) return 0;

  const byTeacher = {};
  for (const l of missing) {
    (byTeacher[l.created_by] = byTeacher[l.created_by] || []).push(l);
  }
  const nowIso = new Date().toISOString();
  for (const [teacherId, teacherLogs] of Object.entries(byTeacher)) {
    const shown = teacherLogs.slice(0, MAX_DATES_IN_MESSAGE).map((l) => l.class_date).join(', ');
    const extra = teacherLogs.length - MAX_DATES_IN_MESSAGE;
    const dates = extra > 0 ? `${shown} e mais ${extra}` : shown;
    const msg = teacherLogs.length === 1
      ? `A aula de ${dates} ainda está sem relatório.`
      : `${teacherLogs.length} aulas ainda estão sem relatório: ${dates}.`;
    await sendPush([teacherId], 'Relatório de aula pendente 📝', msg, PROFESSORA_URL);
    if (!DRY_RUN) {
      const doneIds = teacherLogs.map((l) => l.id).join(',');
      await sb(`class_logs?id=in.(${doneIds})`, { method: 'PATCH', body: JSON.stringify({ report_reminder_sent_at: nowIso }) });
    }
  }
  return missing.length;
}

// ─── 4. Relatório mensal pendente, a partir do dia 10 (professora) ──────
async function monthlyReportReminders(now) {
  if (now.day < 10) return 0;
  const teachers = await sb(`profiles?select=id,last_monthly_report_reminder_at&role=eq.professora`);
  const monthStart = `${now.year}-${String(now.month).padStart(2, '0')}-01`;
  const nowIso = new Date().toISOString();
  let sent = 0;
  for (const t of teachers) {
    if (t.last_monthly_report_reminder_at) {
      const lastDate = t.last_monthly_report_reminder_at.slice(0, 10);
      if (lastDate === now.date) continue; // já avisado hoje
    }
    const reports = await sb(`reports?select=id&created_by=eq.${t.id}&class_log_id=is.null&created_at=gte.${monthStart}`);
    if (reports.length) continue;
    const diasRestantes = Math.max(0, 15 - now.day);
    const msg = diasRestantes > 0
      ? `Faltam ${diasRestantes} dia(s) pra entregar o relatório mensal (até dia 15).`
      : 'O prazo do relatório mensal (dia 15) já passou — não esqueça de preencher!';
    await sendPush([t.id], 'Relatório mensal pendente 🗓️', msg, PROFESSORA_URL);
    if (!DRY_RUN) {
      await sb(`profiles?id=eq.${t.id}`, { method: 'PATCH', body: JSON.stringify({ last_monthly_report_reminder_at: nowIso }) });
    }
    sent++;
  }
  return sent;
}

// ─── 5. Novo relatório mensal publicado (aluno) ─────────────────────────
async function newMonthlyReportNotifications() {
  const reports = await sb(
    `reports?select=id,student_id,title,period&class_log_id=is.null&is_published=eq.true&student_notified_at=is.null`
  );
  if (!reports.length) return 0;
  const nowIso = new Date().toISOString();
  for (const r of reports) {
    const label = r.period || r.title || 'seu relatório mensal';
    await sendPush([r.student_id], 'Novo relatório disponível! 📄', `${label} já está disponível. Dá uma olhada!`);
    if (!DRY_RUN) {
      await sb(`reports?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ student_notified_at: nowIso }) });
    }
  }
  return reports.length;
}

// ─── 6. Curtida em post da Comunidade ────────────────────────────────────
async function likeNotifications() {
  const likes = await sb(`community_likes?select=post_id,user_id&notified_at=is.null`);
  if (!likes.length) return 0;

  const postIds = [...new Set(likes.map((l) => l.post_id))];
  const posts = await sb(`community_posts?select=id,author_id&id=in.(${postIds.join(',')})`);
  const postAuthor = {};
  posts.forEach((p) => { postAuthor[p.id] = p.author_id; });

  const likerIds = [...new Set(likes.map((l) => l.user_id))];
  const likers = await sb(`profiles?select=id,full_name,community_display_name&id=in.(${likerIds.join(',')})`);
  const likerName = {};
  likers.forEach((u) => { likerName[u.id] = u.community_display_name || u.full_name; });

  const byAuthor = {};
  for (const l of likes) {
    const authorId = postAuthor[l.post_id];
    if (authorId && authorId !== l.user_id) (byAuthor[authorId] = byAuthor[authorId] || []).push(l);
  }

  for (const [authorId, authorLikes] of Object.entries(byAuthor)) {
    const msg = authorLikes.length === 1
      ? `${likerName[authorLikes[0].user_id] || 'Alguém'} curtiu seu post na Comunidade!`
      : `${authorLikes.length} pessoas curtiram seu post na Comunidade!`;
    await sendPush([authorId], 'Nova curtida ❤️', msg, COMUNIDADE_URL);
  }

  if (!DRY_RUN) {
    const nowIso = new Date().toISOString();
    for (const l of likes) {
      await sb(`community_likes?post_id=eq.${l.post_id}&user_id=eq.${l.user_id}`, { method: 'PATCH', body: JSON.stringify({ notified_at: nowIso }) });
    }
  }
  return likes.length;
}

// ─── 7. Comentário em post da Comunidade ─────────────────────────────────
async function commentNotifications() {
  const comments = await sb(`community_comments?select=id,post_id,author_id&notified_at=is.null`);
  if (!comments.length) return 0;

  const postIds = [...new Set(comments.map((c) => c.post_id))];
  const posts = await sb(`community_posts?select=id,author_id&id=in.(${postIds.join(',')})`);
  const postAuthor = {};
  posts.forEach((p) => { postAuthor[p.id] = p.author_id; });

  const commenterIds = [...new Set(comments.map((c) => c.author_id))];
  const commenters = await sb(`profiles?select=id,full_name,community_display_name&id=in.(${commenterIds.join(',')})`);
  const commenterName = {};
  commenters.forEach((u) => { commenterName[u.id] = u.community_display_name || u.full_name; });

  const byAuthor = {};
  for (const c of comments) {
    const authorId = postAuthor[c.post_id];
    if (authorId && authorId !== c.author_id) (byAuthor[authorId] = byAuthor[authorId] || []).push(c);
  }

  for (const [authorId, authorComments] of Object.entries(byAuthor)) {
    const msg = authorComments.length === 1
      ? `${commenterName[authorComments[0].author_id] || 'Alguém'} comentou no seu post na Comunidade!`
      : `Seu post na Comunidade recebeu ${authorComments.length} comentários novos!`;
    await sendPush([authorId], 'Novo comentário 💬', msg, COMUNIDADE_URL);
  }

  if (!DRY_RUN) {
    const ids = comments.map((c) => c.id).join(',');
    await sb(`community_comments?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ notified_at: new Date().toISOString() }) });
  }
  return comments.length;
}

// ─── 8. Nova enquete publicada na Comunidade ─────────────────────────────
async function pollNotifications() {
  const polls = await sb(`community_posts?select=id,author_id,poll_question&poll_question=not.is.null&poll_notified_at=is.null`);
  if (!polls.length) return 0;

  const people = await sb(`profiles?select=id&role=in.(adulto,professora)`);
  const allIds = people.map((p) => p.id);

  for (const poll of polls) {
    const targetIds = allIds.filter((id) => id !== poll.author_id);
    if (targetIds.length) {
      await sendPush(targetIds, 'Nova enquete na Comunidade! 📊', `${poll.poll_question} — vote e participe!`, COMUNIDADE_URL);
    }
  }

  if (!DRY_RUN) {
    const ids = polls.map((p) => p.id).join(',');
    await sb(`community_posts?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ poll_notified_at: new Date().toISOString() }) });
  }
  return polls.length;
}

// ─── 8b. Voto em enquete (avisa quem criou a enquete) ────────────────────
async function pollVoteNotifications() {
  const votes = await sb(`community_poll_votes?select=id,post_id,user_id&notified_at=is.null`);
  if (!votes.length) return 0;

  const postIds = [...new Set(votes.map((v) => v.post_id))];
  const posts = await sb(`community_posts?select=id,author_id&id=in.(${postIds.join(',')})`);
  const postAuthor = {};
  posts.forEach((p) => { postAuthor[p.id] = p.author_id; });

  const voterIds = [...new Set(votes.map((v) => v.user_id))];
  const voters = await sb(`profiles?select=id,full_name,community_display_name&id=in.(${voterIds.join(',')})`);
  const voterName = {};
  voters.forEach((u) => { voterName[u.id] = u.community_display_name || u.full_name; });

  const byAuthor = {};
  for (const v of votes) {
    const authorId = postAuthor[v.post_id];
    if (authorId && authorId !== v.user_id) (byAuthor[authorId] = byAuthor[authorId] || []).push(v);
  }

  for (const [authorId, authorVotes] of Object.entries(byAuthor)) {
    const msg = authorVotes.length === 1
      ? `${voterName[authorVotes[0].user_id] || 'Alguém'} votou na sua enquete!`
      : `${authorVotes.length} pessoas votaram na sua enquete!`;
    await sendPush([authorId], 'Novo voto na sua enquete 📊', msg, COMUNIDADE_URL);
  }

  if (!DRY_RUN) {
    const ids = votes.map((v) => v.id).join(',');
    await sb(`community_poll_votes?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ notified_at: new Date().toISOString() }) });
  }
  return votes.length;
}

// ─── 9. Aniversário de alguém da Comunidade (avisa todo mundo) ──────────
async function communityBirthdayNotifications(now) {
  const people = await sb(`profiles?select=id,full_name,community_display_name,birth_date,community_birthday_notified_date&role=in.(adulto,professora)`);
  const birthdayPeople = people.filter((p) => {
    if (!p.birth_date) return false;
    const d = new Date(p.birth_date + 'T00:00:00');
    return (d.getMonth() + 1) === now.month && d.getDate() === now.day;
  });
  if (!birthdayPeople.length) return 0;

  const allIds = people.map((p) => p.id);
  let sent = 0;
  for (const person of birthdayPeople) {
    if (person.community_birthday_notified_date === now.date) continue; // já avisado hoje
    const targetIds = allIds.filter((id) => id !== person.id);
    if (targetIds.length) {
      const personName = person.community_display_name || person.full_name;
      await sendPush(targetIds, 'Aniversário na Comunidade! 🎂', `Hoje é aniversário de ${personName}! Fale inglês — vai lá parabenizar em inglês 🎉`, COMUNIDADE_URL);
    }
    if (!DRY_RUN) {
      await sb(`profiles?id=eq.${person.id}`, { method: 'PATCH', body: JSON.stringify({ community_birthday_notified_date: now.date }) });
    }
    sent++;
  }
  return sent;
}

// ─── 10. Mensagem recebida no mural de aniversário (avisa o aniversariante) ─
async function birthdayMessageNotifications() {
  const messages = await sb(`birthday_messages?select=id,birthday_person_id,author_id&notified_at=is.null`);
  if (!messages.length) return 0;

  const authorIds = [...new Set(messages.map((m) => m.author_id))];
  const authors = await sb(`profiles?select=id,full_name,community_display_name&id=in.(${authorIds.join(',')})`);
  const authorName = {};
  authors.forEach((u) => { authorName[u.id] = u.community_display_name || u.full_name; });

  const byPerson = {};
  for (const m of messages) {
    if (m.birthday_person_id !== m.author_id) (byPerson[m.birthday_person_id] = byPerson[m.birthday_person_id] || []).push(m);
  }

  for (const [personId, personMessages] of Object.entries(byPerson)) {
    const msg = personMessages.length === 1
      ? `${authorName[personMessages[0].author_id] || 'Alguém'} deixou uma mensagem no seu mural de aniversário!`
      : `Seu mural de aniversário recebeu ${personMessages.length} mensagens novas!`;
    await sendPush([personId], 'Mensagem de aniversário! 🎂', msg, COMUNIDADE_URL);
  }

  if (!DRY_RUN) {
    const ids = messages.map((m) => m.id).join(',');
    await sb(`birthday_messages?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ notified_at: new Date().toISOString() }) });
  }
  return messages.length;
}

// ─── Time comercial (Douglas/administrativo + Brenda) ───────────────────
async function commercialTeamIds() {
  const people = await sb(`profiles?select=id,full_name,role&role=in.(administrativo,professora)`);
  return people
    .filter((p) => p.role === 'administrativo' || (p.full_name || '').toLowerCase().includes('brenda'))
    .map((p) => p.id);
}

// ─── 11. Lead novo no formulário "Quero ser aluno" ───────────────────────
async function newLeadPushNotifications() {
  const leads = await sb(`leads?select=id,nome&push_notified_at=is.null&order=submitted_at.asc`);
  if (!leads.length) return 0;
  const targets = await commercialTeamIds();
  if (targets.length) {
    const msg = leads.length === 1
      ? `${leads[0].nome || 'Alguém'} preencheu o formulário "Quero ser aluno". Responda rápido!`
      : `${leads.length} novos leads preencheram o formulário "Quero ser aluno". Responda rápido!`;
    await sendPush(targets, 'Novo lead! 📩', msg, COMERCIAL_URL);
  }
  if (!DRY_RUN) {
    const ids = leads.map((l) => l.id).join(',');
    await sb(`leads?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ push_notified_at: new Date().toISOString() }) });
  }
  return leads.length;
}

// ─── 12. Follow-ups comerciais atrasados — recapitulação 1x por dia ─────
async function overdueFollowupsPushNotifications(now) {
  const nowIsoThreshold = new Date().toISOString();
  const tasks = await sb(`commercial_tasks?select=id&completed=eq.false&cancelled=eq.false&due_at=lt.${nowIsoThreshold}`);
  if (!tasks.length) return 0;
  const people = await sb(`profiles?select=id,full_name,role,last_overdue_followups_push_at&role=in.(administrativo,professora)`);
  const targets = people.filter((p) => p.role === 'administrativo' || (p.full_name || '').toLowerCase().includes('brenda'));
  const nowIso = new Date().toISOString();
  let sent = 0;
  for (const t of targets) {
    if (t.last_overdue_followups_push_at && t.last_overdue_followups_push_at.slice(0, 10) === now.date) continue; // já avisado hoje
    const msg = tasks.length === 1
      ? 'Você tem 1 follow-up comercial atrasado na Agenda comercial.'
      : `Você tem ${tasks.length} follow-ups comerciais atrasados na Agenda comercial.`;
    await sendPush([t.id], 'Follow-ups atrasados 🗓️', msg, COMERCIAL_URL);
    if (!DRY_RUN) {
      await sb(`profiles?id=eq.${t.id}`, { method: 'PATCH', body: JSON.stringify({ last_overdue_followups_push_at: nowIso }) });
    }
    sent++;
  }
  return sent;
}

// ─── Envio de teste avulso (não mexe em nenhum dos lembretes reais) ───
async function checkSubscription(externalId) {
  try {
    const res = await fetch(`https://api.onesignal.com/apps/${ONESIGNAL_APP_ID}/users/by/external_id/${externalId}`, {
      headers: { 'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}` }
    });
    const body = await res.text();
    console.log('Consulta de inscrição no OneSignal (status ' + res.status + '):', body);
  } catch (e) {
    console.log('Não consegui consultar a inscrição:', e.message);
  }
}

async function sendTestPush(email) {
  const rows = await sb(`profiles?select=id,full_name&email=eq.${encodeURIComponent(email)}`);
  if (!rows.length) {
    console.log(`Nenhum perfil encontrado com o e-mail ${email}`);
    return;
  }
  await checkSubscription(rows[0].id);
  const heading = process.env.TEST_HEADING || 'Teste de notificação 🔔';
  const content = process.env.TEST_CONTENT || 'Se você recebeu essa mensagem, as notificações do itsbrendacleto estão funcionando!';
  await sendPush([rows[0].id], heading, content);
  console.log(`Teste enviado pra ${rows[0].full_name || email}`);
}

// ─── Notificação avulsa pra todo mundo (aluno + professora) ─────────────
async function broadcastNotification(heading, content) {
  const people = await sb(`profiles?select=id&role=in.(adulto,professora)`);
  const ids = people.map((p) => p.id);
  await sendPush(ids, heading, content);
  console.log(`Notificação avulsa enviada pra ${ids.length} pessoa(s).`);
}

// ─── Quantas pessoas têm notificação ativada ─────────────────────────────
async function printSubscriptionStats() {
  const res = await fetch(`https://onesignal.com/api/v1/apps/${ONESIGNAL_APP_ID}`, {
    headers: { Authorization: `Basic ${ONESIGNAL_REST_API_KEY}` }
  });
  const body = await res.json();
  const people = await sb(`profiles?select=id&role=in.(adulto,professora)`);
  console.log(`Pessoas cadastradas (alunos + professoras): ${people.length}`);
  console.log(`Inscrições no OneSignal (todas, algumas podem estar quebradas): ${body.players ?? '?'}`);
  console.log(`Inscrições ativas de verdade (recebem notificação): ${body.messageable_players ?? '?'}`);
  console.log('Resposta completa do OneSignal (debug):', JSON.stringify(body));
}

async function main() {
  const testEmail = process.env.TEST_EMAIL;
  if (testEmail) {
    await sendTestPush(testEmail);
    return;
  }

  const broadcastHeading = process.env.BROADCAST_HEADING;
  const broadcastContent = process.env.BROADCAST_CONTENT;
  if (broadcastHeading && broadcastContent) {
    await broadcastNotification(broadcastHeading, broadcastContent);
    return;
  }

  if (process.env.SHOW_STATS === 'true') {
    await printSubscriptionStats();
    return;
  }

  const now = nowParts();
  console.log(`Rodando notificações às ${now.date} ${now.time} (America/Sao_Paulo)${DRY_RUN ? ' [DRY_RUN]' : ''}`);

  const results = {};
  results.classReminders = await classReminders(now);
  results.practiceNudges = await practiceNudges(now);
  results.classReportReminders = await classReportReminders(now);
  results.monthlyReportReminders = await monthlyReportReminders(now);
  results.newMonthlyReportNotifications = await newMonthlyReportNotifications();
  results.likeNotifications = await likeNotifications();
  results.commentNotifications = await commentNotifications();
  results.pollNotifications = await pollNotifications();
  results.pollVoteNotifications = await pollVoteNotifications();
  results.communityBirthdayNotifications = await communityBirthdayNotifications(now);
  results.birthdayMessageNotifications = await birthdayMessageNotifications();
  results.newLeadPushNotifications = await newLeadPushNotifications();
  results.overdueFollowupsPushNotifications = await overdueFollowupsPushNotifications(now);

  console.log('Resumo:', JSON.stringify(results));
}

main().catch((err) => {
  console.error('Erro no robô de notificações:', err);
  process.exit(1);
});
