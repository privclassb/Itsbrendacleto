/* Inglês para Viagens — componentes das atividades.
   Cada mecânica do Production Kit V2 tem o seu próprio componente (render + ações).
   O conteúdo vem de content/course.json: aqui só fica a lógica. */
{
const A = window.App, M = A.Mech;
const { esc, I } = A;
const T = x => A.T(x);

/* ---------- peças comuns ---------- */
// quando o título no conteúdo é só o nome técnico do tipo, mostramos um nome de atividade
const ALIAS = { BuildIt: 'Build It', OrderSequence: 'Put It in Order', SpotMistake: 'Spot the Mistake', ListenType: 'Listen & Type', ScenarioChoice: 'What Would You Say?', ListenRecover: 'Listen & Recover', DocumentSelect: 'Find the Right Answer', Match: 'Match It' };
const title = s => esc(s.act.title === s.act.type ? (ALIAS[s.act.type] || s.act.title) : s.act.title);
const items = s => s.act.items;
const cur = c => A.cur(c);
const total = (s) => items(s).length;
const opts = (x, list) => x.opts || (x.opts = A.shuffle(list));

// cabeçalho do item: título, instrução e o áudio (o texto só aparece depois da tentativa ou se o aluno pedir apoio)
const head = (s, c, it, o = {}) => {
  const x = cur(c), n = total(s);
  const showText = x.ok || x.shown || x.help;
  return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(s.act.instructions || '')}</p>
      ${n > 1 && !o.single ? `<span class="eyebrow">${c.i + 1} DE ${n}</span>` : ''}</div>
    ${o.noAudio ? '' : `<div class="listen card">
      ${A.playId(it.audio, 'big')}
      <div class="stack" style="flex:1;gap:8px">${A.speedSeg()}
        ${showText ? `<span class="small"><span class="muted">Você ouviu:</span> “${esc(it.stimulus || A.audioText(it.audio))}”</span>`
          : `<button class="mini" data-a="m" data-op="support" style="text-align:left">Mostrar o texto (apoio)</button>`}</div></div>`}`;
};

// rodapé: feedback, "ver resposta" depois de um erro e botão de próximo item
const foot = (s, c, o = {}) => {
  const x = cur(c), last = c.i >= total(s) - 1, it = items(s)[c.i];
  let h = '';
  if (x.ok) h += `<div class="fb ok">${esc(o.okMsg || 'Isso mesmo!')}${it && it.feedback ? `<br><span class="small">${esc(it.feedback)}</span>` : ''}</div>`;
  else if (x.shown) h += `<div class="fb info">Resposta: <b>${esc(o.answer || (it && it.answer) || '')}</b>${it && it.feedback ? `<br><span class="small">${esc(it.feedback)}</span>` : ''}</div>`;
  else if (x.wrong) h += `<div class="fb no">${esc(o.noMsg || 'Ainda não. Ouça de novo e tente outra vez.')}</div><button class="mini" data-a="m" data-op="reveal">Ver a resposta</button>`;
  if (o.extra && (x.ok || x.shown)) h += o.extra;
  if ((x.ok || x.shown) && !last) h += `<button class="btn soft block" data-a="m" data-op="next">Próximo</button>`;
  if ((x.ok || x.shown) && last && !o.noLastNote) h += `<p class="small muted" style="text-align:center">${esc(o.lastMsg || 'Atividade concluída. Toque em Continuar.')}</p>`;
  return h;
};
const sayModel = (text, label = 'Agora diga em voz alta') => `<div class="card stack" style="gap:8px"><span class="eyebrow">${esc(label.toUpperCase())}</span>
  <div class="row"><b style="flex:1;font-size:18px">${esc(text)}</b>${A.playText(text)}</div><span class="small muted">${esc(T(text))}</span></div>`;
const judge = (c, ok) => { const x = cur(c); if (ok) { x.ok = true; x.wrong = false; } else { x.wrong = true; A.err(); } };
const optList = (c, list, correct, o = {}) => {
  const x = cur(c);
  return `<div class="stack ${o.cls || ''}">${opts(x, list).map(v => {
    const cls = x.ok || x.shown ? (v === correct ? 'ok' : (v === x.pick ? 'no' : '')) : (v === x.pick && x.wrong ? 'no' : '');
    return `<button class="opt ${o.optCls || ''} ${cls}" data-a="m" data-op="pick" data-v="${esc(v)}" ${x.ok || x.shown ? 'disabled' : ''}>${esc(v)}</button>`;
  }).join('')}</div>`;
};
const pickOp = (correctOf, after) => (el, s, c) => { const x = cur(c), it = items(s)[c.i]; x.pick = el.dataset.v; judge(c, x.pick === correctOf(it)); if (x.ok && after) after(it, s, c); };
const inputForm = (c, it, o = {}) => {
  const x = cur(c), done = x.ok || x.shown;
  return `<form class="stack" data-f="m"><label class="field">${esc(o.label || 'Sua resposta')}
      <input name="v" value="${esc(x.val || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" ${o.mode ? `inputmode="${o.mode}"` : ''} ${done ? 'disabled' : ''} placeholder="${esc(o.ph || '')}"></label>
    ${done ? '' : `<button class="btn" type="submit">Conferir</button>`}</form>`;
};
const submitCheck = (form, s, c) => { const x = cur(c), it = items(s)[c.i]; x.val = new FormData(form).get('v') || ''; judge(c, A.check(x.val, it.answer)); };

/* ---------- 1. ListenChoose ---------- */
M.ListenChoose = {
  render: (s, c) => { const it = items(s)[c.i], last = c.i >= total(s) - 1;
    return head(s, c, it) + optList(c, it.options, it.answer) + foot(s, c, { extra: last && s.act.oral_model ? sayModel(s.act.oral_model) : '' }); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 2. NumberBuilder e BuildIt: peças para ordenar ---------- */
const tilesRender = (s, c, it, o) => {
  const x = cur(c); x.tiles = x.tiles || A.shuffle(it.tiles.map((w, k) => k)); x.built = x.built || [];
  const done = x.ok || x.shown;
  const used = new Set(x.built);
  return `<div class="card build ${x.ok ? 'good' : x.wrong ? 'bad' : ''}" aria-live="polite">
      ${(done && x.shown ? it.solution.map(w => `<span class="chip on">${esc(w)}</span>`) : x.built.map(k => `<button class="chip on" data-a="m" data-op="untile" data-k="${k}" ${done ? 'disabled' : ''}>${esc(it.tiles[k])}</button>`)).join('') || `<span class="muted small">${esc(o.empty)}</span>`}
      ${o.result && (x.ok || x.shown) ? `<span class="result">= ${esc(it.answer)}</span>` : ''}</div>
    ${done ? '' : `<div class="tiles">${x.tiles.map(k => used.has(k) ? '' : `<button class="chip" data-a="m" data-op="tile" data-k="${k}">${esc(it.tiles[k])}</button>`).join('')}</div>
    <div class="grid2"><button class="btn ghost" data-a="m" data-op="clear">Recomeçar</button><button class="btn" data-a="m" data-op="checktiles" ${x.built.length ? '' : 'disabled'}>Conferir</button></div>`}`;
};
const tilesOn = {
  tile: (el, s, c) => { const x = cur(c), it = items(s)[c.i]; if (x.built.length < it.solution.length) x.built.push(+el.dataset.k); x.wrong = false; },
  untile: (el, s, c) => { const x = cur(c); x.built = x.built.filter(k => k !== +el.dataset.k); x.wrong = false; },
  clear: (el, s, c) => { const x = cur(c); x.built = []; x.wrong = false; },
  checktiles: (el, s, c) => { const x = cur(c), it = items(s)[c.i]; judge(c, x.built.map(k => it.tiles[k]).join(' ') === it.solution.join(' ')); if (x.ok && s.act.type === 'BuildIt') A.sayText(it.answer); }
};
M.NumberBuilder = { render: (s, c) => { const it = items(s)[c.i]; return head(s, c, it) + tilesRender(s, c, it, { empty: 'Toque nas peças: dezena e depois unidade', result: true }) + foot(s, c); }, on: tilesOn };
M.BuildIt = { render: (s, c) => { const it = items(s)[c.i]; return head(s, c, it) + tilesRender(s, c, it, { empty: 'Toque nas palavras para montar sua resposta' }) + foot(s, c, { answer: it.answer }); }, on: tilesOn };

/* ---------- 3. MysteryAudio e ListenType: registrar o que ouviu ---------- */
const FIELD_PT = { quarto: 'Quarto', 'preço': 'Preço (US$)', 'distância': 'Distância (km)', distance: 'Distância' };
M.MysteryAudio = {
  render: (s, c) => { const it = items(s)[c.i];
    return head(s, c, it) + `<div class="mystery card"><span class="eyebrow">${esc((FIELD_PT[it.field] || it.field || 'Informação').toUpperCase())}</span>` + inputForm(c, it, { label: 'O que você ouviu?', mode: /^\d+$/.test(it.answer) ? 'numeric' : '' }) + `</div>` + foot(s, c); },
  submit: submitCheck
};
M.ListenType = {
  render: (s, c) => { const it = items(s)[c.i]; const sentence = /\s/.test(it.answer) && /[a-z]{3}/i.test(it.answer) && !/^[A-Z][a-z]+ \d/.test(it.answer);
    return head(s, c, it) + (it.task ? `<p class="small muted">${esc(it.task)}</p>` : '') + inputForm(c, it, { label: sentence ? 'Escreva a frase que ouviu' : 'Anote a informação', mode: /^[\d.]+$/.test(it.answer) ? 'decimal' : '' }) + foot(s, c); },
  submit: submitCheck
};

/* ---------- 4. Elevator: painel de andares ---------- */
M.Elevator = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), btns = s.act.buttons || [];
    const rows = []; for (let i = btns.length; i > 0; i -= 3) rows.push(btns.slice(Math.max(0, i - 3), i));
    return head(s, c, it) + `<div class="elevator"><div class="display">${esc(x.ok || x.shown ? it.answer : (x.pick || '–'))}</div>
      <div class="panel">${rows.map(r => r.map(b => `<button class="floor ${x.pick === b ? (x.ok ? 'ok' : 'no') : ''} ${x.shown && b === it.answer ? 'ok' : ''}" data-a="m" data-op="pick" data-v="${esc(b)}" ${x.ok || x.shown ? 'disabled' : ''} aria-label="Andar ${esc(b)}">${esc(b)}</button>`).join('')).join('')}</div></div>` + foot(s, c); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 5. MapSelect: mapa esquemático com ruas clicáveis ---------- */
M.MapSelect = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), streets = (s.act.map && s.act.map.streets_right) || ['1', '2', '3'];
    return head(s, c, it) + `<div class="map card" role="group" aria-label="Mapa">
      ${streets.slice().reverse().map(st => `<div class="mrow"><div class="road"></div>
        <button class="street ${x.pick === st ? (x.ok ? 'ok' : 'no') : ''} ${x.shown && st === it.answer ? 'ok' : ''}" data-a="m" data-op="pick" data-v="${esc(st)}" ${x.ok || x.shown ? 'disabled' : ''} aria-label="Rua à direita, ${esc(st)}ª a partir de você"><span>${x.ok || x.shown ? esc(st) + 'ª à direita' : ''}</span></button></div>`).join('')}
      <div class="mrow"><div class="road you"><span class="pin">${I('flag')}</span></div><span class="small muted">Você está aqui</span></div></div>`
      + foot(s, c, { extra: it.oral_model ? sayModel(it.oral_model, 'Confirme em voz alta') : '' }); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 6. Keypad: teclado numérico ---------- */
M.Keypad = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), done = x.ok || x.shown; x.val = x.val || '';
    return head(s, c, it) + `<div class="keypad"><div class="kdisplay ${x.ok ? 'ok' : x.wrong ? 'no' : ''}" aria-live="polite">${esc(done && x.shown ? it.answer : x.val) || '<span class="muted">Digite o número</span>'}</div>
      ${done ? '' : `<div class="keys">${['1','2','3','4','5','6','7','8','9','⌫','0','OK'].map(k => `<button class="key ${k === 'OK' ? 'okk' : ''}" data-a="m" data-op="key" data-v="${k}" aria-label="${k === '⌫' ? 'Apagar' : k === 'OK' ? 'Conferir' : k}">${k}</button>`).join('')}</div>`}</div>` + foot(s, c); },
  on: { key: (el, s, c) => { const x = cur(c), it = items(s)[c.i], k = el.dataset.v;
    if (k === '⌫') { x.val = (x.val || '').slice(0, -1); x.wrong = false; }
    else if (k === 'OK') judge(c, x.val === it.answer);
    else if ((x.val || '').length < 14) { x.val = (x.val || '') + k; x.wrong = false; } } }
};

/* ---------- 7. Calendar: calendário real do mês ---------- */
const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
M.Calendar = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), [Y, Mo] = (s.act.month || it.answer.slice(0, 7)).split('-').map(Number);
    const first = new Date(Date.UTC(Y, Mo - 1, 1)).getUTCDay(), days = new Date(Date.UTC(Y, Mo, 0)).getUTCDate();
    const marked = new Set(Object.entries(c.s).filter(([k, v]) => v.ok || v.shown).map(([k]) => items(s)[k].answer));
    const cells = []; for (let i = 0; i < first; i++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) { const iso = `${Y}-${String(Mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const cls = marked.has(iso) ? 'mk' : (x.pick === iso && x.wrong ? 'no' : '');
      cells.push(`<button class="day ${cls}" data-a="m" data-op="pick" data-v="${iso}" ${x.ok || x.shown ? 'disabled' : ''} aria-label="${d} de ${MONTHS_EN[Mo - 1]}">${d}</button>`); }
    return head(s, c, it) + `<div class="cal card"><div class="calh">${MONTHS_EN[Mo - 1]} ${Y}</div>
      <div class="calg">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => `<b>${d}</b>`).join('')}${cells.join('')}</div></div>` + foot(s, c); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 8. Clock: horas, minutos e AM/PM ---------- */
M.Clock = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), done = x.ok || x.shown;
    if (x.h == null) { x.h = 12; x.m = 0; x.ap = 'AM'; }
    if (x.shown) { const [H, Mi] = it.answer.split(':').map(Number); x.h = H % 12 || 12; x.m = Mi; x.ap = H >= 12 ? 'PM' : 'AM'; }
    const ha = (x.h % 12) * 30 + x.m * 0.5, ma = x.m * 6;
    const hand = (deg, len, w) => { const r = deg * Math.PI / 180; return `<line x1="60" y1="60" x2="${60 + len * Math.sin(r)}" y2="${60 - len * Math.cos(r)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`; };
    return head(s, c, it) + `<div class="clock card">
      <svg viewBox="0 0 120 120" class="face" role="img" aria-label="Relógio ${x.h}:${String(x.m).padStart(2, '0')} ${x.ap}"><circle cx="60" cy="60" r="54" fill="#fff" stroke="currentColor" stroke-width="3"/>
        ${Array.from({ length: 12 }, (_, k) => { const r = k * 30 * Math.PI / 180; return `<line x1="${60 + 46 * Math.sin(r)}" y1="${60 - 46 * Math.cos(r)}" x2="${60 + 51 * Math.sin(r)}" y2="${60 - 51 * Math.cos(r)}" stroke="currentColor" stroke-width="2"/>`; }).join('')}
        ${hand(ha, 28, 5)}${hand(ma, 42, 3)}<circle cx="60" cy="60" r="4" fill="currentColor"/></svg>
      <div class="digital ${x.ok ? 'ok' : x.wrong ? 'no' : ''}">${x.h}:${String(x.m).padStart(2, '0')} <small>${x.ap}</small></div>
      ${done ? '' : `<div class="clockctl">
        <div class="stepper"><span>Hora</span><button data-a="m" data-op="h" data-v="-1" aria-label="Hora menos">−</button><b>${x.h}</b><button data-a="m" data-op="h" data-v="1" aria-label="Hora mais">+</button></div>
        <div class="stepper"><span>Minuto</span><button data-a="m" data-op="mi" data-v="-5" aria-label="Minuto menos">−</button><b>${String(x.m).padStart(2, '0')}</b><button data-a="m" data-op="mi" data-v="5" aria-label="Minuto mais">+</button></div>
        <div class="seg"><button data-a="m" data-op="ap" data-v="AM" class="${x.ap === 'AM' ? 'on' : ''}">AM</button><button data-a="m" data-op="ap" data-v="PM" class="${x.ap === 'PM' ? 'on' : ''}">PM</button></div>
        <button class="btn" data-a="m" data-op="checkclock">Conferir</button></div>`}</div>` + foot(s, c); },
  on: {
    h: (el, s, c) => { const x = cur(c); x.h = ((x.h - 1 + +el.dataset.v + 12) % 12) + 1; x.wrong = false; },
    mi: (el, s, c) => { const x = cur(c); x.m = (x.m + +el.dataset.v + 60) % 60; x.wrong = false; },
    ap: (el, s, c) => { cur(c).ap = el.dataset.v; cur(c).wrong = false; },
    checkclock: (el, s, c) => { const x = cur(c), it = items(s)[c.i]; const H = (x.h % 12) + (x.ap === 'PM' ? 12 : 0); judge(c, `${String(H).padStart(2, '0')}:${String(x.m).padStart(2, '0')}` === it.answer); }
  }
};

