/* Inglês para Viagens — app (lógica e componentes). O conteúdo fica em /content e pode ser editado sem mexer aqui. */
{
const KEY = 'ipv_state_v1';
const view = document.getElementById('view');
const sheet = document.getElementById('sheet');
const backBtn = document.getElementById('backBtn');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- ícones ---------- */
const P = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
  slow: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/><path d="M2 20h3" />',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
  bed: '<path d="M3 18V8M3 14h18v4M21 18v-6a2 2 0 0 0-2-2h-8v4"/><circle cx="7" cy="11" r="1.5"/>',
  bus: '<rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16M8 17v3M16 17v3"/><circle cx="8" cy="14" r=".5"/><circle cx="16" cy="14" r=".5"/>',
  fork: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v6M7 3v6M17 3c-2 2-2 6 0 8v10"/>',
  bag: '<path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>'
};
const I = (n, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${P[n] || ''}</svg>`;

/* ---------- estado local (sem servidor) ---------- */
const defaults = () => ({ tab: 'study', done: {}, reviews: {}, dayOffset: 0, speed: 'natural', level: 'natural', showPT: false, card: { f: {}, show: {} }, missions: {} });
let S;
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = defaults(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5) + (S.dayOffset || 0); };

/* ---------- conteúdo ---------- */
let C = {};
const T = en => {
  if (!en) return '';
  const t = C.tr[en] || C.tr[en.replace(/’/g, "'")] || C.tr[en.replace(/'/g, '’')];
  if (t) return t;
  if (en.startsWith('Sure. ')) { const r = T(en.slice(6)); return r ? 'Claro. ' + r : ''; }
  return '';
};

/* ---------- áudio: arquivos gerados (quando existirem) ou voz do navegador ---------- */
const Audio_ = {
  voices: [], cur: null, token: 0,
  init() {
    if (!('speechSynthesis' in window)) return;
    const BAD = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox|microsoft anna|microsoft david|microsoft james|microsoft mark|microsoft mike|microsoft paul|microsoft richard|microsoft sam)/i;
    const load = () => {
      const en = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang));
      const good = en.filter(v => !BAD.test(v.name));
      this.voices = good.length ? good : en;
    };
    load(); try { speechSynthesis.onvoiceschanged = load; } catch (e) {}
  },
  voiceFor(speaker) {
    const us = this.voices.filter(v => /en.US/i.test(v.lang));
    const pool = us.length ? us : this.voices;
    if (!pool.length) return null;
    const NICE = /\((enhanced|premium|natural)\)/i;
    const nice = pool.filter(v => NICE.test(v.name));
    const ranked = nice.length ? nice.concat(pool.filter(v => !NICE.test(v.name))) : pool;
    return speaker === 'traveler' ? ranked[0] : (ranked[1] || ranked[0]);
  },
  stop() { this.token++; try { speechSynthesis.cancel(); } catch (e) {} if (this.cur && this.cur.pause) this.cur.pause(); this.cur = null; document.querySelectorAll('.play.playing').forEach(b => b.classList.remove('playing')); },
  // um item: {id} (áudio do manifesto), {text, speaker} ou {pause: ms}
  one(it, speed, done) {
    if (it.pause) { setTimeout(done, it.pause); return; }
    const a = it.id ? C.audio[it.id] : null;
    const text = a ? a.script : it.text, speaker = a ? a.speaker : (it.speaker || 'traveler');
    if ((C.meta.audio_mode || 'tts') === 'files' && it.id && a) {
      const el = new Audio('audio/' + (a.files[speed] || `${it.id}_${speed}.mp3`));
      this.cur = el; el.onended = done; el.onerror = () => this.tts(text, speaker, speed, done);
      el.play().catch(() => this.tts(text, speaker, speed, done));
      return;
    }
    this.tts(text, speaker, speed, done);
  },
  tts(text, speaker, speed, done) {
    if (!('speechSynthesis' in window) || !text) { done && done(); return; }
    const tk = this.token;
    setTimeout(() => {
      if (tk !== this.token) return;
      const u = new SpeechSynthesisUtterance(String(text).replace(/…/g, '...'));
      u.lang = 'en-US'; u.rate = speed === 'slow' ? 0.68 : 0.95; u.pitch = speaker === 'traveler' ? 1.05 : 0.95;
      const v = this.voiceFor(speaker); if (v) u.voice = v;
      let fired = false; const fin = () => { if (!fired) { fired = true; done && done(); } };
      u.onend = fin; u.onerror = fin;
      speechSynthesis.speak(u);
    }, 60);
  },
  playList(list, speed, btn, onStep) {
    this.stop();
    const tk = this.token; list = list.slice(); let k = -1;
    if (btn) btn.classList.add('playing');
    const next = () => {
      if (tk !== this.token) return;
      const it = list.shift(); k++;
      if (!it) { if (btn) btn.classList.remove('playing'); onStep && onStep(-1); return; }
      onStep && onStep(k, it);
      this.one(it, speed || S.speed, () => setTimeout(next, it.pause ? 0 : 300));
    };
    next();
  },
  playId(id, speed, btn) { if (C.audio[id]) this.playList([{ id }], speed, btn); },
  playText(text, speaker, speed, btn) { const id = C.byText[text]; this.playList([id ? { id } : { text, speaker }], speed, btn); }
};

/* ---------- utilidades de curso ---------- */
const MODS = () => Object.keys(C.course.modules).sort((a, b) => a - b);
const allUnits = () => {
  const out = [];
  C.course.foundation.forEach((l, li) => l.units.forEach(u => out.push({ id: u.id, kind: 'f', li, u, title: u.title })));
  MODS().forEach(m => C.course.modules[m].lessons.forEach(l => out.push({ id: l.id, kind: 'm', m, u: l, title: l.title })));
  return out;
};
const findUnit = id => allUnits().find(x => x.id === id);
const isDone = id => !!S.done[id];
const dueReviews = () => Object.entries(S.reviews).filter(([, r]) => r.due <= today()).map(([k]) => k);
const updateBadge = () => { const n = dueReviews().length; const b = document.getElementById('revBadge'); b.hidden = !n; b.textContent = n; };

/* ---------- navegação ---------- */
let stack = [];
const go = (name, params = {}) => { Audio_.stop(); stack.push({ name, params }); render(); };
const back = () => { Audio_.stop(); if (stack.length > 1) stack.pop(); render(); };
const setTab = tab => { S.tab = tab; save(); stack = [{ name: tab, params: {} }]; Audio_.stop(); render(); };

function render() {
  const top = stack[stack.length - 1];
  backBtn.hidden = stack.length < 2;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
  document.getElementById('tabs').hidden = top.name === 'flow';
  const fb = document.querySelector('.flowbar'); if (fb) fb.remove();
  view.innerHTML = Views[top.name](top.params);
  if (Views[top.name + 'After']) Views[top.name + 'After'](top.params);
  updateBadge();
  window.scrollTo(0, 0);
}

/* ---------- componentes reutilizáveis (HTML) ---------- */
const Cmp = {
  play: (text, speaker = 'traveler', cls = '') => `<button class="play ${cls}" data-a="say" data-text="${esc(text)}" data-sp="${speaker}" aria-label="Ouvir">${I('play')}</button>`,
  phrase: (en, o = {}) => `<div class="phrase">
      <div class="txt">${o.tag ? `<div class="tag">${esc(o.tag)}</div>` : ''}<div class="en">${esc(en)}</div>
      <div class="pt" ${S.showPT || o.pt ? '' : 'hidden'} data-pt>${esc(o.ptText || T(en) || 'tradução em revisão')}</div>
      <div class="row" style="gap:14px">
        ${S.showPT || o.pt ? '' : `<button class="mini" data-a="showpt">Ver tradução</button>`}
        ${o.expand ? `<button class="mini" data-a="bigshow" data-text="${esc(en)}">Ampliar</button>` : ''}
      </div></div>
      ${o.id ? playIdBtn(o.id) : Cmp.play(en, o.speaker || 'traveler')}</div>`,
  speedSeg: () => `<div class="seg" role="group" aria-label="Velocidade do áudio">
      <button data-a="speed" data-v="natural" class="${S.speed === 'natural' ? 'on' : ''}">Ritmo normal</button>
      <button data-a="speed" data-v="slow" class="${S.speed === 'slow' ? 'on' : ''}">Devagar</button></div>`,
  levelSeg: () => `<div class="seg" role="group" aria-label="Versão das frases">
      <button data-a="level" data-v="essential" class="${S.level === 'essential' ? 'on' : ''}">Essential</button>
      <button data-a="level" data-v="natural" class="${S.level === 'natural' ? 'on' : ''}">Natural</button></div>`,
  item: (ico, title, sub, end, act, data = '', done = false) => `<button class="item" data-a="${act}" ${data}>
      <span class="ico ${done ? 'done' : ''}">${I(done ? 'check' : ico)}</span>
      <span class="t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span>
      ${end ? `<span class="end">${esc(end)}</span>` : I('chev')}</button>`
};

/* ---------- telas ---------- */
const Views = {};

Views.study = () => {
  const units = allUnits();
  const doneN = units.filter(u => isDone(u.id)).length;
  const next = units.find(u => !isDone(u.id));
  const due = dueReviews().length;
  const f = C.meta.foundation;
  const fDone = C.course.foundation.reduce((n, l) => n + l.units.filter(u => isDone(u.id)).length, 0);
  const fTotal = C.course.foundation.reduce((n, l) => n + l.units.length, 0);
  return `
  <div class="pass">
    <div class="main"><div class="label">SEU CARTÃO DE EMBARQUE · STUDY MODE</div>
      <h2>${doneN} de ${units.length} etapas</h2>
      <div class="bar"><i style="width:${Math.round(doneN / units.length * 100)}%"></i></div>
      <p class="small" style="margin-top:10px;color:var(--sky)">${next ? 'Próxima parada: ' + esc(next.title) : 'Rota completa. Boa viagem!'}</p></div>
    <div class="stub">${I('plane')}<span>${Math.round(doneN / units.length * 100)}%</span></div>
  </div>
  ${next ? `<button class="item" data-a="open" data-id="${next.id}" style="border-color:var(--sky-2);background:var(--sky-bg)">
      <span class="ico" style="background:var(--blue);color:#fff">${I('play')}</span>
      <span class="t"><span class="eyebrow">CONTINUAR</span><b>${esc(next.title)}</b></span>${I('chev')}</button>` : ''}
  ${due ? `<button class="item" data-a="tab" data-tab="review"><span class="ico">${I('refresh')}</span><span class="t"><b>Revisões de hoje</b><span>${due} ${due > 1 ? 'frases esperando' : 'frase esperando'} por você</span></span>${I('chev')}</button>` : ''}
  <section class="stack">
    <h2>${esc(f.title)}</h2><p class="muted small">${esc(f.subtitle)}</p>
    <div class="list">${C.course.foundation.map((l, i) => {
      const d = l.units.filter(u => isDone(u.id)).length;
      return Cmp.item('compass', f.lessons[i] || l.title, l.title, `${d}/${l.units.length}`, 'flesson', `data-li="${i}"`, d === l.units.length);
    }).join('')}</div>
    <p class="muted small">${fDone} de ${fTotal} unidades da base concluídas</p>
  </section>
  <section class="stack">
    <h2>Sua viagem em 8 paradas</h2>
    <div class="list">${MODS().map(m => {
      const mod = C.course.modules[m], meta = C.meta.modules[m];
      const d = mod.lessons.filter(l => isDone(l.id)).length;
      return Cmp.item(meta.icon, `${m}. ${meta.pt}`, mod.title, `${d}/${mod.lessons.length}`, 'module', `data-m="${m}"`, d === mod.lessons.length);
    }).join('')}</div>
  </section>`;
};

Views.flesson = ({ li }) => {
  const l = C.course.foundation[li];
  return `<div class="hero"><span class="eyebrow">MÓDULO 0 · LIÇÃO ${li + 1}</span><h1>${esc(C.meta.foundation.lessons[li] || l.title)}</h1><p class="muted">${esc(l.title)}</p></div>
  <div class="list">${l.units.map((u, i) => Cmp.item('compass', u.title, u.mission, '', 'open', `data-id="${u.id}"`, isDone(u.id))).join('')}</div>`;
};

Views.module = ({ m }) => {
  const mod = C.course.modules[m], meta = C.meta.modules[m];
  return `<div class="hero"><span class="eyebrow">MÓDULO ${m}</span><h1>${esc(meta.pt)}</h1><p class="muted">${esc(mod.title)}</p></div>
  <section class="stack"><h3>Cenas</h3>
    <div class="list">${mod.lessons.map((l, i) => Cmp.item(meta.icon, l.title, l.context, '', 'open', `data-id="${l.id}"`, isDone(l.id))).join('')}</div></section>
  <section class="stack"><h3>Depois das cenas</h3>
    <div class="list">
      ${Cmp.item('eye', 'Vocabulary preview', 'As frases-chave do módulo', '', 'vocab', `data-m="${m}"`)}
      ${Cmp.item('flag', 'Travel Mission', 'Simulação com as situações do módulo', '', 'mission', `data-m="${m}"`, !!S.missions[m])}
      ${Cmp.item('doc', 'Pocket guide', 'Ouvir e dizer, pronto para a viagem', '', 'guide', `data-m="${m}"`)}
    </div></section>`;
};

/* ---------- player de unidades (Study Mode) ---------- */
let F = null; // fluxo ativo

const buildFlow = id => {
  const x = findUnit(id);
  const steps = [];
  if (x.kind === 'm') {
    const l = x.u;
    const tc = l.teaching || {};
    const base = l.activities.find(a => a.type !== 'GuidedRoleplay');
    const rp = l.activities.find(a => a.type === 'GuidedRoleplay');
    const arch = l.architecture || [];
    const lab = (i, d) => arch[i] || d;
    const vocab = (tc.vocabulary && tc.vocabulary.length) ? tc.vocabulary.map(v => ({ text: v.en, pt: v.pt, audio: v.audio }))
      : (l.travel_phrases || []).map(t => ({ text: t }));
    steps.push({ t: 'intro', label: lab(0, 'Your Mission'), eyebrow: `MÓDULO ${x.m} · ${C.meta.modules[x.m].pt.toUpperCase()}`, title: l.title, context: l.context, mission: tc.your_mission || l.mission });
    if (vocab.length) steps.push({ t: 'phrases', label: 'Vocabulary preview', items: vocab, chips: vocab.every(v => v.text.length < 18) });
    steps.push({ t: 'scene', label: lab(1, 'Listen to Scene'), turns: l.dialogue });
    if (base) steps.push({ t: 'act', label: lab(2, 'Decode Conversation'), act: base });
    if (tc.good_to_know || tc.english_around_world) steps.push({ t: 'good', label: 'Good to Know', good: tc.good_to_know, world: tc.english_around_world });
    steps.push({ t: 'toolkit', label: lab(3, 'Build Toolkit'), turns: l.dialogue });
    steps.push({ t: 'speak', label: lab(4, 'Speak Along'), turns: l.dialogue });
    if (rp) steps.push({ t: 'act', label: lab(5, 'Your Turn'), act: rp });
    if (l.beyond) steps.push({ t: 'beyond', label: lab(6, 'Beyond the Script'), b: l.beyond, last: l.dialogue[l.dialogue.length - 1] });
    steps.push({ t: 'wrap', label: lab(7, 'Mission Check'), mission: l.mission, turns: l.dialogue });
    return { id, x, steps, i: 0, ctx: {}, errors: 0, back: { name: 'module', params: { m: x.m } } };
  }
  const u = x.u;
  const ut = u.teaching || {};
  const uvocab = (ut.listen_repeat && ut.listen_repeat.length) ? ut.listen_repeat.map(v => ({ text: v.en, pt: v.pt, audio: v.audio }))
    : (u.vocabulary || []).map(v => ({ text: v.text, audio: v.audio }));
  steps.push({ t: 'intro', label: 'Your Mission', eyebrow: `MÓDULO 0 · ${(C.meta.foundation.lessons[x.li] || '').toUpperCase()}`, title: u.title, context: u.mission, mission: ut.your_mission || 'Ouvir com atenção e usar a informação na hora, como acontece na viagem.' });
  if (uvocab.length) steps.push({ t: 'phrases', label: 'Vocabulary', items: uvocab, chips: uvocab.every(v => v.text.length < 18) });
  if (ut.good_to_know || ut.english_around_world) steps.push({ t: 'good', label: 'Good to Know', good: ut.good_to_know, world: ut.english_around_world });
  if (ut.context_in_action && ut.context_in_action.length) steps.push({ t: 'context', label: 'Context in Action', items: ut.context_in_action.map(v => ({ text: v.en, pt: v.pt, audio: v.audio })) });
  u.activities.forEach(a => steps.push({ t: 'act', label: a.title, act: a }));
  steps.push({ t: 'wrap', label: 'Mission Check', mission: u.mission });
  return { id, x, steps, i: 0, ctx: {}, errors: 0, back: { name: 'flesson', params: { li: x.li } } };
};

const ctx = (init) => { const k = F.i; if (!F.ctx[k]) F.ctx[k] = init(); return F.ctx[k]; };
const playIdBtn = (id, cls = '') => id ? `<button class="play ${cls}" data-a="sayid" data-id="${esc(id)}" aria-label="Ouvir">${I('play')}</button>` : '';

const Steps = {
  intro: s => `<div class="hero"><span class="eyebrow">${esc(s.eyebrow)}</span><h1>${esc(s.title)}</h1>
      <p class="muted">${esc(s.context)}</p></div>
    <div class="mission"><div class="eyebrow">${esc(s.label.toUpperCase())}</div><p style="margin-top:4px">${esc(s.mission)}</p></div>
    <div class="stack"><b>Ritmo do áudio</b>${Cmp.speedSeg()}<p class="small muted">Você pode trocar a qualquer momento.</p></div>`,

  scene: s => {
    const c = ctx(() => ({ show: false }));
    const list = s.turns.flatMap(t => [{ id: t.audio[0], text: t.hear, who: 'them' }, { id: t.audio[2], text: t.natural, who: 'me' }]);
    return `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Ouça a cena</h2><p class="muted small">Ouça a conversa inteira antes de ler. A transcrição fica guardada até você pedir.</p></div>
    <div class="row"><button class="play big" data-a="playscene" aria-label="Ouvir a cena inteira">${I('play')}</button><div style="flex:1">${Cmp.speedSeg()}</div></div>
    <div class="bubbles">${list.map(b => `<div class="bub ${b.who}">
        <div style="flex:1"><div class="who">${b.who === 'me' ? 'Você' : 'Atendente'}</div>
        <div class="en ${c.show ? '' : 'hid'}">${esc(b.text)}</div>
        ${c.show && S.showPT ? `<div class="pt">${esc(T(b.text))}</div>` : ''}</div>
        ${playIdBtn(b.id)}</div>`).join('')}</div>
    <div class="row" style="gap:16px"><button class="mini" data-a="transcript">${c.show ? 'Esconder transcrição' : 'Mostrar transcrição'}</button>
      ${c.show ? `<button class="mini" data-a="togglept">${S.showPT ? 'Esconder tradução' : 'Ver tradução'}</button>` : ''}</div>`;
  },

  toolkit: s => `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Monte seu kit de frases</h2><p class="muted small">Para cada fala, duas formas de responder. A Essential resolve; a Natural soa mais fluente. Ouça e repita em voz alta.</p></div>
    ${Cmp.speedSeg()}
    ${s.turns.map(t => `<div class="card stack">
      <div class="row"><div style="flex:1"><div class="eyebrow">VOCÊ OUVE</div><div style="font-weight:600">${esc(t.hear)}</div></div>${playIdBtn(t.audio[0])}</div>
      ${Cmp.phrase(t.essential, { tag: 'Essential', id: t.audio[1] })}
      ${Cmp.phrase(t.natural, { tag: 'Natural', id: t.audio[2] })}</div>`).join('')}`,

  speak: s => {
    const c = ctx(() => ({ cur: -1, ver: 'natural' }));
    return `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Fale junto</h2><p class="muted small">O áudio toca a pergunta e a resposta e faz uma pausa para você repetir a resposta em voz alta.</p></div>
    ${Cmp.speedSeg()}
    <div class="seg" role="group" aria-label="Versão"><button data-a="spver" data-v="essential" class="${c.ver === 'essential' ? 'on' : ''}">Essential</button><button data-a="spver" data-v="natural" class="${c.ver === 'natural' ? 'on' : ''}">Natural</button></div>
    <button class="btn block" data-a="speakall">${I('mic')} Começar a repetição</button>
    <div class="list">${s.turns.map((t, k) => `<div class="phrase" id="sp${k}" style="${c.cur === k ? 'border-color:var(--blue);background:var(--sky-bg)' : ''}">
      <div class="txt"><div class="tag">${esc(t.hear)}</div><div class="en">${esc(c.ver === 'natural' ? t.natural : t.essential)}</div></div>
      ${playIdBtn(c.ver === 'natural' ? t.audio[2] : t.audio[1])}</div>`).join('')}</div>`;
  },

  phrases: s => `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Vocabulary</h2><p class="muted small">Ouça e repita em voz alta antes de praticar.</p></div>
    ${Cmp.speedSeg()}
    ${s.chips ? `<div class="row" style="flex-wrap:wrap;gap:8px">${s.items.map(v => `<button class="chip" data-a="sayid" data-id="${esc(v.audio)}">${I('play', 'style="width:14px;height:14px"')}${esc(v.text)}</button>`).join('')}</div>`
      : `<div class="list">${s.items.map(v => Cmp.phrase(v.text, { id: v.audio, ptText: v.pt, expand: true })).join('')}</div>`}`,

  good: s => `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Good to Know</h2></div>
    ${s.good ? `<div class="card stack"><b>💡 Dica</b><p>${esc(s.good)}</p></div>` : ''}
    ${s.world ? `<div class="card stack"><b>🌍 English Around the World</b><p>${esc(s.world)}</p><p class="small muted">Sotaques diferentes, mesma mensagem — o objetivo é entender, não copiar um sotaque específico.</p></div>` : ''}`,

  context: s => `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>Context in Action</h2><p class="muted small">Veja o vocabulário em frases reais antes de praticar.</p></div>
    ${Cmp.speedSeg()}
    <div class="list">${s.items.map(v => Cmp.phrase(v.text, { id: v.audio, ptText: v.pt, expand: true })).join('')}</div>`,

  act: s => {
    const M = App.Mech[s.act.type];
    const c = ctx(() => ({ i: 0, s: {} }));
    if (!M) return `<div class="fb no">Atividade "${esc(s.act.type)}" ainda sem componente.</div>`;
    return `<div class="stack" style="gap:2px" data-act="${esc(s.act.title)}"><span class="eyebrow">${esc((s.label || '').toUpperCase())}</span></div>` + M.render(s, c);
  },

  beyond: s => {
    const c = ctx(() => ({ revealed: false }));
    return `<div class="stack"><span class="eyebrow">${esc(s.label.toUpperCase())}</span><h2>E se a conversa sair do roteiro?</h2>
      <p class="muted small">Na vida real a pessoa pode pedir para você repetir. Responda em voz alta antes de ver o modelo.</p></div>
      <div class="bubbles">
        <div class="bub me"><div style="flex:1"><div class="who">Você</div><div class="en">${esc(s.last.natural)}</div></div>${playIdBtn(s.last.audio[2])}</div>
        <div class="bub them"><div style="flex:1"><div class="who">Atendente</div><div class="en">${esc(s.b.hear)}</div></div>${playIdBtn(s.b.audio)}</div>
        ${c.revealed ? `<div class="bub me"><div style="flex:1"><div class="who">Modelo</div><div class="en">${esc(s.b.natural)}</div><div class="pt">${esc(T(s.b.natural))}</div></div>${Cmp.play(s.b.natural)}</div>` : ''}
      </div>
      ${c.revealed ? '' : `<button class="btn block" data-a="revealb">Já respondi, ver modelo</button>`}`;
  },

  wrap: s => {
    const x = F.x;
    return `<div class="hero" style="text-align:center;align-items:center"><span class="eyebrow">${esc(s.label.toUpperCase())}</span>
      <span style="width:64px;height:64px;border-radius:50%;background:var(--blue);color:#fff;display:grid;place-items:center">${I('check', 'style="width:30px;height:30px"')}</span>
      <h1>${esc(x.title)}</h1><p class="muted">${esc(s.mission)}</p></div>
      ${s.turns ? `<div class="card stack"><b>Você consegue responder sem olhar?</b>${s.turns.map(t => `<div class="row small"><span style="flex:1">${esc(t.hear)}</span>${playIdBtn(t.audio[0])}</div>`).join('')}</div>` : ''}
      <div class="card stack"><b>Como foi?</b><p class="small muted">Sua resposta ajusta quando estas frases voltam na revisão. Não é nota.</p>
      <div class="grid2"><button class="btn ghost" data-a="finish" data-v="hard">Ainda difícil</button><button class="btn" data-a="finish" data-v="good">Missão cumprida</button></div></div>
      ${F.errors ? `<p class="note">Você pediu apoio ou errou ${F.errors} ${F.errors > 1 ? 'vezes' : 'vez'} nesta etapa. As frases voltam na revisão antes, para fixar.</p>` : ''}`;
  }
};

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').trim();
const checkAnswer = (user, ans) => {
  const u = norm(user), a = norm(ans);
  if (!u) return false;
  if (/@/.test(a)) return u.replace(/\s/g, '') === a;
  const strip = x => x.replace(/[^a-z0-9]/g, '');
  if (strip(u) === strip(a)) return true;
  const tm = a.match(/^(\d{1,2}):(\d{2})$/);
  if (tm) {
    const um = u.match(/(\d{1,2})\s*[:h.]?\s*(\d{2})?\s*(am|pm)?/);
    if (!um) return false;
    let h = +um[1], mi = +(um[2] || 0); const ap = um[3];
    if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
    const target = +tm[1] * 60 + +tm[2];
    return h * 60 + mi === target || (!ap && (h + 12) * 60 + mi === target);
  }
  const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
  const md = a.match(/^([a-z]+) (\d{1,2})$/);
  if (md && MONTHS.includes(md[1])) {
    const mo = MONTHS.indexOf(md[1]) + 1, d = +md[2];
    const w = MONTHS.findIndex(m => u.includes(m.slice(0, 3)));
    const nums = (u.match(/\d+/g) || []).map(Number);
    if (w >= 0) return w + 1 === mo && nums.includes(d);
    return nums.length >= 2 && ((nums[0] === d && nums[1] === mo) || (nums[0] === mo && nums[1] === d));
  }
  const num = x => parseFloat(x.replace(/[$€£\s]/g, '').replace(',', '.'));
  if (/^[\d.]+$/.test(a) && !isNaN(num(u))) return Math.abs(num(u) - parseFloat(a)) < 0.001;
  return false;
};

Views.flow = () => {
  const s = F.steps[F.i];
  const html = `<div class="steps" aria-label="Etapa ${F.i + 1} de ${F.steps.length}">${F.steps.map((_, i) => `<i class="${i <= F.i ? 'on' : ''}"></i>`).join('')}</div>` + Steps[s.t](s);
  return html;
};
Views.flowAfter = () => {
  const s = F.steps[F.i];
  if (s.t === 'wrap') return;
  const bar = document.createElement('div'); bar.className = 'flowbar';
  bar.innerHTML = `${F.i > 0 ? `<button class="btn ghost" data-a="fprev">Voltar</button>` : ''}<button class="btn" data-a="fnext">${F.i === F.steps.length - 2 ? 'Concluir' : 'Continuar'}</button>`;
  document.body.appendChild(bar);
};

const openUnit = id => { F = buildFlow(id); stack.push({ name: 'flow', params: {} }); Audio_.stop(); render(); };

const finishUnit = feel => {
  const t = today(), id = F.id;
  S.done[id] = Date.now();
  C.reviews.filter(r => r.unit === id).forEach(r => {
    const k = id + '|' + r.prompt;
    if (!S.reviews[k] || feel === 'hard' || F.errors) S.reviews[k] = { stage: 0, due: t + ((feel === 'hard' || F.errors) ? 0 : C.meta.review_days[0]) };
  });
  save();
  stack.pop();
  if (stack[stack.length - 1].name !== F.back.name) stack.push(F.back);
  F = null;
  render();
  toast('Etapa salva no seu progresso.');
};

/* ---------- missão e guia do módulo ---------- */
Views.mission = ({ m }) => {
  const mod = C.course.modules[m];
  const st = Views._ms || (Views._ms = {});
  if (st.m !== m) Object.assign(st, { m, i: 0, revealed: false, log: [] });
  const turns = mod.travel_mission;
  const t = turns[st.i];
  if (!t) return `<div class="hero" style="text-align:center;align-items:center"><span class="eyebrow">TRAVEL MISSION</span><h1>Missão cumprida</h1>
      <p class="muted">Você passou por ${turns.length} situações de ${esc(C.meta.modules[m].pt)} seguidas, como numa viagem de verdade.</p></div>
      <button class="btn block" data-a="missiondone" data-m="${m}">Voltar ao módulo</button>
      <button class="btn ghost block" data-a="missionagain">Fazer de novo</button>`;
  return `<div class="stack"><span class="eyebrow">TRAVEL MISSION · ${st.i + 1} DE ${turns.length}</span><h2>${esc(C.meta.modules[m].pt)}</h2>
    <p class="muted small">Uma conversa seguida, sem pausa para estudar. Ouça, responda em voz alta e só depois veja o modelo.</p></div>
    ${Cmp.speedSeg()}
    <div class="bubbles">
      ${st.log.map(l => `<div class="bub them" style="opacity:.6"><div class="en">${esc(l.hear)}</div></div><div class="bub me" style="opacity:.6"><div class="en">${esc(l.natural)}</div></div>`).join('')}
      <div class="bub them"><div style="flex:1"><div class="who">Atendente</div><div class="en">${esc(t.hear)}</div></div>${Cmp.play(t.hear, 'interlocutor')}</div>
      ${st.revealed ? `<div class="bub me"><div style="flex:1"><div class="who">Modelo</div><div class="en">${esc(t.natural)}</div><div class="pt">Essential: ${esc(t.essential)}</div></div>${Cmp.play(t.natural)}</div>` :
      `<div class="bub me" style="opacity:.75"><div class="row" style="gap:8px">${I('mic')}<span>Sua vez</span></div></div>`}
    </div>
    ${st.revealed ? `<button class="btn block" data-a="mnext">Seguir a conversa</button>` : `<button class="btn block" data-a="mreveal">Já respondi, ver modelo</button>`}`;
};
Views.missionAfter = () => { const st = Views._ms; const t = C.course.modules[st.m].travel_mission[st.i]; if (t && !st.revealed) Audio_.playText(t.hear, 'interlocutor', S.speed, document.querySelector('.bub.them:last-of-type .play')); };

Views.vocab = ({ m }) => `<div class="hero"><span class="eyebrow">VOCABULARY PREVIEW · MÓDULO ${m}</span><h1>${esc(C.meta.modules[m].pt)}</h1><p class="muted small">Ouça e repita. A tradução aparece quando você pedir.</p></div>
  ${Cmp.speedSeg()}<div class="list">${(C.course.modules[m].vocabulary_preview || []).map(v => Cmp.phrase(v.text, { id: v.audio })).join('')}</div>`;

Views.guide = ({ m }) => {
  const mod = C.course.modules[m];
  return `<div class="hero"><span class="eyebrow">POCKET GUIDE · MÓDULO ${m}</span><h1>${esc(C.meta.modules[m].pt)}</h1>
    <p class="muted small">O que você ouve e o que pode responder. Abra no Travel Mode durante a viagem.</p></div>
    ${Cmp.speedSeg()}
    <div class="list">${mod.pocket_guide.map(g => `<div class="card stack" style="gap:8px">
      <div class="row"><div style="flex:1"><div class="eyebrow">VOCÊ OUVE</div><div>${esc(g.hear)}</div></div>${Cmp.play(g.hear, 'interlocutor')}</div>
      ${Cmp.phrase(g.say, { tag: 'Você diz', expand: true })}</div>`).join('')}</div>
    <div class="grid2 noprint"><button class="btn ghost" data-a="copyguide" data-m="${m}">Copiar texto</button><button class="btn" data-a="print">Salvar em PDF</button></div>`;
};

/* ---------- revisões ---------- */
Views.review = () => {
  const due = dueReviews();
  const total = Object.keys(S.reviews).length;
  const st = Views._rv || (Views._rv = { k: null, shown: false });
  if (!due.length) return `<div class="hero"><span class="eyebrow">REVISÕES ESPAÇADAS</span><h1>Tudo em dia</h1>
    <p class="muted">${total ? `Você tem ${total} frases no ciclo de revisão. A próxima aparece em ${Math.max(1, Math.min(...Object.values(S.reviews).map(r => r.due)) - today())} dia(s).` : 'Conclua uma etapa no Study Mode e as frases dela entram aqui, voltando nos dias 1, 3, 7, 14 e 30.'}</p></div>
    <p class="note">Errou ou pediu ajuda numa etapa? As frases dela voltam antes. Para testar o ciclo, use os ajustes de teste (engrenagem) e avance os dias.</p>`;
  if (!st.k || !due.includes(st.k)) { st.k = due[0]; st.shown = false; st.help = false; }
  const r = S.reviews[st.k]; const [unit, prompt] = st.k.split('|');
  const item = C.reviews.find(x => x.unit === unit && x.prompt === prompt) || { prompt, answer: '' };
  const u = findUnit(unit);
  return `<div class="stack"><span class="eyebrow">REVISÃO · FALTAM ${due.length}</span><h2>O que você responde?</h2>
    <p class="muted small">${esc(u ? u.title : '')}</p></div>
    ${Cmp.speedSeg()}
    <div class="card stack" style="align-items:center;text-align:center;padding:24px">
      <button class="play big" data-a="say" data-text="${esc(item.prompt)}" data-sp="interlocutor" aria-label="Ouvir">${I('play')}</button>
      ${st.shown || st.help ? `<div style="font-size:20px;font-weight:600">${esc(item.prompt)}</div>` : `<p class="small muted">Ouça a pessoa. O texto fica escondido até você tentar.</p><button class="mini" data-a="rhelp">Mostrar o texto (apoio)</button>`}
      ${st.shown ? `<div class="fb info" style="width:100%"><b>${esc(item.answer)}</b><br><span class="small">${esc(T(item.answer))}</span></div>${Cmp.play(item.answer)}` : '<p class="small muted">Responda em voz alta, depois confira.</p>'}
    </div>
    ${st.shown ? `<div class="grid2"><button class="btn ghost" data-a="rate" data-v="again">Precisei de ajuda</button><button class="btn" data-a="rate" data-v="good">Lembrei</button></div>
      <p class="small muted">Etapa ${r.stage + 1} de ${C.meta.review_days.length} do ciclo.</p>` : `<button class="btn block" data-a="rshow">Ver resposta</button>`}`;
};
const rate = v => {
  const st = Views._rv, r = S.reviews[st.k], days = C.meta.review_days;
  if (v === 'good') { r.stage++; r.due = today() + (r.stage < days.length ? days[r.stage] - days[r.stage - 1] : 60); }
  else { r.stage = 0; r.due = today() + days[0]; }
  st.k = null; save(); render();
};

/* ---------- Travel Mode ---------- */
Views.travel = () => {
  const st = Views._tv || (Views._tv = { q: '' });
  return `<div class="hero"><span class="eyebrow">TRAVEL MODE</span><h1>Precisa falar agora?</h1>
    <p class="muted small">Busque em português ou inglês, ouça devagar e amplie a frase para mostrar a alguém.</p>
    <label class="search">${I('search')}<input id="q" type="search" placeholder="Ex.: toalha, atraso, conta, lost" value="${esc(st.q)}" aria-label="Buscar frase"></label></div>
    ${Cmp.speedSeg()}
    <div id="results"></div>
    <section class="stack" id="bysit"><h2>Por situação</h2>
      <div class="list">${MODS().map(m => Cmp.item(C.meta.modules[m].icon, C.meta.modules[m].pt, `${C.course.modules[m].pocket_guide.length} frases`, '', 'tsit', `data-m="${m}"`)).join('')}
      ${Cmp.item('life', 'Survival English', 'Ajuda, compreensão, confirmação', '', 'survival')}</div></section>`;
};
Views.travelAfter = () => {
  const q = document.getElementById('q');
  const run = () => {
    Views._tv.q = q.value;
    const t = norm(q.value), out = document.getElementById('results');
    document.getElementById('bysit').hidden = !!t;
    if (!t) { out.innerHTML = ''; return; }
    const res = C.index.filter(e => e.k.includes(t)).slice(0, 30);
    out.innerHTML = res.length ? `<div class="list">${res.map(e => Cmp.phrase(e.say, { tag: e.where, expand: true, pt: true })).join('')}</div>` : '<p class="muted">Nada encontrado. Tente outra palavra.</p>';
  };
  q.addEventListener('input', run); run();
};
Views.tsit = ({ m }) => {
  const mod = C.course.modules[m];
  return `<div class="hero"><span class="eyebrow">TRAVEL MODE</span><h1>${esc(C.meta.modules[m].pt)}</h1></div>
    ${Cmp.speedSeg()}
    ${mod.lessons.map(l => `<section class="stack"><h3>${esc(l.title)}</h3>
      ${l.dialogue.map(t => `<div class="card stack" style="gap:8px"><div class="row"><div style="flex:1"><div class="eyebrow">VOCÊ OUVE</div><div>${esc(t.hear)}</div><div class="small muted">${esc(T(t.hear))}</div></div>${Cmp.play(t.hear, 'interlocutor')}</div>
        ${Cmp.phrase(t.natural, { tag: 'Você diz', expand: true, pt: true })}</div>`).join('')}</section>`).join('')}
    <button class="btn ghost block" data-a="open_guide" data-m="${m}">Ver pocket guide para salvar</button>`;
};

/* ---------- Cards ---------- */
const FIELDS = [
  ['name', 'Full name', 'Nome completo', 'Julia Silva'], ['dob', 'Date of birth', 'Data de nascimento', 'May 10, 1994'],
  ['nat', 'Nationality', 'Nacionalidade', 'Brazilian'], ['job', 'Occupation', 'Ocupação', 'Teacher'],
  ['home', 'Home address', 'Endereço residencial', '123 Example St, São Paulo, Brazil'], ['phone', 'Phone', 'Telefone', '+1 202-555-0148'],
  ['email', 'E-mail', 'E-mail', 'julia.silva@example.com'], ['stay', 'Accommodation', 'Hospedagem', 'Maple Garden Hotel'],
  ['stayaddr', 'Accommodation address', 'Endereço da hospedagem', '45 Example Ave, New York, NY'], ['emerg', 'Emergency contact', 'Contato de emergência', 'Daniel Santos · +1 202-555-0148']
];
Views.cards = () => `<div class="hero"><span class="eyebrow">CARDS</span><h1>Para levar na viagem</h1><p class="muted small">Ficam salvos só neste aparelho. Nada é enviado para a plataforma.</p></div>
  <div class="list">${Cmp.item('card', 'My Travel Card', 'Seus dados de viagem em inglês, para mostrar quando precisar', '', 'tcard')}
  ${Cmp.item('life', 'Survival English Card', 'Frases para pedir ajuda, entender e confirmar', '', 'survival')}</div>`;

Views.tcard = () => {
  const st = Views._tc || (Views._tc = { edit: !Object.values(S.card.f).some(Boolean) });
  const f = S.card.f, show = S.card.show;
  const visible = FIELDS.filter(([k]) => f[k] && show[k] !== false);
  if (st.edit) return `<div class="stack"><span class="eyebrow">MY TRAVEL CARD</span><h2>Seus dados de viagem</h2>
    <p class="muted small">Todos os campos são opcionais. Os exemplos são fictícios. Marque o que deve aparecer no cartão.</p></div>
    <form class="stack" data-f="tcard">${FIELDS.map(([k, en, pt, ex]) => `<div class="stack" style="gap:4px">
      <label class="field">${esc(pt)} <span class="muted small" style="font-weight:400">${esc(en)}</span><input name="${k}" value="${esc(f[k] || '')}" placeholder="${esc(ex)}" autocomplete="off"></label>
      <label class="check"><input type="checkbox" name="show_${k}" ${show[k] === false ? '' : 'checked'}> Mostrar no cartão</label></div>`).join('')}
      <button class="btn block" type="submit">Salvar cartão</button></form>
    <p class="note">Nunca coloque senhas, números de cartão ou de documentos aqui.</p>`;
  return `<div class="stack"><span class="eyebrow">MY TRAVEL CARD</span><h2>Pronto para mostrar</h2></div>
    <div class="tcard" id="tcardView"><div class="head"><b>My Travel Card</b>${I('plane')}</div>
      ${visible.length ? `<dl>${visible.map(([k, en]) => `<dt>${esc(en)}</dt><dd>${esc(f[k])}</dd>`).join('')}</dl>` : '<p style="padding:16px" class="muted">Nenhum campo marcado para aparecer.</p>'}</div>
    <div class="grid2"><button class="btn ghost" data-a="tcedit">Editar</button><button class="btn" data-a="tcimg">Salvar imagem</button></div>
    <div class="grid2"><button class="btn ghost" data-a="print">Salvar em PDF</button><button class="btn ghost" data-a="tcdel" style="color:var(--no);border-color:var(--no)">Apagar dados</button></div>`;
};

Views.survival = () => {
  const st = Views._sv || (Views._sv = { q: '' });
  const q = norm(st.q);
  const cats = C.survival.categories.map(c => ({ ...c, items: c.items.filter(i => !q || norm(i.text + ' ' + T(i.text)).includes(q)) })).filter(c => c.items.length);
  return `<div class="hero"><span class="eyebrow">SURVIVAL ENGLISH CARD</span><h1>Quando o inglês travar</h1>
    <label class="search">${I('search')}<input id="sq" type="search" placeholder="Buscar: repetir, devagar, mapa…" value="${esc(st.q)}" aria-label="Buscar no Survival Card"></label></div>
    ${Cmp.speedSeg()}
    ${cats.map(c => `<section class="stack"><h3>${esc(c.title)}</h3><div class="list">${c.items.map(i => Cmp.phrase(i.text, { expand: true, pt: true })).join('')}</div></section>`).join('') || '<p class="muted">Nada encontrado.</p>'}
    <div class="grid2 noprint"><button class="btn ghost" data-a="copysurv">Copiar texto</button><button class="btn" data-a="print">Salvar em PDF</button></div>`;
};
Views.survivalAfter = () => {
  const q = document.getElementById('sq');
  let tm;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => {
    Views._sv.q = q.value; render();
    const n = document.getElementById('sq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length);
  }, 250); });
};

/* ---------- ajustes de teste ---------- */
const openSheet = html => { sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${html}</div>`; sheet.hidden = false; };
const closeSheet = () => { sheet.hidden = true; sheet.innerHTML = ''; };
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
const toast = msg => { const t = document.createElement('div'); t.className = 'fb info'; t.style.cssText = 'position:fixed;left:16px;right:16px;bottom:84px;max-width:528px;margin:0 auto;z-index:30;box-shadow:var(--shadow)'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); };

