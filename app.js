const KEY = 'bayt_kbeer_game_v1';
const app = document.getElementById('app');

const DEFAULT_STATE = {
  used: [],
  names: { a: 'الفريق الأول', b: 'الفريق التاني' },
  scores: { a: 0, b: 0 },
  turn: 'a'
};

let S = load();
let timerId = null;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw) return structuredClone(DEFAULT_STATE);
    return Object.assign(structuredClone(DEFAULT_STATE), raw);
  } catch (e) {
    return structuredClone(DEFAULT_STATE);
  }
}
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const isUsed = n => S.used.includes(n);
const other = t => (t === 'a' ? 'b' : 'a');
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const stopTimer = () => { if (timerId) { clearInterval(timerId); timerId = null; } };

const QTIME = 30;

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine'; o.frequency.value = 660;
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    o.start(); o.stop(ctx.currentTime + 0.7);
  } catch (e) { /* الصوت مش متاح — عادي */ }
}

function startTimer() {
  stopTimer();
  const el = document.getElementById('timer');
  const bar = document.getElementById('tbar');
  if (!el) return;
  let t = QTIME;
  const paint = () => {
    el.textContent = t > 0 ? '⏱ ' + t : '⏰ خلص الوقت!';
    el.classList.toggle('warn', t <= 10 && t > 0);
    el.classList.toggle('over', t <= 0);
    if (bar) bar.style.width = Math.max(0, (t / QTIME) * 100) + '%';
  };
  paint();
  timerId = setInterval(() => {
    t -= 1;
    paint();
    if (t <= 0) { stopTimer(); beep(); }
  }, 1000);
}

function stage(inner) {
  app.innerHTML = `<div class="stage"><div class="pad fade">${inner}</div>
    <button class="fs" id="fs">شاشة كاملة</button></div>`;
  document.getElementById('fs').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  });
}

function scoreBar(compact) {
  const t = k => `
    <div class="team ${S.turn === k ? 'active' : ''}" data-team="${k}">
      <span class="tname">${esc(S.names[k])}</span>
      <span class="pts">${S.scores[k]}</span>
    </div>`;
  return `<div class="scorebar ${compact ? 'compact' : ''}">
      ${t('a')}
      <div class="turn">الدور على<br><b>${esc(S.names[S.turn])}</b></div>
      ${t('b')}
    </div>`;
}

function bindRename() {
  app.querySelectorAll('.team .tname').forEach(el => {
    el.addEventListener('click', ev => {
      const k = ev.target.closest('.team').dataset.team;
      const v = prompt('اسم الفريق:', S.names[k]);
      if (v && v.trim()) { S.names[k] = v.trim().slice(0, 20); save(); renderMenu(); }
    });
  });
}

function resetRound(keepNames = true) {
  const names = keepNames ? S.names : structuredClone(DEFAULT_STATE.names);
  S = structuredClone(DEFAULT_STATE);
  S.names = names;
  save();
  renderMenu();
}

function renderEnd() {
  stopTimer();
  const w = S.scores.a === S.scores.b ? null : (S.scores.a > S.scores.b ? 'a' : 'b');
  stage(`
    <div class="title">خلصت المسابقة 🎉</div>
    <div class="endwrap">
      <div class="endcard ${w === 'a' ? 'win' : ''}">
        <div class="ename">${esc(S.names.a)}</div>
        <div class="escore">${S.scores.a}</div>
      </div>
      <div class="endvs">—</div>
      <div class="endcard ${w === 'b' ? 'win' : ''}">
        <div class="ename">${esc(S.names.b)}</div>
        <div class="escore">${S.scores.b}</div>
      </div>
    </div>
    <div class="winner">${w ? '🏆 الفائز: ' + esc(S.names[w]) : '🤝 تعادل!'}</div>
    <div style="flex:1"></div>
    <div class="row">
      <button class="btn btn-gold" id="again">🔄 العب تاني — صفّر كل حاجة</button>
      <button class="btn btn-ghost" id="newteams">لعبة جديدة بأسماء فرق جديدة</button>
      <button class="btn btn-ghost btn-sm" id="showgrid">عرض لوحة الأرقام</button>
    </div>
    <div class="hint">ربنا يبارك خدمتكم 🙏</div>
  `);
  document.getElementById('again').addEventListener('click', () => resetRound(true));
  document.getElementById('newteams').addEventListener('click', () => resetRound(false));
  document.getElementById('showgrid').addEventListener('click', () => renderMenu(true));
}

