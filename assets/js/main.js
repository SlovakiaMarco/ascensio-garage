/* =========================================================
   Ascensio Garage – „jedna niť“
   Kamera letí po krivke cez 3D scénu, vedľa nej žiari oranžová niť.
   Stanice: tvár z loga → dve g → garážová brána → 6 zón → roky → 3 kroky → úsmev.
   Text kapitol je v HTML (vľavo dole), scéna je len dekorácia v pozadí.
   ========================================================= */

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const mobileMQ = window.matchMedia('(max-width: 760px)');
const motion = root.classList.contains('motion');
const hasGsap = !!(window.gsap && window.ScrollTrigger);
const hasSplit = hasGsap && !!window.SplitText;

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const range = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

/* ---------- Dáta ---------- */
const ZONES = [
  { name: 'WORK', text: 'Každodenná práca marketingového tímu. Sem si sadneš, keď treba veci dotiahnuť do konca.', fx: .45, fy: .44, zoom: 2.1 },
  { name: 'CREATE', text: 'Tvorba kampaní, grafiky, videí a obsahu na sociálne siete. Tu vznikajú videá, grafiky a posty.', fx: .68, fy: .86, zoom: 2.2 },
  { name: 'THINK', text: 'Brainstorming, stratégia, plánovanie a vyhodnocovanie. Tu sa kreslí po stene a hľadá ten najlepší nápad.', fx: .13, fy: .24, zoom: 2.6 },
  { name: 'PRESENT', text: 'Prezentácia návrhov, videí, kampaní a výsledkov. Tu ukážeš, čo vzniklo.', fx: .38, fy: .30, zoom: 2.4 },
  { name: 'MEET', text: 'Stretnutia s vedením, kolegami, obchodom alebo partnermi. Za týmito dverami.', fx: .87, fy: .37, zoom: 2.4 },
  { name: 'CHILL', text: 'Neformálna komunikácia, oddych a kreatívne premýšľanie. Často práve tu príde najlepší nápad.', fx: .16, fy: .76, zoom: 2.1 },
];
const YEARS = [1939, 1960, 1976, 1998, 2026];
const LOGO = {
  leftG: 'M338 248V193C338 83 277 16 177 16S16 83 16 193V593C16 703 77 766 177 766S338 703 338 593V414H16',
  rightG: 'M338 193C338 83 399 16 499.5 16S661 83 661 193V593C661 703 600 766 499.5 766S338 703 338 593',
  bar: 'M338 414H661',
  pupilL: 'M230 491V643',
  pupilR: 'M569 491V643',
  smile: 'M10 858C80 953 210 961 338 961S596 953 666 858',
};

/* =======================================================
   SCROLL a KAPITOLY
   g = index kapitoly + priebeh v nej (0 … 7.99)
   ======================================================= */
let lenis = null;
if (motion && hasGsap && window.Lenis) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
if (hasGsap) gsap.registerPlugin(...[ScrollTrigger, hasSplit ? SplitText : null].filter(Boolean));

const pageY = (el) => {
  let y = 0;
  for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
  return y;
};
const sections = [...document.querySelectorAll('[data-ch]')];
let starts = [];
const measure = () => {
  const lead = window.innerHeight * 0.3;
  starts = sections.map((s, i) => (i === 0 ? 0 : pageY(s) - lead));
  if (lenis) lenis.resize();
};
measure();
window.addEventListener('resize', measure);
window.addEventListener('load', measure);
if (hasGsap) ScrollTrigger.addEventListener('refresh', measure);

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
const gFromY = (y) => {
  for (let i = sections.length - 1; i >= 0; i--) {
    if (y >= starts[i]) {
      const next = i + 1 < sections.length ? starts[i + 1] : maxScroll();
      return i + clamp((y - starts[i]) / Math.max(1, next - starts[i]), 0, 0.9999);
    }
  }
  return 0;
};
const yFromG = (g) => {
  const i = clamp(Math.floor(g), 0, sections.length - 1);
  const next = i + 1 < sections.length ? starts[i + 1] : maxScroll();
  return starts[i] + (g - i) * (next - starts[i]);
};
const currentG = () => gFromY(window.scrollY);

/* ---------- Skok na kapitolu: stmavnutie → okamžitý presun → rozjasnenie ---------- */
let snapCamera = false;
const scrollToY = (y, smoothly) => {
  if (lenis) { lenis.start(); lenis.scrollTo(y, { immediate: !smoothly, force: true, duration: 1.1 }); }
  else window.scrollTo({ top: y, behavior: smoothly && !reduceMotion ? 'smooth' : 'auto' });
};
const jumpTo = (y, done) => {
  if (!motion || !hasGsap) { scrollToY(y, false); snapCamera = true; if (done) done(); return; }
  gsap.timeline()
    .to('.dip', { opacity: 1, duration: .35, ease: 'power2.in' })
    .add(() => { scrollToY(y, false); snapCamera = true; ScrollTrigger.update(); updateHud(); })
    .to('.dip', { opacity: 0, duration: .65, ease: 'power2.out' }, '+=.1')
    .add(() => { if (done) done(); }, '-=.4');
};
document.querySelectorAll('a[data-jump]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    chapters.classList.remove('is-open');
    countBtn.setAttribute('aria-expanded', 'false');
    jumpTo(el.id === 'top' ? 0 : pageY(el));
  });
});

/* ---------- HUD: počítadlo, aktívna kapitola, priebeh ---------- */
const nowEl = document.querySelector('.hud__now');
const navLinks = [...document.querySelectorAll('[data-nav-link]')];
const railFill = document.querySelector('.chapters__rail span');
const hint = document.querySelector('.scroll-hint');
const pills = document.querySelector('.pills');
const chapters = document.querySelector('.chapters');
const countBtn = document.querySelector('.hud__count');
countBtn.addEventListener('click', () => {
  const open = chapters.classList.toggle('is-open');
  countBtn.setAttribute('aria-expanded', String(open));
});