const settingsHTML = () => `<h2>Ajustes</h2>
  <div class="stack"><b>Ritmo do áudio</b>${Cmp.speedSeg()}</div>
  <div class="stack"><b>Traduções</b><button class="btn ghost block" data-a="togglept2">${S.showPT ? 'Esconder traduções automáticas' : 'Mostrar traduções sempre'}</button></div>
  <details class="card"><summary style="font-weight:600;cursor:pointer">Ferramentas de avaliação</summary>
    <div class="stack" style="margin-top:12px"><p class="small muted">Para validar o ciclo de revisões sem esperar. Dia no app: ${S.dayOffset ? '+' + S.dayOffset : 'hoje'}.</p>
    <button class="btn soft block" data-a="adv" data-v="1">Avançar 1 dia</button>
    <button class="btn soft block" data-a="adv" data-v="7">Avançar 7 dias</button>
    <button class="btn ghost block" data-a="adv" data-v="0">Voltar para hoje</button>
    <button class="btn ghost block" data-a="reset" style="color:var(--no);border-color:var(--no)">Apagar todo o progresso</button></div></details>
  <button class="btn block" data-a="close">Fechar</button>`;

/* ---------- ações (um único ouvinte de cliques) ---------- */
const A = {
  tab: el => setTab(el.dataset.tab),
  open: el => openUnit(el.dataset.id),
  flesson: el => go('flesson', { li: +el.dataset.li }),
  module: el => go('module', { m: el.dataset.m }),
  mission: el => { Views._ms = null; go('mission', { m: el.dataset.m }); },
  guide: el => go('guide', { m: el.dataset.m }),
  vocab: el => go('vocab', { m: el.dataset.m }),
  open_guide: el => go('guide', { m: el.dataset.m }),
  tsit: el => go('tsit', { m: el.dataset.m }),
  survival: () => go('survival'),
  tcard: () => go('tcard'),
  say: el => Audio_.playText(el.dataset.text, el.dataset.sp, S.speed, el),
  sayid: el => Audio_.playId(el.dataset.id, S.speed, el),
  speed: el => { S.speed = el.dataset.v; save(); el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); },
  level: el => { S.level = el.dataset.v; save(); render(); },
  showpt: el => { const p = el.closest('.phrase').querySelector('[data-pt]'); p.hidden = false; el.remove(); },
  togglept: () => { S.showPT = !S.showPT; save(); render(); },
  bigshow: el => openSheet(`<div class="big-show"><div class="en">${esc(el.dataset.text)}</div><div class="pt">${esc(T(el.dataset.text))}</div>
      <div class="row" style="justify-content:center">${Cmp.play(el.dataset.text, 'traveler', 'big')}</div></div>
      <p class="small muted" style="text-align:center">Mostre a tela para a pessoa ou toque para ouvir.</p><button class="btn block" data-a="close">Fechar</button>`),
  close: () => { Audio_.stop(); closeSheet(); },
  settings: () => openSheet(settingsHTML()),
  togglept2: () => { S.showPT = !S.showPT; save(); openSheet(settingsHTML()); render(); },
  adv: el => { const v = +el.dataset.v; S.dayOffset = v ? (S.dayOffset || 0) + v : 0; save(); openSheet(settingsHTML()); render(); },
  reset: () => openSheet(`<h2>Apagar todo o progresso?</h2><p class="muted">Etapas, revisões e o Travel Card deste aparelho serão apagados.</p>
      <div class="grid2"><button class="btn ghost" data-a="close">Cancelar</button><button class="btn" data-a="resetok" style="background:var(--no);border-color:var(--no)">Apagar</button></div>`),
  resetok: () => { S = defaults(); save(); closeSheet(); setTab('study'); },
  // fluxo
  fnext: () => { Audio_.stop(); if (F.i < F.steps.length - 1) F.i++; render(); },
  fprev: () => { Audio_.stop(); if (F.i > 0) F.i--; render(); },
  playscene: el => { const st = F.steps[F.i]; Audio_.playList(st.turns.flatMap(t => [{ id: t.audio[0] }, { id: t.audio[2] }]), S.speed, el); },
  transcript: () => { const c = F.ctx[F.i]; c.show = !c.show; render(); },
  spver: el => { F.ctx[F.i].ver = el.dataset.v; render(); },
  speakall: el => {
    const st = F.steps[F.i], c = F.ctx[F.i];
    const list = st.turns.flatMap(t => { const id = c.ver === 'natural' ? t.audio[2] : t.audio[1]; const words = (C.audio[id] ? C.audio[id].script : '').split(' ').length;
      return [{ id: t.audio[0] }, { id }, { pause: 1200 + words * (S.speed === 'slow' ? 650 : 450) }]; });
    Audio_.playList(list, S.speed, null, (k) => { document.querySelectorAll('[id^=sp]').forEach(e => e.style.cssText = ''); if (k >= 0) { const e = document.getElementById('sp' + Math.floor(k / 3)); if (e) { e.style.cssText = 'border-color:var(--blue);background:var(--sky-bg)'; if (k % 3 === 2) e.querySelector('.tag').textContent = 'Sua vez: repita em voz alta'; } } });
  },
  m: el => { const st = F.steps[F.i], c = F.ctx[F.i], M = App.Mech[st.act.type]; const op = el.dataset.op;
    if (op === 'next') { c.i++; render(); return; }
    if (op === 'support') { const x = App.cur(c); x.help = true; App.help(); render(); return; }
    if (op === 'reveal') { const x = App.cur(c); x.shown = true; App.help(); if (M.onReveal) M.onReveal(st, c, x); render(); return; }
    if (M.on && M.on[op] && M.on[op](el, st, c) !== false) render(); },
  revealb: () => { F.ctx[F.i].revealed = true; render(); },
  finish: el => finishUnit(el.dataset.v),
  // missão
  mreveal: () => { const st = Views._ms; st.revealed = true; render(); Audio_.playText(C.course.modules[st.m].travel_mission[st.i].natural, 'traveler', S.speed); },
  mnext: () => { const st = Views._ms; st.log.push(C.course.modules[st.m].travel_mission[st.i]); st.log = st.log.slice(-2); st.i++; st.revealed = false; render(); },
  missiondone: el => { S.missions[el.dataset.m] = Date.now(); save(); back(); },
  missionagain: () => { const st = Views._ms; st.i = 0; st.revealed = false; st.log = []; render(); },
  // revisão
  rshow: () => { Views._rv.shown = true; render(); },
  rhelp: () => { Views._rv.help = true; render(); },
  rate: el => rate(el.dataset.v),
  // cards
  tcedit: () => { Views._tc.edit = true; render(); },
  tcdel: () => openSheet(`<h2>Apagar os dados do cartão?</h2><p class="muted">Os dados saem deste aparelho e não podem ser recuperados.</p>
      <div class="grid2"><button class="btn ghost" data-a="close">Cancelar</button><button class="btn" data-a="tcdelok" style="background:var(--no);border-color:var(--no)">Apagar</button></div>`),
  tcdelok: () => { S.card = { f: {}, show: {} }; save(); closeSheet(); Views._tc = { edit: true }; render(); },
  tcimg: () => cardImage(),
  print: () => { try { window.print(); } catch (e) {} setTimeout(() => toast('Se a janela de impressão não abrir, use o menu do navegador: Compartilhar ou Imprimir.'), 400); },
  copyguide: el => copyText(C.course.modules[el.dataset.m].pocket_guide.map(g => `You hear: ${g.hear}\nYou say: ${g.say}\n(${T(g.say)})`).join('\n\n')),
  copysurv: () => copyText(C.survival.categories.map(c => c.title + '\n' + c.items.map(i => `• ${i.text} — ${T(i.text)}`).join('\n')).join('\n\n'))
};
const copyText = t => { try { navigator.clipboard.writeText(t).then(() => toast('Texto copiado.'), () => toast('Não foi possível copiar aqui.')); } catch (e) { toast('Não foi possível copiar aqui.'); } };