/* ---------- 9. OrderBuilder: carrinho com soma exata ---------- */
const money = cents => '$' + (cents / 100).toFixed(2);
M.OrderBuilder = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), menu = s.act.menu || {}, done = x.ok || x.shown; x.q = x.q || {};
    if (x.shown) { x.q = {}; it.products.forEach(p => x.q[p] = (x.q[p] || 0) + 1); }
    const tot = Object.entries(x.q).reduce((n, [p, q]) => n + Math.round(menu[p] * 100) * q, 0);
    return head(s, c, it) + `<div class="cart card">${Object.entries(menu).map(([p, pr]) => `<div class="citem"><span style="flex:1"><b>${esc(p)}</b> <span class="muted small">${money(Math.round(pr * 100))}</span></span>
        ${done ? `<b>${x.q[p] || 0}</b>` : `<button class="qbtn" data-a="m" data-op="q" data-p="${esc(p)}" data-v="-1" aria-label="Tirar ${esc(p)}">−</button><b style="min-width:20px;text-align:center">${x.q[p] || 0}</b><button class="qbtn" data-a="m" data-op="q" data-p="${esc(p)}" data-v="1" aria-label="Adicionar ${esc(p)}">+</button>`}</div>`).join('')}
      <div class="ctotal ${x.ok ? 'ok' : x.wrong ? 'no' : ''}"><span>Total</span><b>${money(tot)}</b></div>
      ${done ? '' : `<button class="btn block" data-a="m" data-op="checkcart" ${tot ? '' : 'disabled'}>Conferir pedido</button>`}</div>`
      + foot(s, c, { noMsg: 'O pedido não bate com o que você ouviu. Ouça de novo.', extra: it.oral_model ? sayModel(it.oral_model, 'Diga o total em voz alta') : '' }); },
  on: {
    q: (el, s, c) => { const x = cur(c), p = el.dataset.p; x.q[p] = Math.max(0, (x.q[p] || 0) + +el.dataset.v); x.wrong = false; },
    checkcart: (el, s, c) => { const x = cur(c), it = items(s)[c.i], menu = s.act.menu;
      const want = {}; it.products.forEach(p => want[p] = (want[p] || 0) + 1);
      const same = Object.keys(menu).every(p => (x.q[p] || 0) === (want[p] || 0));
      const tot = Object.entries(x.q).reduce((n, [p, q]) => n + Math.round(menu[p] * 100) * q, 0);
      judge(c, same && tot === Math.round(parseFloat(it.answer) * 100)); }
  }
};

