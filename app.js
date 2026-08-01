const KEY = 'youth_game_used_v2';
const app = document.getElementById('app');
let used = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
let timerId = null;

const save = () => localStorage.setItem(KEY, JSON.stringify([...used]));
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const stopTimer = () => { if (timerId) { clearInterval(timerId); timerId = null; } };

function stage(inner) {
  app.innerHTML = `<div class="stage"><div class="pad fade">${inner}</div>
    <button class="fs" id="fs">شاشة كاملة</button></div>`;
  document.getElementById('fs').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  });
}

function renderMenu() {
  stopTimer();
  const left = QUESTIONS.length - used.size;
  stage(`
    <div class="title">مسابقة الشباب</div>
    <div class="sub">اختار رقمك — فاضل <b style="color:#fff">${left}</b> من ${QUESTIONS.length}</div>
    <div class="num-grid">
      ${QUESTIONS.map(q => `
        <div class="num ${used.has(q.n) ? 'used' : ''}" data-n="${q.n}">
          ${used.has(q.n) ? '<span class="tick">✓</span>' : ''}${q.n}
        </div>`).join('')}
    </div>
    <div style="flex:1"></div>
    <div class="row">
      ${left === 0 ? '<span class="btn btn-gold">خلصنا كل الأسئلة! ربنا يبارككم 🎉</span>' : ''}
      <button class="btn btn-ghost btn-sm" id="reset">مجموعة جديدة — رجّع كل الأرقام</button>
    </div>
    <div class="hint">الرقم اللي بيتفتح بيتشطب لوحده ومحدش يقدر يختاره تاني</div>
  `);

  app.querySelectorAll('.num:not(.used)').forEach(el =>
    el.addEventListener('click', () => openQuestion(Number(el.dataset.n))));

  document.getElementById('reset').addEventListener('click', () => {
    if (confirm('تبدأ مع مجموعة جديدة؟ كل الأرقام هترجع تاني من الأول.')) {
      used = new Set(); save(); renderMenu();
    }
  });
}

function mediaHtml(q) {
  if (q.img) return `<img class="art" src="${q.img}" alt="">`;
  if (q.emo && q.emo.length)
    return `<div class="emoji-row">${q.emo.map(e => `<img src="${e}" alt="">`).join('')}</div>`;
  const raw = q.body || q.q;
  const lines = raw.split('\n').length;
  const cls = lines > 1 ? 'bodybox multi' : 'bodybox';
  return `<div class="${cls}">${esc(raw).replace(/\n/g, '<br>')}</div>`;
}

function openQuestion(n) {
  const q = QUESTIONS.find(x => x.n === n);
  used.add(n); save();
  stopTimer();
  const color = CAT_COLORS[q.type] || 'var(--gold)';

  stage(`
    <div class="qhead">
      <div class="badge" style="background:${color}">${q.n}</div>
      <div class="cat" style="color:${color}">${esc(q.label)}</div>
    </div>
    <div class="qtext">${esc(q.q)}</div>
    <div class="media">${mediaHtml(q)}</div>
    <div id="answer"></div>
    <div class="row">
      <button class="btn btn-gold" id="reveal">اظهر الإجابة</button>
      <button class="btn btn-ghost" id="back">رجوع للقائمة</button>
      <button class="btn btn-ghost" id="timer">⏱ ٣٠ ثانية</button>
    </div>
  `);

  document.getElementById('back').addEventListener('click', renderMenu);

  document.getElementById('reveal').addEventListener('click', () => {
    stopTimer();
    document.getElementById('answer').innerHTML = `
      <div class="answer fade">
        <div class="lbl">الإجابة الصحيحة</div>
        <div class="val ${q.a.length > 30 ? 'long' : ''}">${esc(q.a)}</div>
        ${q.extra ? `<div class="ex">${esc(q.extra)}</div>` : ''}
      </div>`;
    document.getElementById('reveal').style.display = 'none';
  });

  const tBtn = document.getElementById('timer');
  tBtn.addEventListener('click', () => {
    stopTimer();
    let t = 30;
    tBtn.textContent = '⏱ ' + t;
    timerId = setInterval(() => {
      t -= 1;
      tBtn.textContent = t > 0 ? '⏱ ' + t : '⏰ خلص الوقت!';
      if (t <= 0) stopTimer();
    }, 1000);
  });
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') renderMenu();
});

renderMenu();