const cardImage = () => {
  const f = S.card.f, show = S.card.show;
  const rows = FIELDS.filter(([k]) => f[k] && show[k] !== false);
  const W = 1080, H = 220 + rows.length * 92 + 60;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#FAF8F5'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#34507E'; g.fillRect(0, 0, W, 150);
  g.fillStyle = '#fff'; g.font = '600 56px Fraunces, Georgia, serif'; g.fillText('My Travel Card', 60, 98);
  rows.forEach(([k, en], i) => {
    const y = 230 + i * 92;
    g.fillStyle = '#5F5B75'; g.font = '30px "DM Sans", sans-serif'; g.fillText(en, 60, y);
    g.fillStyle = '#24213A'; g.font = '600 38px "DM Sans", sans-serif'; g.fillText(String(f[k]).slice(0, 48), 60, y + 44);
  });
  const url = cv.toDataURL('image/png');
  openSheet(`<h2>Imagem do cartão</h2><img src="${url}" alt="My Travel Card" style="width:100%;border-radius:16px;border:1px solid var(--line)">
    <p class="small muted">No celular, você também pode tocar e segurar a imagem para salvar.</p>
    <a class="btn block" href="${url}" download="my-travel-card.png">Baixar imagem</a><button class="btn ghost block" data-a="close">Fechar</button>`);
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const f = A[el.dataset.a]; if (f) { e.preventDefault(); f(el); }
});
backBtn.addEventListener('click', () => { if (stack[stack.length - 1].name === 'flow') { stack.pop(); F = null; render(); } else back(); });
document.addEventListener('submit', e => {
  const form = e.target; e.preventDefault();
  if (form.dataset.f === 'm') { const st = F.steps[F.i], c = F.ctx[F.i], M = App.Mech[st.act.type]; if (M.submit && M.submit(form, st, c) !== false) render(); return; }
  if (form.dataset.f === 'tcard') {
    const d = new FormData(form);
    FIELDS.forEach(([k]) => { S.card.f[k] = (d.get(k) || '').trim(); S.card.show[k] = d.get('show_' + k) === 'on'; });
    save(); Views._tc.edit = false; render(); toast('Cartão salvo neste aparelho.');
  }
});