/* ---------- 10. Bingo: grade 3x3 ---------- */
M.Bingo = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c);
    const marked = new Set(Object.entries(c.s).filter(([, v]) => v.ok || v.shown).map(([k]) => items(s)[k].answer));
    const all = marked.size === total(s);
    return head(s, c, it) + `<div class="bingo card">${(s.act.board || []).map(L => `<button class="bcell ${marked.has(L) ? 'mk' : (x.pick === L && x.wrong ? 'no' : '')}" data-a="m" data-op="pick" data-v="${esc(L)}" ${x.ok || x.shown || marked.has(L) ? 'disabled' : ''}>${esc(L)}</button>`).join('')}</div>
      ${all ? '<div class="fb ok" style="text-align:center;font-size:20px;font-family:Fraunces,serif">Bingo!</div>' : ''}` + foot(s, c, { noLastNote: all }); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 11. DocumentSelect: cartões selecionáveis ---------- */
M.DocumentSelect = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c);
    return head(s, c, it) + `<div class="docs">${opts(x, it.options).map(v => { const cls = x.ok || x.shown ? (v === it.answer ? 'ok' : (v === x.pick ? 'no' : '')) : (v === x.pick && x.wrong ? 'no' : '');
      return `<button class="doc ${cls}" data-a="m" data-op="pick" data-v="${esc(v)}" ${x.ok || x.shown ? 'disabled' : ''}><span class="dtag">${I('doc')}</span><span class="dval">${esc(v)}</span></button>`; }).join('')}</div>` + foot(s, c); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 12. ProfileMatch: perfis com campos ---------- */