function renderMenu(forceGrid) {
  stopTimer();
  const left = QUESTIONS.length - S.used.length;
  if (left === 0 && !forceGrid) return renderEnd();
  const done = left === 0;
  const banner = '';

  stage(`
    <div class="title">مسابقة البيت الكبير</div>
    ${scoreBar(false)}
    <div class="sub">اختار رقمك — فاضل <b>${left}</b> من ${QUESTIONS.length}</div>
    <div class="num-grid">
      ${QUESTIONS.map(q => `
        <div class="num ${isUsed(q.n) ? 'used' : ''}" data-n="${q.n}">
          ${isUsed(q.n) ? '<span class="tick">✓</span>' : ''}${q.n}
        </div>`).join('')}
    </div>
    ${banner}
    <div style="flex:1"></div>
    <div class="row">
      ${done ? '<button class="btn btn-gold" id="again2">🔄 العب تاني — صفّر كل حاجة</button>' : ''}
      <button class="btn btn-ghost btn-sm" id="swap">بدّل الدور</button>
      <button class="btn btn-ghost btn-sm" id="reset">لعبة جديدة — صفّر كل حاجة</button>
    </div>
    <div class="hint">دوس على اسم الفريق عشان تغيّره • الرقم اللي بيتفتح بيتشطب لوحده</div>
  `);

  app.querySelectorAll('.num:not(.used)').forEach(el =>
    el.addEventListener('click', () => openQuestion(Number(el.dataset.n))));
  bindRename();

  const again2 = document.getElementById('again2');
  if (again2) again2.addEventListener('click', () => resetRound(true));

  document.getElementById('swap').addEventListener('click', () => {
    S.turn = other(S.turn); save(); renderMenu();
  });
  document.getElementById('reset').addEventListener('click', () => {
    if (confirm('لعبة جديدة؟ كل الأرقام هترجع والنقاط هتتصفّر.')) resetRound(true);
  });
}

function mediaHtml(q) {
  if (q.img) return `<img class="art" src="${q.img}" alt="">`;
  if (q.emo && q.emo.length)
    return `<div class="emoji-row">${q.emo.map(e => `<img src="${e}" alt="">`).join('')}</div>`;
  const raw = q.body || q.q;
  const cls = raw.split('\n').length > 1 ? 'bodybox multi' : 'bodybox';
  return `<div class="${cls}">${esc(raw).replace(/\n/g, '<br>')}</div>`;
}

function grade(correct) {
  if (correct) S.scores[S.turn] += 1;
  S.turn = other(S.turn);
  save();
  renderMenu();
}

function openQuestion(n) {
  const q = QUESTIONS.find(x => x.n === n);
  if (!isUsed(n)) S.used.push(n);
  save();
  stopTimer();
  const color = CAT_COLORS[q.type] || 'var(--gold)';

  stage(`
    <div class="qhead">
      <div class="badge" style="background:${color}">${q.n}</div>
      ${scoreBar(true)}
      <div class="cat" style="color:${color}">${esc(q.label)}</div>
    </div>
    <div class="qtext">${esc(q.q)}</div>
    <div class="media">${mediaHtml(q)}</div>
    <div id="answer"></div>
    <div class="tbar-wrap"><div class="tbar" id="tbar"></div></div>
    <div class="row" id="controls">
      <button class="btn btn-gold" id="reveal">اظهر الإجابة</button>
      <div class="timer-pill" id="timer" title="دوس لإعادة الوقت">⏱ 30</div>
      <button class="btn btn-ghost btn-sm" id="back">رجوع بدون احتساب</button>
    </div>
  `);

  document.getElementById('timer').addEventListener('click', startTimer);
  startTimer();

  document.getElementById('back').addEventListener('click', renderMenu);

  document.getElementById('reveal').addEventListener('click', () => {
    stopTimer();
    document.getElementById('answer').innerHTML = `
      <div class="answer fade">
        <div class="lbl">الإجابة الصحيحة</div>
        <div class="val ${q.a.length > 30 ? 'long' : ''}">${esc(q.a)}</div>
        ${q.extra ? `<div class="ex">${esc(q.extra)}</div>` : ''}
      </div>`;

    const bar = document.getElementById('tbar');
    if (bar) bar.parentElement.style.visibility = 'hidden';
    document.getElementById('controls').innerHTML = `
      <div class="ask">${esc(S.names[S.turn])} جاوب صح؟</div>
      <button class="btn btn-yes" id="yes">✔ صح  +١</button>
      <button class="btn btn-no" id="no">✘ غلط</button>
      <button class="btn btn-ghost btn-sm" id="skip">رجوع بدون احتساب</button>`;

    document.getElementById('yes').addEventListener('click', () => grade(true));
    document.getElementById('no').addEventListener('click', () => grade(false));
    document.getElementById('skip').addEventListener('click', renderMenu);
  });
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') renderMenu(); });

renderMenu();