let lastCh = -1;
const updateHud = () => {
  const g = currentG();
  const ch = Math.min(Math.floor(g), 6);
  if (ch !== lastCh) {
    lastCh = ch;
    nowEl.textContent = String(ch).padStart(2, '0');
    navLinks.forEach((a) => {
      const on = Number(a.dataset.navLink) === ch;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  if (railFill) railFill.style.transform = `scaleY(${clamp(window.scrollY / Math.max(1, maxScroll()), 0, 1)})`;
  hint.classList.toggle('is-gone', g > 0.25);
  pills.classList.toggle('is-gone', g >= 7.2); // na konci má tlačidlá samotná pätička
  updateZones(g);
  updateStory(g);
};
window.addEventListener('scroll', updateHud, { passive: true });

/* ---------- Zóny: index podľa scrollu, kliknutie prepne hneď ---------- */
const zonePills = [...document.querySelectorAll('.zone-pill')];
const zoneName = document.querySelector('.zone-now__name');
const zoneText = document.querySelector('.zone-now__text');
let zoneIdx = 0;
const zoneFromG = (g) => {
  if (g < 3 || g >= 4) return null;
  const k = (g - 3) * 6;
  const i = Math.floor(k);
  return Math.min(5, k - i > 0.8 ? i + 1 : i);
};
const setZone = (i) => {
  if (i === zoneIdx) return;
  zoneIdx = i;
  zonePills.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  zoneName.textContent = ZONES[i].name;
  zoneText.textContent = ZONES[i].text;
  if (motion && hasGsap) {
    if (hasSplit) {
      const s = SplitText.create(zoneName, { type: 'chars' });
      gsap.from(s.chars, { opacity: 0, yPercent: 50, duration: .6, stagger: .03, ease: 'power3.out', onComplete: () => s.revert() });
    }
    gsap.fromTo(zoneText, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out' });
  }
};
const updateZones = (g) => {
  const i = zoneFromG(g);
  if (i !== null) setZone(i);
};
zonePills.forEach((btn, i) => {
  btn.addEventListener('click', () => {
    setZone(i);
    scrollToY(yFromG(3 + (i + 0.3) / 6), false); // potichu na miesto zóny – kamera k nej hneď letí
  });
});

/* ---------- Príbeh: počítadlo rokov ---------- */
const yearEl = document.querySelector('.story-year');
const storyItems = [...document.querySelectorAll('.story-list li')];
let storyActive = -1;
const updateStory = (g) => {
  if (g < 4 || g >= 5) {
    if (g < 4 && storyActive !== 0) { storyActive = 0; storyItems.forEach((li, j) => li.classList.toggle('is-active', j === 0)); yearEl.textContent = YEARS[0]; yearEl.classList.remove('is-now'); }
    return;
  }
  const f = clamp((g - 4) * YEARS.length - 0.3, 0, YEARS.length - 1);
  const i = Math.floor(f);
  const next = Math.min(i + 1, YEARS.length - 1);
  yearEl.textContent = Math.round(lerp(YEARS[i], YEARS[next], smooth(f - i)));
  const active = Math.round(f);
  if (active !== storyActive) {
    storyActive = active;
    storyItems.forEach((li, j) => li.classList.toggle('is-active', j === active));
    yearEl.classList.toggle('is-now', active === YEARS.length - 1);
  }
};

/* =======================================================
   DIALÓGY: prihláška a kvíz (zamknutie scrollu spoľahlivo aj bez udalosti „close“)
   ======================================================= */
const unlock = () => {
  if (document.querySelector('dialog[open]')) return;
  root.classList.remove('has-dialog');
  if (lenis) { lenis.resize(); lenis.start(); }
};
const openDialog = (dlg) => {
  if (!dlg.open) dlg.showModal();
  root.classList.add('has-dialog');
  if (lenis) lenis.stop();
  if (motion && hasGsap) gsap.fromTo(dlg, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .55, ease: 'power3.out' });
};
const closeDialog = (dlg) => { if (dlg.open) dlg.close(); unlock(); };
document.querySelectorAll('dialog').forEach((dlg) => {
  new MutationObserver(unlock).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  dlg.addEventListener('close', unlock);
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeDialog(dlg)));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDialog(dlg); });
});

/* ---------- Prihláška ---------- */
const applyDlg = document.getElementById('prihlaska-okno');
const form = document.getElementById('prihlaska');
const prefill = ({ path, interest, role } = {}) => {
  if (path) { const r = [...form.querySelectorAll('input[name="cesta"]')].find((x) => x.value === path); if (r) r.checked = true; }
  if (interest) { const c = [...form.querySelectorAll('input[name="bavi"]')].find((x) => x.value === interest); if (c) c.checked = true; }
  if (role) form.querySelector('input[name="postava"]').value = role;
};
const openApply = (opts) => {
  prefill(opts);
  openDialog(applyDlg);
  setTimeout(() => form.querySelector('input[name="meno"]').focus(), 60);
};
document.querySelectorAll('[data-apply-open]').forEach((el) => {
  el.addEventListener('click', (e) => { e.preventDefault(); openApply({ path: el.dataset.path }); });
});