const PF = { name: 'Name · Nome', age: 'Age · Idade', city: 'City · Cidade', nationality: 'Nationality · Nacionalidade', country: 'Country · País' };
M.ProfileMatch = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), done = x.ok || x.shown;
    const fields = Object.assign({ name: it.answer }, it.fields || {}); x.v = x.v || {}; x.r = x.r || {};
    return head(s, c, it) + `<form class="profile card" data-f="m"><div class="row"><span class="avatar">${I('passport')}</span><b>Traveler profile</b></div>
      ${Object.keys(fields).map(k => `<label class="field">${esc(PF[k] || k)}<input name="${k}" value="${esc(x.shown ? fields[k] : (x.v[k] || ''))}" class="${x.r[k] === true ? 'okf' : x.r[k] === false ? 'nof' : ''}" ${done ? 'disabled' : ''} autocomplete="off" ${k === 'age' ? 'inputmode="numeric"' : ''}></label>`).join('')}
      ${done ? '' : '<button class="btn" type="submit">Conferir perfil</button>'}</form>` + foot(s, c, { noMsg: 'Alguns campos não batem. Os campos em vermelho precisam de ajuste.', answer: Object.values(fields).join(' · ') }); },
  submit: (form, s, c) => { const x = cur(c), it = items(s)[c.i], fields = Object.assign({ name: it.answer }, it.fields || {}), d = new FormData(form);
    let all = true; Object.keys(fields).forEach(k => { x.v[k] = d.get(k) || ''; x.r[k] = A.check(x.v[k], fields[k]); if (!x.r[k]) all = false; }); judge(c, all); }
};