/* ---------- API para os componentes de atividade (activities.js) ---------- */
window.App = {
  Mech: window.App ? window.App.Mech || {} : {},
  esc, I, T: x => T(x), norm: x => norm(x), check: (u, a) => checkAnswer(u, a), shuffle,
  speedSeg: () => Cmp.speedSeg(), playId: playIdBtn, playText: (t, sp) => Cmp.play(t, sp || 'traveler'),
  playList: list => Audio_.playList(list, S.speed), sayId: id => Audio_.playId(id, S.speed), sayText: (t, sp) => Audio_.playText(t, sp || 'traveler', S.speed),
  audioText: id => (C.audio[id] ? C.audio[id].script : ''),
  err: () => { if (F) F.errors++; }, help: () => { if (F) F.errors++; },
  cur: c => (c.s[c.i] || (c.s[c.i] = {})),
  get speed() { return S.speed; }
};

/* ---------- carregar conteúdo ---------- */
const J = p => fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
Promise.all(['course', 'review_bank', 'translations.pt', 'audio', 'meta', 'survival_card'].map(n => J('content/' + n + '.json')))
  .then(([course, reviews, tr, audio, meta, survival]) => {
    C = { course, reviews, tr, audio, meta, survival, byText: {} };
    Object.entries(audio).forEach(([id, a]) => { if (!C.byText[a.script]) C.byText[a.script] = id; });
    C.index = [];
    MODS().forEach(m => C.course.modules[m].lessons.forEach(l => l.dialogue.forEach(t => [t.natural, t.essential].forEach(say => {
      if (!C.index.some(e => e.say === say)) C.index.push({ say, where: `${C.meta.modules[m].pt} · ${l.context}`, k: norm(`${say} ${T(say)} ${t.hear} ${T(t.hear)} ${l.title} ${l.context}`) });
    }))));
    C.survival.categories.forEach(c => c.items.forEach(i => C.index.push({ say: i.text, where: 'Survival English · ' + c.title, k: norm(`${i.text} ${T(i.text)} ${c.title}`) })));
    Audio_.init();
    stack = [{ name: S.tab || 'study', params: {} }];
    render();
  })
  .catch(err => { view.innerHTML = `<div class="fb no">Não foi possível carregar o conteúdo (${esc(err.message)}).</div>`; });
}