const toast = document.querySelector('.toast');
let toastTimer = 0;
const showToast = (msg, ms = 2600) => {
  toast.textContent = msg;
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), ms);
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const data = new FormData(form);
  const status = form.querySelector('.apply__status');
  const btn = form.querySelector('[type="submit"]');
  if (form.dataset.endpoint) {
    btn.disabled = true;
    status.textContent = 'Odosielam…';
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.textContent = 'gg! Prihláška je u nás. Ozveme sa ti na e-mail.';
      celebrate('gg! Prihláška je u nás.');
    } catch (err) {
      status.textContent = `Prihlášku sa nepodarilo odoslať. Skús to o chvíľu znova alebo nám napíš na ${form.dataset.mailto}.`;
    } finally { btn.disabled = false; }
    return;
  }
  const lines = [
    `Cesta: ${data.get('cesta')}`, `Meno: ${data.get('meno')}`, `E-mail: ${data.get('email')}`,
    data.get('telefon') && `Telefón: ${data.get('telefon')}`,
    data.get('skola') && `Škola: ${data.get('skola')}`,
    data.getAll('bavi').length && `Baví ma: ${data.getAll('bavi').join(', ')}`,
    data.get('odkaz') && `Profil / portfólio: ${data.get('odkaz')}`,
    data.get('postava') && `Postava z kvízu: ${data.get('postava')}`,
    data.get('sprava') && `\n${data.get('sprava')}`,
    '\nSúhlasím so spracovaním mojich osobných údajov na účely výberu do Ascensio Garage.',
  ].filter(Boolean);
  window.location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(`Prihláška do garáže – ${data.get('cesta')}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
  status.textContent = `Otvoril sa ti e-mail s vyplnenou prihláškou, stačí ho odoslať. Ak sa neotvoril, napíš nám na ${form.dataset.mailto}.`;
  celebrate('gg! Už len odoslať e-mail.');
});

/* ---------- Kvíz ---------- */
const QUIZ = [
  { q: 'Kde teraz si?', a: [['Na strednej škole', 'dual'], ['Na vysokej škole', 'ext'], ['Už tvorím na vlastnú päsť', 'ext']] },
  { q: 'Čo ťa baví najviac?', a: [['Natáčať a strihať videá', 'video'], ['Kresliť a robiť grafiku', 'design'], ['Sledovať trendy a sociálne siete', 'social'], ['Vymýšľať nápady a písať', 'ideas']] },
  { q: 'Tvoj mobil je plný…', a: [['rozstrihaných videí', 'video'], ['screenshotov pekného dizajnu', 'design'], ['memov a trendov', 'social'], ['poznámok s nápadmi', 'ideas']] },
  { q: 'V tíme si človek, ktorý…', a: [['drží kameru', 'video'], ['všetko vyladí, aby to vyzeralo dobre', 'design'], ['vie, čo u ľudí zaberie', 'social'], ['príde s nápadom', 'ideas']] },
];
const ROLES = {
  video: { name: 'Kamera v ruke', interest: 'Video', text: 'Natáčaš, strihaš a z obyčajného dňa v garáži spravíš reels, ktorý ľudia dopozerajú do konca.' },
  design: { name: 'Oko pre detail', interest: 'Dizajn', text: 'Postaráš sa, aby každý post, banner aj prezentácia vyzerali presne tak, ako majú.' },
  social: { name: 'Trendový radar', interest: 'Sociálne siete', text: 'Vieš, čo práve letí, ešte kým to letí. Pomôžeš nám s obsahom na sociálne siete.' },
  ideas: { name: 'Továreň na nápady', interest: 'Nápady a texty', text: 'Vymýšľaš koncepty, píšeš texty a na brainstormingu prídeš s tým, na čo ostatní ešte neprišli.' },
};
const PATHS = { dual: 'Študent duálu', ext: 'Externista' };
const LENS_D = 'M16 414V193C16 83 77 16 177 16S338 83 338 193C338 83 399 16 499.5 16S661 83 661 193V593C661 703 600 766 499.5 766S338 703 338 593C338 703 277 766 177 766S16 703 16 593ZM338 193V248M16 414H661M338 414V593';

async function makeStory(roleName, pathName) {
  const W = 1080; const H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  try { await Promise.all(['800 120px Dosis', '200 110px Dosis', '700 34px Dosis', '700 46px Manrope'].map((f) => document.fonts.load(f))); } catch (e) { /* náhradné písmo */ }
  ctx.fillStyle = '#131015'; ctx.fillRect(0, 0, W, H);
  const s = 0.78;
  ctx.save(); ctx.translate((W - 692 * s) / 2 + 8 * s, 330); ctx.scale(s, s);
  ctx.strokeStyle = '#fe6a00'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = '#fe6a00'; ctx.shadowBlur = 40;
  ctx.lineWidth = 32; ctx.stroke(new Path2D(LENS_D));
  ctx.lineWidth = 30; ctx.stroke(new Path2D('M230 491V643M569 491V643'));
  ctx.lineWidth = 25; ctx.stroke(new Path2D(LOGO.smile));
  ctx.restore();
  ctx.fillStyle = '#dad6cb'; ctx.textAlign = 'center';
  ctx.font = '700 46px Manrope, sans-serif'; ctx.fillText('Moja postava v garáži', W / 2, 230);
  let size = 136; ctx.font = `800 ${size}px Dosis, sans-serif`;
  while (ctx.measureText(roleName).width > W - 140 && size > 60) { size -= 4; ctx.font = `800 ${size}px Dosis, sans-serif`; }
  ctx.fillText(roleName, W / 2, 1300);
  ctx.fillStyle = '#fe6a00'; ctx.font = '700 46px Manrope, sans-serif'; ctx.fillText(`Cesta: ${pathName}`, W / 2, 1390);
  ctx.fillStyle = '#dad6cb'; ctx.font = '200 110px Dosis, sans-serif'; ctx.fillText('ascensio', W / 2, 1700);
  ctx.fillStyle = '#fe6a00'; ctx.font = '700 34px Dosis, sans-serif'; ctx.fillText('G A R A G E', W / 2, 1765);
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
}
async function shareStory(roleName, pathName, btn) {
  const label = btn.textContent; btn.textContent = 'Pripravujem…'; btn.disabled = true;
  try {
    const blob = await makeStory(roleName, pathName);
    const file = new File([blob], 'ascensio-garage-postava.png', { type: 'image/png' });
    if (window.matchMedia('(hover: none)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Moja postava v Ascensio Garage' }); return; } catch (err) { if (err.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  } finally { btn.textContent = label; btn.disabled = false; }
}

const quiz = document.getElementById('quiz');
const quizBody = quiz.querySelector('.quiz__body');
const quizBar = quiz.querySelector('.quiz__bar span');
let answers = [];
let result = null;
const quizIn = () => {
  if (!motion || !hasGsap) return;
  gsap.from(quizBody.children, { y: 20, opacity: 0, duration: .5, stagger: .06, ease: 'power3.out' });
  gsap.from(quizBody.querySelectorAll('.quiz__answer, .quiz__actions > *'), { y: 16, opacity: 0, duration: .45, stagger: .05, delay: .1, ease: 'power3.out' });
};
const showQuestion = (i) => {
  const item = QUIZ[i];
  quizBar.style.transform = `scaleX(${i / QUIZ.length})`;
  quizBody.innerHTML = `
    <p class="quiz__step">Otázka ${i + 1} zo ${QUIZ.length}</p>
    <p class="quiz__q" id="quiz-q">${item.q}</p>
    <div class="quiz__answers" role="group" aria-labelledby="quiz-q">
      ${item.a.map(([label, value], j) => `<button class="quiz__answer" type="button" data-val="${value}"><span class="quiz__key" aria-hidden="true">${'ABCD'[j]}</span><span>${label}</span></button>`).join('')}
    </div>`;
  quizBody.querySelector('.quiz__answer').focus();
  quizIn();
};
const showResult = () => {
  const scores = { video: 0, design: 0, social: 0, ideas: 0 };
  answers.slice(1).forEach((v, k) => { scores[v] += 1 + k * 0.01; });
  const role = ROLES[Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0]];
  const pathName = PATHS[answers[0]];
  result = { role, pathName };
  quizBar.style.transform = 'scaleX(1)';
  quizBody.innerHTML = `
    <p class="quiz__label">Tvoja postava</p>
    <p class="quiz__role">${role.name}</p>
    <p class="quiz__path">Cesta: ${pathName}</p>
    <p class="quiz__desc">${role.text}</p>
    <div class="quiz__actions">
      <button class="pill pill--solid" type="button" data-quiz-apply>Prihlásiť sa s touto postavou</button>
      <button class="pill" type="button" data-quiz-story>Uložiť obrázok na story</button>
      <button class="pill" type="button" data-quiz-again>Skúsiť znova</button>
    </div>`;
  quizBody.querySelector('[data-quiz-apply]').focus();
  quizIn();
};
document.querySelectorAll('[data-quiz-open]').forEach((b) => b.addEventListener('click', () => {
  answers = []; result = null; showQuestion(0); openDialog(quiz);
}));
quizBody.addEventListener('click', (e) => {
  const ans = e.target.closest('.quiz__answer');
  if (ans && !ans.disabled) {
    answers.push(ans.dataset.val);
    ans.classList.add('is-picked');
    quizBody.querySelectorAll('.quiz__answer').forEach((b) => { b.disabled = true; });
    setTimeout(() => (answers.length < QUIZ.length ? showQuestion(answers.length) : showResult()), motion ? 360 : 100);
    return;
  }
  if (!result) return;
  if (e.target.closest('[data-quiz-again]')) { answers = []; result = null; showQuestion(0); return; }
  const storyBtn = e.target.closest('[data-quiz-story]');
  if (storyBtn) { shareStory(result.role.name, result.pathName, storyBtn); return; }
  if (e.target.closest('[data-quiz-apply]')) {
    const r = result;
    closeDialog(quiz);
    openApply({ path: r.pathName, interest: r.role.interest, role: r.role.name });
  }
});
quiz.addEventListener('keydown', (e) => {
  if (!e.key || e.ctrlKey || e.metaKey || e.altKey) return;
  let idx = 'abcd'.indexOf(e.key.toLowerCase());
  if (idx < 0) idx = '1234'.indexOf(e.key);
  const btn = quizBody.querySelectorAll('.quiz__answer')[idx];
  if (idx >= 0 && btn && !btn.disabled) { e.preventDefault(); btn.click(); }
});

/* ---------- „gg“ ---------- */
let stage = null; // nastaví sa po načítaní 3D scény
function celebrate(msg) {
  showToast(msg || 'gg. Dobrá hra.');
  if (stage) stage.wink();
}
let lastG = 0;
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
  if (e.key && e.key.toLowerCase() === 'g') {
    const now = performance.now();
    if (now - lastG < 700) { celebrate(); lastG = 0; } else lastG = now;
  } else lastG = 0;
});

/* ---------- Kurzor ---------- */
const mouse = { x: 0, y: 0, nx: 0, ny: 0 };
window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  mouse.nx = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.ny = -((e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

if (canHover && motion && hasGsap) {
  const cursor = document.querySelector('.cursor');
  root.classList.add('has-cursor');
  cursor.classList.add('is-hidden');
  const xTo = gsap.quickTo(cursor, 'x', { duration: .35, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: .35, ease: 'power3' });
  let shown = false;
  const evaluate = (t) => {
    if (!(t instanceof Element)) return;
    const field = t.closest('input[type="text"], input[type="email"], input[type="tel"], textarea');
    const link = t.closest('a, button, label');
    cursor.classList.toggle('is-hidden', !!field);
    cursor.classList.toggle('is-link', !field && !!link);
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!shown) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); shown = true; }
    xTo(e.clientX); yTo(e.clientY);
    evaluate(e.target);
  }, { passive: true });
  window.addEventListener('scroll', () => { if (shown) evaluate(document.elementFromPoint(mouse.x, mouse.y)); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
}

/* =======================================================
   TEXT KAPITOL: písmená sa vynoria pri vstupe, rozpadnú pri odchode
   ======================================================= */
function initText() {
  if (!motion || !hasGsap) return;
  sections.forEach((sec) => {
    const copy = sec.querySelector('.ch__copy, .end__inner');
    // názov zóny sa delí na písmená zvlášť pri každej zmene zóny (setZone)
    const title = copy.querySelector('.ch__title:not(.zone-now__name), .end__title');
    const parts = copy.querySelectorAll('.ch__kicker, .ch__label, .ch__text, .zone-now__name, .zone-pills, .story-year, .story-list, .steps, .paths, .end__row, .end__bottom');
    const tl = gsap.timeline({ paused: true });
    if (title && hasSplit) {
      const split = SplitText.create(title, { type: 'words,chars' });
      tl.fromTo(split.chars, { opacity: 0, yPercent: 45 }, { opacity: 1, yPercent: 0, duration: .9, stagger: .016, ease: 'power3.out' }, 0);
    } else if (title) {
      tl.fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .9, ease: 'power3.out' }, 0);
    }
    if (parts.length) tl.fromTo(parts, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .8, stagger: .07, ease: 'power3.out' }, .2);
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 70%',
      end: 'bottom 30%',
      onEnter: () => tl.timeScale(1).play(),
      onEnterBack: () => tl.timeScale(1).play(),
      onLeave: () => tl.timeScale(1.7).reverse(),
      onLeaveBack: () => tl.timeScale(1.7).reverse(),
    });
  });
  ScrollTrigger.refresh();
}

/* ---------- Magnetické tlačidlá ---------- */
if (canHover && motion && hasGsap) {
  document.querySelectorAll('.pills .pill').forEach((btn) => {
    const x = gsap.quickTo(btn, 'x', { duration: .5, ease: 'power3' });
    const y = gsap.quickTo(btn, 'y', { duration: .5, ease: 'power3' });
    btn.addEventListener('mousemove', (e) => {
      const b = btn.getBoundingClientRect();
      x((e.clientX - b.left - b.width / 2) * .3);
      y((e.clientY - b.top - b.height / 2) * .4);
    });
    btn.addEventListener('mouseleave', () => gsap.to(btn, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1, .45)' }));
  });
}

/* =======================================================
   3D SCÉNA
   ======================================================= */
async function initStage(onProgress) {
  const canvas = document.querySelector('.stage__canvas');
  let THREE; let EffectComposer; let RenderPass; let UnrealBloomPass; let OutputPass;
  try {
    THREE = await import('three');
    onProgress(.35);
    [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ]);
    onProgress(.5);
  } catch (e) { return null; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  const isMobile = () => mobileMQ.matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.25 : 1.6));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const BG = 0x0a080b;
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.03);
  const camera = new THREE.PerspectiveCamera(isMobile() ? 62 : 50, window.innerWidth / window.innerHeight, 0.1, 120);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.15, 0.65, 0.32);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ORANGE = 0xff6a12;
  const HOT = 0xffd9bf;

  /* --- dráha kamery (z klesá dopredu) --- */
  const camPath = new THREE.CatmullRomCurve3([
    V(0, 0, 14), V(0, 0, 0), V(0, 0, -16), V(.7, .3, -28), V(0, 0, -40), V(0, .2, -52),
    V(-.5, 0, -64), V(.5, .2, -80), V(-.5, -.2, -96), V(.4, .1, -112), V(0, 0, -122),
    V(0, 0, -160), V(-.3, .2, -172), V(.3, 0, -184), V(0, 0, -196), V(0, 0, -232),
  ], false, 'centripetal');
  // tabuľka z → t (dráha je v z monotónna)
  const LUT = [];
  for (let i = 0; i <= 2000; i++) { const t = i / 2000; LUT.push([camPath.getPointAt(t).z, t]); }
  const tAtZ = (z) => {
    if (z >= LUT[0][0]) return 0;
    if (z <= LUT[LUT.length - 1][0]) return 1;
    let lo = 0; let hi = LUT.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (LUT[mid][0] > z) lo = mid; else hi = mid; }
    const [z0, t0] = LUT[lo]; const [z1, t1] = LUT[hi];
    return lerp(t0, t1, (z - z0) / (z1 - z0));
  };
  const at = (z) => camPath.getPointAt(tAtZ(z));

  /* --- niť: vlní sa okolo dráhy kamery --- */
  const threadPts = [];
  for (let i = 0; i <= 900; i++) {
    const t = i / 900;
    const p = camPath.getPointAt(t);
    threadPts.push(V(p.x + 2.1 * Math.sin(t * TAU * 6.5), p.y - 1.35 + .8 * Math.sin(t * TAU * 4 + 1.2), p.z));
  }
  const threadCurve = new THREE.CatmullRomCurve3(threadPts);
  const threadGeo = new THREE.TubeGeometry(threadCurve, 2600, .032, 6, false);
  const threadCore = new THREE.TubeGeometry(threadCurve, 2600, .012, 5, false);
  const thread = new THREE.Mesh(threadGeo, new THREE.MeshBasicMaterial({ color: ORANGE }));
  const core = new THREE.Mesh(threadCore, new THREE.MeshBasicMaterial({ color: HOT }));
  scene.add(thread, core);

  /* --- pomocníci: vzorkovanie SVG ciest loga do 3D --- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const holder = document.createElementNS(svgNS, 'svg');
  holder.setAttribute('width', '0'); holder.setAttribute('height', '0');
  holder.style.position = 'absolute';
  document.body.append(holder);
  const probe = document.createElementNS(svgNS, 'path');
  holder.append(probe);
  const sample = (d, step = 7) => {
    probe.setAttribute('d', d);
    const L = probe.getTotalLength();
    const n = Math.max(2, Math.ceil(L / step));
    const out = [];
    for (let i = 0; i <= n; i++) { const p = probe.getPointAtLength((i / n) * L); out.push(V((p.x - 338) / 100, -(p.y - 480) / 100, 0)); }
    return out;
  };
  // hustá lomená čiara (bez pretáčania v ostrých rohoch); uzavreté tvary hladko cez CatmullRom
  const tube = (pts, r, closed = false) => {
    if (closed) return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), Math.max(24, pts.length * 3), r, 6, true);
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    return new THREE.TubeGeometry(path, Math.max(24, pts.length * 2), r, 6, false);
  };

  // tvár: každá časť má vlastný stred otáčania
  const makeFace = (color = 0xff7a22) => {
    const mat = new THREE.MeshBasicMaterial({ color });
    const group = new THREE.Group();
    const pivot = (cx, cy, meshes) => {
      const g = new THREE.Group();
      g.position.set((cx - 338) / 100, -(cy - 480) / 100, 0);
      meshes.forEach((m) => { m.position.sub(g.position); g.add(m); });
      group.add(g);
      return g;
    };
    const part = (d, r = .08) => new THREE.Mesh(tube(sample(d), r), mat);
    const leftG = pivot(177, 391, [part(LOGO.leftG)]);
    const rightG = pivot(499.5, 391, [part(LOGO.rightG), part(LOGO.bar)]);
    const pupilL = pivot(230, 567, [part(LOGO.pupilL, .07)]);
    const pupilR = pivot(569, 567, [part(LOGO.pupilR, .07)]);
    const smile = pivot(338, 930, [part(LOGO.smile, .058)]);
    const base = { l: leftG.position.clone(), r: rightG.position.clone(), pl: pupilL.position.clone(), pr: pupilR.position.clone() };
    const meshes = [];
    group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    return { group, leftG, rightG, pupilL, pupilR, smile, base, meshes, mat };
  };

  // šošovka z loga (uzavretá krivka) a plocha v jej tvare pre fotky
  const lensPts = (w, h, n = 96) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU; const c = Math.cos(a); const s = Math.sin(a);
      pts.push(V((w / 2) * Math.sign(c) * Math.abs(c) ** (2 / 2.6), (h / 2) * Math.sign(s) * Math.abs(s) ** (2 / 2.6), 0));
    }
    return pts;
  };
  const lensRing = (w, h, r, color) => new THREE.Mesh(tube(lensPts(w, h), r, true), new THREE.MeshBasicMaterial({ color }));
  const lensFill = (w, h, map, tint = 0xbcb4aa) => {
    const shape = new THREE.Shape(lensPts(w, h).map((p) => new THREE.Vector2(p.x, p.y)));
    const geo = new THREE.ShapeGeometry(shape, 32);
    const pos = geo.attributes.position; const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color: tint, transparent: true }));
  };

  // text do textúry (roky, čísla krokov, tabuľa na bráne)
  const textPlane = (text, { font = '200 220px Dosis', color = '#bfb9ae', h = 1.4, w = 1024, ch = 300 } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = ch;
    const ctx = c.getContext('2d');
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, ch / 2 + 8);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry((h * w) / ch, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  };
  try { await Promise.all(['200 220px Dosis', '800 120px Dosis'].map((f) => document.fonts.load(f))); } catch (e) { /* náhradné písmo */ }
  onProgress(.6);

  const photo = await new THREE.TextureLoader().loadAsync('assets/img/interior.jpg').catch(() => null);
  if (photo) photo.colorSpace = THREE.SRGBColorSpace;
  onProgress(.85);
  const IMG_A = 839 / 895;
  const crop = (fx, fy, zoom, aspect) => {
    const t = photo.clone(); t.needsUpdate = true;
    const ch = 1 / zoom; const cw = Math.min(1, (ch * aspect) / IMG_A);
    t.repeat.set(cw, ch);
    t.offset.set(clamp(fx - cw / 2, 0, 1 - cw), clamp(1 - fy - ch / 2, 0, 1 - ch));
    return t;
  };

  /* --- STANICA 0–1: tvár z loga, ľavá šošovka je presne na dráhe kamery --- */
  const FACE_Z = -6;
  const face = makeFace();
  // bod vo vnútri ľavej šošovky (177, 300) má byť na dráhe → kamera ním preletí
  face.group.position.copy(at(FACE_Z)).add(V(-(177 - 338) / 100, (300 - 480) / 100, 0));
  scene.add(face.group);

  /* --- STANICA 2: garážová brána + fotka za ňou --- */
  const DOOR_Z = -42;
  const door = new THREE.Group();
  door.position.copy(at(DOOR_Z)).add(V(0, .4, 0));
  scene.add(door);
  const DW = 7.4; const DH = 5.2;
  const frame = new THREE.Mesh(tube([V(-DW / 2, -DH / 2, 0), V(-DW / 2, DH / 2, 0), V(DW / 2, DH / 2, 0), V(DW / 2, -DH / 2, 0)], .045), new THREE.MeshBasicMaterial({ color: ORANGE }));
  door.add(frame);
  const clipTop = new THREE.Plane(V(0, -1, 0), 0); // nič nad hornou hranou rámu
  const slats = new THREE.Group();
  const SL = 7;
  for (let i = 0; i < SL; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(DW - .1, DH / SL - .03, .08),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x221e27 : 0x29242f, clippingPlanes: [clipTop] }));
    slat.position.y = DH / 2 - (i + .5) * (DH / SL);
    slats.add(slat);
  }
  const sign = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#131015'; x.fillRect(0, 0, 1024, 256);
    x.strokeStyle = '#fe6a00'; x.lineWidth = 10; x.strokeRect(8, 8, 1008, 240);
    for (let i = -2; i < 40; i++) { x.fillStyle = '#fe6a00'; x.beginPath(); x.moveTo(i * 40, 22); x.lineTo(i * 40 + 20, 22); x.lineTo(i * 40 + 34, 44); x.lineTo(i * 40 + 14, 44); x.fill(); x.beginPath(); x.moveTo(i * 40, 212); x.lineTo(i * 40 + 20, 212); x.lineTo(i * 40 + 34, 234); x.lineTo(i * 40 + 14, 234); x.fill(); }
    x.font = '800 104px Dosis'; x.fillStyle = '#fe6a00'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('IDEAS IN PROGRESS', 512, 132);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(3.6, .9), new THREE.MeshBasicMaterial({ map: tex, clippingPlanes: [clipTop] }));
  })();
  sign.position.set(0, .1, .06);
  slats.add(sign);
  door.add(slats);
  let room = null;
  if (photo) {
    room = new THREE.Mesh(new THREE.PlaneGeometry(11, 11 / IMG_A), new THREE.MeshBasicMaterial({ map: photo, color: 0xa9a29a, transparent: true }));
    room.position.copy(at(DOOR_Z - 9)).add(V(0, .6, 0));
    scene.add(room);
  }

  /* --- STANICA 3: šesť šošoviek so zónami --- */
  const ZONE_Z = [-66, -76, -86, -96, -106, -116];
  const LW = 3.2; const LH = 5;
  const zoneObjs = ZONE_Z.map((z, i) => {
    const g = new THREE.Group();
    const side = i % 2 ? -1 : 1;
    g.position.copy(at(z)).add(V(side * (isMobile() ? .9 : 2.3), .3, 0));
    g.rotation.y = -side * .25;
    const ring = lensRing(LW, LH, .04, ORANGE);
    g.add(ring);
    if (photo) {
      const fill = lensFill(LW - .08, LH - .08, crop(ZONES[i].fx, ZONES[i].fy, ZONES[i].zoom, LW / LH));
      fill.position.z = -.01;
      g.add(fill);
    }
    const label = textPlane(ZONES[i].name, { font: '300 170px Dosis', h: .55, color: '#cfc9bd' });
    label.position.set(0, -LH / 2 - .55, 0);
    g.add(label);
    scene.add(g);
    return { g, ring, side };
  });

  /* --- STANICA 4: prstence rokov --- */
  const YEAR_Z = [-128, -136, -144, -152, -160];
  YEAR_Z.forEach((z, i) => {
    const g = new THREE.Group();
    g.position.copy(at(z));
    const last = i === YEAR_Z.length - 1;
    g.add(lensRing(6.4, 9.6, .03, last ? ORANGE : 0xa9a296));
    const label = textPlane(String(YEARS[i]), { h: 1.5, color: last ? '#fe6a00' : '#bfb9ae' });
    label.position.set(isMobile() ? 0 : -1.6, 3, 0);
    g.add(label);
    scene.add(g);
  });

  /* --- STANICA 5: tri kroky --- */
  const STEP_Z = [-170, -178, -186];
  const stepObjs = STEP_Z.map((z, i) => {
    const g = new THREE.Group();
    const side = i % 2 ? -1 : 1;
    g.position.copy(at(z)).add(V(side * (isMobile() ? .7 : 1.9), .4, 0));
    g.add(lensRing(2.4, 3.7, .04, ORANGE));
    const n = textPlane(String(i + 1), { font: '200 260px Dosis', h: 1.6, w: 512, ch: 320, color: '#dad6cb' });
    g.add(n);
    scene.add(g);
    return g;
  });

  /* --- STANICA 6: veľká usmiata tvár na konci --- */
  const END_Z = -222;
  const endFace = makeFace();
  endFace.group.scale.setScalar(1.15);
  endFace.group.position.copy(at(END_Z)).add(V(0, .4, 0));
  scene.add(endFace.group);

  /* --- čiastočky (prach vo svetle) --- */
  const sprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const dust = (count, size, spread) => {
    const pos = new Float32Array(count * 3); const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - .5) * spread; pos[i * 3 + 1] = (Math.random() - .5) * spread * .6; pos[i * 3 + 2] = 16 - Math.random() * 250;
      const warm = Math.random() < .25; const k = .35 + Math.random() * .65;
      col[i * 3] = (warm ? 1 : .86) * k; col[i * 3 + 1] = (warm ? .45 : .82) * k; col[i * 3 + 2] = (warm ? .12 : .76) * k;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ size, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  };
  const fine = dust(isMobile() ? 900 : 2200, .09, 26);
  const bokeh = dust(isMobile() ? 40 : 90, .9, 30);
  bokeh.material.opacity = .35;
  scene.add(fine, bokeh);

  /* --- kamera: kam sa pozerá a kde stojí podľa g --- */
  const dwellOffset = () => (isMobile() ? 9.5 : 8);
  const endLook = () => (isMobile() ? V(0, -4.5, 0) : V(-5.5, -2.5, 0)); // tvár vpravo hore nad textom
  const faceLook = () => (isMobile() ? V(1.8, -4.2, 0) : V(-6.2, -2.2, 0));
  const lookShift = () => (isMobile() ? V(0, -1.4, 0) : V(-1.5, -.3, 0)); // stanica vpravo hore, text vľavo dole
  const cameraFor = (g) => {
    const i = Math.floor(g); const p = g - i;
    switch (i) {
      // tvár vpravo od textu; pri prelete sa kamera pozrie rovno cez ľavú šošovku
      case 0: return { z: lerp(14, 11.5, p), look: at(FACE_Z).add(faceLook()), w: 1 };
      case 1: return p < .7
        ? { z: lerp(11.5, 4, smooth(p / .7)), look: at(FACE_Z).add(faceLook()), w: 1 - smooth(range(p, .45, .7)) }
        : { z: lerp(4, -18, smooth((p - .7) / .3)) };
      case 2: return { z: lerp(-18, ZONE_Z[0] + dwellOffset() + 3, smooth(p)) };
      case 3: {
        const k = clamp(p * 6, 0, 5.999); const zi = Math.floor(k); const f = k - zi;
        const move = smooth(range(f, .62, 1));
        const a = zoneObjs[zi]; const b = zoneObjs[Math.min(zi + 1, 5)];
        const z = lerp(ZONE_Z[zi] + dwellOffset(), ZONE_Z[Math.min(zi + 1, 5)] + dwellOffset(), move);
        const look = a.g.position.clone().lerp(b.g.position, move).add(lookShift());
        return { z, look, w: .9 - .5 * Math.sin(move * Math.PI) };
      }
      case 4: return { z: lerp(ZONE_Z[5] + 2, YEAR_Z[4] - 4, p) };
      case 5: {
        const k = clamp(p * 3, 0, 2.999); const si = Math.floor(k); const f = k - si;
        const move = smooth(range(f, .6, 1));
        const z = lerp(STEP_Z[si] + dwellOffset(), STEP_Z[Math.min(si + 1, 2)] + dwellOffset(), move);
        const look = stepObjs[si].position.clone().lerp(stepObjs[Math.min(si + 1, 2)].position, move).add(lookShift());
        return { z, look, w: .8 - .4 * Math.sin(move * Math.PI) };
      }
      case 6: return { z: lerp(STEP_Z[2] + 2, END_Z + 26, smooth(p)), look: endFace.group.position.clone().add(endLook()), w: smooth(p) * .8 };
      default: return { z: lerp(END_Z + 26, END_Z + 23, p), look: endFace.group.position.clone().add(endLook()), w: .8 };
    }
  };

  /* --- úvod: niť a tvár sa „nakreslia“ --- */
  const drawState = { thread: reduceMotion ? 1 : 0, face: reduceMotion ? 1 : 0 };
  const applyDraw = () => {
    threadGeo.setDrawRange(0, Math.floor(threadGeo.index.count * drawState.thread / 3) * 3);
    threadCore.setDrawRange(0, Math.floor(threadCore.index.count * drawState.thread / 3) * 3);
    face.meshes.forEach((m) => m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * drawState.face / 3) * 3));
  };
  applyDraw();

  /* --- slučka vykresľovania --- */
  const cam = { z: cameraFor(currentG()).z, look: V(0, 0, 0), mx: 0, my: 0 };
  let blinkUntil = 0; let nextBlink = performance.now() + 3000; let winkUntil = 0; let flash = 0;
  const pupil = { x: 0, y: 0 };
  const tmp = V(0, 0, 0);
  const clock = new THREE.Clock();

  const frame0 = () => {
    const t = clock.getElapsedTime();
    const now = performance.now();
    const g = currentG();
    const target = cameraFor(g);

    // kamera po dráhe (plynulo; pri skoku z menu okamžite)
    if (snapCamera || reduceMotion) { cam.z = target.z; snapCamera = false; } else cam.z += (target.z - cam.z) * .075;
    cam.mx += (mouse.nx - cam.mx) * .05; cam.my += (mouse.ny - cam.my) * .05;
    const pos = at(cam.z);
    camera.position.set(pos.x + cam.mx * .35, pos.y + cam.my * .22, pos.z);
    const ahead = at(cam.z - 8);
    const lookTarget = target.look ? ahead.clone().lerp(target.look, target.w ?? .8) : ahead;
    if (reduceMotion) cam.look.copy(lookTarget); else cam.look.lerp(lookTarget, .08);
    camera.lookAt(cam.look);

    // 0–1: tvár sa rozpadne na dve g a znovu spojí
    // koniec kapitoly 0: tvár sa rozpadne; kapitola 1: g sa k sebe otočia a spoja
    const p1 = g >= 1 && g < 2 ? g - 1 : (g >= 2 ? 1 : 0);
    const a = g < 1 ? smooth(range(g, .55, .999)) : (p1 < .38 ? 1 : 1 - smooth(range(p1, .38, .68)));
    face.leftG.position.set(face.base.l.x - a * 3.1, face.base.l.y + a * .7, 0);
    face.leftG.rotation.z = a * 1.75;
    face.rightG.position.set(face.base.r.x + a * 3.1, face.base.r.y - a * .7, 0);
    face.rightG.rotation.z = -a * 1.75;
    const shrink = Math.max(.001, 1 - a);
    face.smile.scale.setScalar(shrink);

    // zrenice sledujú kurzor, občas žmurkne
    pupil.x += (mouse.nx * .42 - pupil.x) * .08; pupil.y += (mouse.ny * .3 - pupil.y) * .08;
    if (now > nextBlink) { blinkUntil = now + 140; nextBlink = now + 2500 + Math.random() * 4000; }
    const blink = now < blinkUntil ? .08 : 1;
    const wink = now < winkUntil;
    [face, endFace].forEach((f) => {
      f.pupilL.position.set(f.base.pl.x + pupil.x, f.base.pl.y + pupil.y, 0);
      f.pupilR.position.set(f.base.pr.x + pupil.x, f.base.pr.y + pupil.y, 0);
      f.pupilL.scale.set(1, wink ? .08 : blink, 1);
      f.pupilR.scale.set(1, blink, 1);
    });
    face.pupilL.scale.multiplyScalar(shrink); face.pupilR.scale.multiplyScalar(shrink);
    endFace.smile.scale.set(1, g >= 7 || wink ? 1.35 : 1, 1);

    // 2: lamely brány sa zroluju hore, za nimi fotka garáže
    const d = g < 2 ? 0 : g >= 3 ? 1 : smooth(range(g - 2, .12, .62));
    clipTop.constant = door.position.y + DH / 2;
    slats.position.y = d * (DH + .3);
    if (room) {
      const dist = room.position.z - camera.position.z;
      room.material.opacity = clamp(1 - range(dist, -2.5, 1.5), 0, 1) * (g < 4 ? 1 : 0);
      room.visible = room.material.opacity > .01;
    }

    // 3: aktívna šošovka jemne pulzuje
    const zIdx = zoneFromG(g);
    zoneObjs.forEach((o, i) => {
      const on = zIdx === i;
      const s = on ? 1 + Math.sin(t * 2.2) * .015 : .94;
      o.g.scale.lerp(tmp.set(s, s, s), .1);
    });

    // čiastočky sa pomaly vznášajú
    fine.rotation.z = Math.sin(t * .05) * .06; fine.position.y = Math.sin(t * .2) * .2;
    bokeh.position.y = Math.sin(t * .13) * .5;

    // jemné „dýchanie“ nite
    flash = Math.max(0, flash - .02);
    bloom.strength = 1.1 + Math.sin(t * 1.3) * .06 + flash;

    composer.render();
  };

  const resize = () => {
    const w = window.innerWidth; const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.25 : 1.6));
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = isMobile() ? 62 : 50;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
  onProgress(1);

  if (reduceMotion) {
    // bez samovoľného pohybu: vykresliť len pri scrolle
    const once = () => frame0();
    window.addEventListener('scroll', once, { passive: true });
    window.addEventListener('resize', once);
    once();
  } else {
    renderer.setAnimationLoop(frame0);
  }

  return {
    playIntro(fast) {
      if (reduceMotion || !hasGsap) { drawState.thread = 1; drawState.face = 1; applyDraw(); return; }
      gsap.to(drawState, { thread: 1, duration: fast ? 1.2 : 3.2, ease: 'power2.inOut', onUpdate: applyDraw });
      gsap.to(drawState, { face: 1, duration: fast ? .9 : 2.2, delay: fast ? 0 : .5, ease: 'power2.inOut', onUpdate: applyDraw });
    },
    wink() { winkUntil = performance.now() + 700; flash = 1.2; },
  };
}

/* =======================================================
   ŠTART: loader → scéna → text
   ======================================================= */
const loader = document.querySelector('.loader');
const seen = root.classList.contains('intro-seen');
const counter = { v: 0, target: 0 };
const countEl = loader.querySelector('.loader__count');
const arc = loader.querySelector('.loader__arc');
const renderCount = () => {
  countEl.textContent = String(Math.round(counter.v)).padStart(3, '0');
  arc.style.strokeDashoffset = String(1 - counter.v / 100);
};
const onProgress = (p) => {
  counter.target = p * 100;
  if (hasGsap) gsap.to(counter, { v: counter.target, duration: .6, ease: 'power2.out', onUpdate: renderCount, overwrite: true });
  else { counter.v = counter.target; renderCount(); }
};

if (lenis && motion && !seen) lenis.stop();
onProgress(.1);
const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]) : Promise.resolve();
await fontsReady;
onProgress(.25);
stage = await initStage(onProgress).catch(() => null);
onProgress(1);
updateHud();

const start = () => {
  initText();
  if (stage) stage.playIntro(seen);
  if (lenis) lenis.start();
  try { sessionStorage.setItem('gg-intro', '1'); } catch (e) { /* súkromný režim */ }
};
if (motion && hasGsap && !seen) {
  gsap.timeline()
    .to(counter, { v: 100, duration: .4, onUpdate: renderCount })
    .to(loader, { opacity: 0, duration: .8, ease: 'power2.inOut' }, '+=.15')
    .add(() => { loader.remove(); start(); }, '-=.45');
} else {
  loader.remove();
  start();
}