/* ---------- 13. Match: pares embaralhados (a fala é ouvida, o texto aparece depois) ---------- */
M.Match = {
  render: (s, c) => { const its = items(s); c.L = c.L || A.shuffle(its.map((_, k) => k)); c.R = c.R || A.shuffle(its.map((_, k) => k)); c.done = c.done || [];
    const all = c.done.length === its.length; const x = cur(c); if (all) x.ok = true;
    return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(s.act.instructions || '')}</p><p class="small muted">Toque numa fala para ouvir e depois na resposta que combina.</p></div>${A.speedSeg()}
      <div class="grid2" style="align-items:start">
        <div class="stack">${c.L.map((k, n) => `<button class="opt mleft ${c.done.includes(k) ? 'ok' : c.sel === k ? 'sel' : ''}" data-a="m" data-op="left" data-k="${k}" ${c.done.includes(k) ? 'disabled' : ''}>
          <span class="row" style="gap:8px">${I('play', 'style="width:16px;height:16px"')}<span>${c.done.includes(k) ? esc(its[k].stimulus) : 'Fala ' + (n + 1)}</span></span></button>`).join('')}</div>
        <div class="stack">${c.R.map(k => `<button class="opt ${c.done.includes(k) ? 'ok' : c.wrong === k ? 'no' : ''}" style="font-weight:500" data-a="m" data-op="right" data-k="${k}" ${c.done.includes(k) ? 'disabled' : ''}>${esc(its[k].pair || its[k].answer)}</button>`).join('')}</div>
      </div>
      ${all ? '<div class="fb ok">Todos os pares ligados!</div><p class="small muted" style="text-align:center">Atividade concluída. Toque em Continuar.</p>' : c.wrong != null ? '<div class="fb no">Esse par não combina. Ouça de novo e tente outro.</div>' : ''}`; },
  on: {
    left: (el, s, c) => { c.sel = +el.dataset.k; c.wrong = null; A.sayId(items(s)[c.sel].audio); },
    right: (el, s, c) => { const k = +el.dataset.k; if (c.sel == null) { c.wrong = null; return; } if (k === c.sel) { c.done.push(k); c.sel = null; c.wrong = null; } else { c.wrong = k; A.err(); } }
  }
};

/* ---------- 14. FormFill: campos separados ---------- */
const FF = { 'date of birth': 'Date of birth · Data de nascimento', address: 'Address · Endereço', phone: 'Phone · Telefone', email: 'E-mail', name: 'Name · Nome', age: 'Age · Idade', nationality: 'Nationality · Nacionalidade', city: 'City · Cidade', occupation: 'Occupation · Ocupação' };
M.FormFill = {
  render: (s, c) => { const its = items(s), x = cur(c), done = x.ok || x.shown; x.v = x.v || {}; x.r = x.r || {};
    return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(s.act.instructions || '')}</p><p class="small muted">Toque no ▶ de cada campo para ouvir a informação.</p></div>${A.speedSeg()}
      <form class="form card" data-f="m"><div class="formh">Registration form <span class="muted small">· dados fictícios</span></div>
      ${its.map((it, k) => { const type = /^\d{4}-\d{2}-\d{2}$/.test(it.answer) ? 'date' : 'text';
        return `<div class="frow">${A.playId(it.audio)}<label class="field" style="flex:1">${esc(FF[it.field] || it.field)}
          <input name="f${k}" type="${type}" value="${esc(x.shown ? it.answer : (x.v[k] || ''))}" class="${x.r[k] === true ? 'okf' : x.r[k] === false ? 'nof' : ''}" ${done ? 'disabled' : ''} autocomplete="off" ${it.field === 'phone' ? 'inputmode="tel"' : it.field === 'email' ? 'inputmode="email"' : ''}></label></div>`; }).join('')}
      ${done ? '' : '<button class="btn" type="submit">Conferir formulário</button>'}</form>
      ${x.ok ? '<div class="fb ok">Formulário completo e correto!</div>' : x.shown ? '<div class="fb info">Respostas preenchidas no formulário.</div>' : x.wrong ? '<div class="fb no">Revise os campos em vermelho: ouça de novo cada um.</div><button class="mini" data-a="m" data-op="reveal">Ver as respostas</button>' : ''}
      ${x.ok || x.shown ? '<p class="small muted" style="text-align:center">Atividade concluída. Toque em Continuar.</p>' : ''}`; },
  submit: (form, s, c) => { const x = cur(c), d = new FormData(form); let all = true;
    items(s).forEach((it, k) => { x.v[k] = d.get('f' + k) || ''; x.r[k] = A.check(x.v[k], it.answer); if (!x.r[k]) all = false; }); judge(c, all); }
};

/* ---------- 15. ScenarioChoice e VisualResponse ---------- */
const scenarioHead = (s, c, it) => it.context
  ? `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(s.act.instructions || '')}</p>${total(s) > 1 ? `<span class="eyebrow">${c.i + 1} DE ${total(s)}</span>` : ''}</div>
     <div class="scenario card"><span class="eyebrow">SITUAÇÃO</span><b>${esc(it.context)}</b></div>`
  : head(s, c, it);
M.ScenarioChoice = {
  render: (s, c) => { const it = items(s)[c.i];
    return scenarioHead(s, c, it) + optList(c, it.options, it.answer) + foot(s, c, { extra: it.context ? sayModel(it.answer) : '' }); },
  on: { pick: pickOp(it => it.answer) }
};
M.VisualResponse = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c);
    return scenarioHead(s, c, it) + optList(c, it.options, it.answer) + foot(s, c, { extra: `${sayModel(it.answer)}
      <div class="note-paper"><span class="eyebrow">A PESSOA ANOTA PARA VOCÊ</span><div class="hand">${esc(it.visual_response)}</div></div>` }); },
  on: { pick: pickOp(it => it.answer) }
};

/* ---------- 16. ListenRecover: pedir repetição e ouvir a reformulação ---------- */
M.ListenRecover = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c);
    return head(s, c, it) + `<div class="card stack" style="gap:8px"><span class="small muted">Não entendeu? Use a estratégia:</span>
      <button class="btn soft block" data-a="m" data-op="recover">${I('refresh')} “${esc(it.request)}”</button>
      ${x.rec ? `<div class="row small"><span style="flex:1"><span class="muted">A pessoa repete:</span> ${x.ok || x.shown || x.help ? '“' + esc(it.recovery) + '”' : '(ouça)'}</span>${A.playId(it.recovery_audio)}</div>` : ''}</div>`
      + optList(c, it.options, it.answer) + foot(s, c); },
  on: { pick: pickOp(it => it.answer), recover: (el, s, c) => { const x = cur(c), it = items(s)[c.i]; x.rec = true;
    A.playList([{ text: it.request, speaker: 'traveler' }, { id: it.recovery_audio }]); } }
};

/* ---------- 17. OrderSequence: ordenar cartões ---------- */
M.OrderSequence = {
  render: (s, c) => { const its = items(s), x = cur(c); c.order = c.order || []; c.deck = c.deck || A.shuffle(its.map((_, k) => k)); const done = x.ok || x.shown;
    const seq = x.shown ? its.map((_, k) => k).sort((a, b) => its[a].answer - its[b].answer) : c.order;
    return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(s.act.instructions || '')}</p><p class="small muted">Toque nos cartões na ordem em que acontecem. Use o ▶ para ouvir cada fala.</p></div>${A.speedSeg()}
      <div class="stack">${c.deck.map(k => { const pos = seq.indexOf(k);
        return `<div class="seqcard ${pos >= 0 ? 'in' : ''} ${done ? 'ok' : x.wrong ? 'no' : ''}"><button class="seqnum" data-a="m" data-op="seq" data-k="${k}" ${done ? 'disabled' : ''} aria-label="Colocar na ordem">${pos >= 0 ? pos + 1 : ''}</button>
          <span style="flex:1">${esc(its[k].card)}</span>${A.playId(its[k].audio)}</div>`; }).join('')}</div>
      ${done ? '' : `<div class="grid2"><button class="btn ghost" data-a="m" data-op="seqclear">Recomeçar</button><button class="btn" data-a="m" data-op="seqcheck" ${c.order.length === its.length ? '' : 'disabled'}>Conferir</button></div>`}
      ${x.ok ? '<div class="fb ok">Ordem certa!</div>' : x.shown ? '<div class="fb info">Esta é a ordem do diálogo.</div>' : x.wrong ? '<div class="fb no">A ordem ainda não está certa. Ouça a cena de novo.</div><button class="mini" data-a="m" data-op="reveal">Ver a ordem</button>' : ''}
      ${done ? '<p class="small muted" style="text-align:center">Atividade concluída. Toque em Continuar.</p>' : ''}`; },
  on: {
    seq: (el, s, c) => { const k = +el.dataset.k; cur(c).wrong = false; c.order = c.order.includes(k) ? c.order.filter(v => v !== k) : c.order.concat(k); },
    seqclear: (el, s, c) => { c.order = []; cur(c).wrong = false; },
    seqcheck: (el, s, c) => { const its = items(s); judge(c, c.order.every((k, n) => String(its[k].answer) === String(n + 1))); }
  }
};

/* ---------- 18. SpotMistake: corrigir a resposta ---------- */
M.SpotMistake = {
  render: (s, c) => { const it = items(s)[c.i], x = cur(c), done = x.ok || x.shown;
    return head(s, c, it) + `<div class="bubbles">
        <div class="bub them"><div style="flex:1"><div class="who">Atendente</div><div class="en">${done || x.help ? esc(it.stimulus) : '(ouça a pergunta)'}</div></div>${A.playId(it.audio)}</div>
        <div class="bub me ${done ? '' : 'wrongbub'}"><div style="flex:1"><div class="who">${done ? 'Resposta corrigida' : 'Resposta dada'}</div><div class="en">${esc(done ? it.answer : it.incorrect)}</div></div></div></div>
      <p class="small"><b>${esc(it.task || 'Substitua a resposta inadequada.')}</b></p>` + optList(c, it.options, it.answer) + foot(s, c); },
  on: { pick: pickOp(it => it.answer, it => A.sayText(it.answer)) }
};

/* ---------- 19. GuidedRoleplay: fala, pausa, dica, modelo, nova tentativa e autoavaliação ---------- */
const DOC = { price: 'Price tag', phone: 'Phone', check_in: 'Check-in', check_out: 'Check-out', hotel: 'Hotel', address: 'Address' };
const BR = { student: 'Eu estudo', business: 'Tenho meu negócio', other: 'Outra situação' };
M.GuidedRoleplay = {
  list: (s, c) => (s.act.items || []).concat(c.branch && s.act.branches ? s.act.branches[c.branch] || [] : []),
  render: (s, c) => {
    const act = s.act;
    if (act.branches && !c.branch && c.i >= act.items.length) {
      return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">Para continuar a conversa, escolha a situação mais parecida com a sua.</p></div>
        <div class="stack">${Object.keys(act.branches).map(k => `<button class="opt" data-a="m" data-op="branch" data-v="${k}">${esc(BR[k] || k)}</button>`).join('')}</div>`;
    }
    const list = M.GuidedRoleplay.list(s, c), it = list[c.i], x = cur(c), last = c.i >= list.length - 1 && !(act.branches && !c.branch);
    if (!it) return '';
    return `<div class="stack"><h2>${title(s)}</h2><p class="muted small">${esc(act.instructions || '')}</p><span class="eyebrow">${c.i + 1} DE ${list.length + (act.branches && !c.branch ? '+' : '')}</span></div>
      ${act.document ? `<div class="docbox">${Object.entries(act.document).map(([k, v]) => `<div><span>${esc(DOC[k] || k)}</span><b>${esc(k === 'price' ? '$' + v : v)}</b></div>`).join('')}</div>` : ''}
      <div class="bubbles"><div class="bub them"><div style="flex:1"><div class="who">Atendente</div><div class="en">${esc(it.hear)}</div>${S_PT() ? `<div class="pt">${esc(T(it.hear))}</div>` : ''}</div>${A.playId(it.audio[0])}</div>
        ${x.model ? `<div class="bub me"><div style="flex:1"><div class="who">Modelo · Essential</div><div class="en">${esc(it.essential)}</div></div>${A.playId(it.audio[1])}</div>
          <div class="bub me"><div style="flex:1"><div class="who">Modelo · Natural</div><div class="en">${esc(it.natural)}</div><div class="pt">${esc(T(it.natural))}</div></div>${A.playId(it.audio[2])}</div>`
        : `<div class="bub me pause"><div class="row" style="gap:8px">${I('mic')}<span>${esc(it.task || 'Sua vez: responda em voz alta')}</span></div></div>`}</div>
      ${x.model ? `<p class="small muted">Se você passou a mesma ideia, funcionou. O app não avalia a sua fala automaticamente: a avaliação é sua.</p>
        <button class="btn ghost block" data-a="m" data-op="again">${I('refresh')} Tentar de novo</button>
        ${x.rated ? (last ? '<p class="small muted" style="text-align:center">Atividade concluída. Toque em Continuar.</p>' : '') : `<div class="grid2"><button class="btn ghost" data-a="m" data-op="rate" data-v="help">Preciso praticar</button><button class="btn" data-a="m" data-op="rate" data-v="ok">Consegui</button></div>`}`
      : `${x.hint ? `<div class="fb info">Dica: <b>${esc(it.hint)}</b></div>` : `<button class="mini" data-a="m" data-op="hint">Ver dica</button>`}
        <button class="btn block" data-a="m" data-op="model">Já respondi, ver modelo</button>`}`;
  },
  on: {
    branch: (el, s, c) => { c.branch = el.dataset.v; },
    hint: (el, s, c) => { cur(c).hint = true; A.help(); },
    model: (el, s, c) => { cur(c).model = true; },
    again: (el, s, c) => { const x = cur(c), it = M.GuidedRoleplay.list(s, c)[c.i]; x.model = false; x.tries = (x.tries || 0) + 1; A.sayId(it.audio[0]); },
    rate: (el, s, c) => { const x = cur(c); x.rated = true; x.ok = true; if (el.dataset.v === 'help') A.help();
      const list = M.GuidedRoleplay.list(s, c); if (c.i < list.length - 1 || (s.act.branches && !c.branch)) c.i++; }
  }
};
const S_PT = () => { try { return JSON.parse(localStorage.getItem('ipv_state_v1') || '{}').showPT; } catch (e) { return false; } };
}
