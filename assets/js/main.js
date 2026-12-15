/* =========================================================
   Ascensio Garage – interakcie a animácie
   Základ (vždy):   tvár sleduje kurzor, žmurkanie, úsmev pri CTA, „gg“, zóny
   Animácie (GSAP): loader-brána, pripnuté hero s páskami, skladanie loga,
                    prelet cez bránu, pripnuté zóny, počítadlo rokov, 3D vstupy
   Pri „obmedziť pohyb“ alebo bez GSAP ostáva statická verzia.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const isMobile = window.matchMedia('(max-width: 900px)');

  // poloha prvku v stránke podľa rozloženia – 3D náklony a zmenšenia sekcií ju neskreslia
  const pageY = (el) => {
    let y = 0;
    for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
    return y;
  };

  const LABELS = { top: 'Začiatok', 'o-garazi': 'O garáži', priestor: 'Priestor', pribeh: 'Príbeh', 'ako-na-to': 'Ako na to', 'pridaj-sa': 'Pridaj sa', prihlaska: 'Prihláška' };
  let jumpTransition = null; // nastaví animačná vrstva (šošovka cez obrazovku)

  // posun na prvok: blízko plynulo, ďaleko okamžitý skok cez prechod (bez prehrania animácií medzi tým)
  const goTo = (target, done, origin) => {
    const isSection = target !== 0 && target.matches('[data-nav], .hero');
    const y = target === 0 ? 0 : Math.max(0, pageY(target) - (isSection ? 0 : 90));
    const far = Math.abs(y - window.scrollY) > window.innerHeight * 1.2;
    const lenis = window.__lenis;
    if (lenis) lenis.resize(); // istota, že pozná aktuálnu výšku stránky
    if (lenis && far && jumpTransition) {
      jumpTransition(y, LABELS[target === 0 ? 'top' : target.id] || '', origin, done);
      return;
    }
    if (lenis) {
      lenis.start(); // napr. hneď po zatvorení kvízu, keď je Lenis ešte zastavený
      lenis.scrollTo(y, { duration: 1.1, force: true, onComplete: done });
      return;
    }
    const instant = reduceMotion.matches || far;
    window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
    if (done) setTimeout(done, instant ? 0 : 700);
  };

  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = root.classList.contains('motion') && hasGsap;
  if (!motion) {
    root.classList.remove('motion');
    const loader = document.querySelector('.loader');
    if (loader) loader.remove();
  }

  /* =======================================================
     1. TVÁR – oči sledujú kurzor / prst, občas žmurkne
     ======================================================= */
  const VIEW_W = 692;
  const LENS_CENTER = { l: [177, 590], r: [499.5, 590] };
  const PUPIL_REST = { l: [230, 567], r: [569, 567] };
  const REACH = [95, 62];

  const faces = [...document.querySelectorAll('.face')].map((svg) => ({
    svg,
    visible: true,
    eyes: [...svg.querySelectorAll('.face__eye')].map((el) => ({ el, side: el.dataset.eye, x: 0, y: 0 })),
  }));

  let pointer = null;
  let idleTimer = 0;
  let raf = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function onPointer(e) {
    pointer = { x: e.clientX, y: e.clientY };
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { pointer = null; kick(); }, 3500);
    kick();
  }
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });

  function tick() {
    raf = 0;
    let moving = false;
    for (const face of faces) {
      if (!face.visible) continue;
      const box = face.svg.getBoundingClientRect();
      let ox = null;
      let oy = null;
      if (pointer && box.width) {
        const scale = box.width / VIEW_W;
        const dx = pointer.x - (box.left + 346 * scale);
        const dy = pointer.y - (box.top + 594 * scale);
        const dist = Math.hypot(dx, dy) || 1;
        const pull = Math.min(dist / (box.width * 1.5 + 160), 1);
        ox = (dx / dist) * pull * REACH[0];
        oy = (dy / dist) * pull * REACH[1];
      }
      for (const eye of face.eyes) {
        const [lx, ly] = LENS_CENTER[eye.side];
        const [rx, ry] = PUPIL_REST[eye.side];
        const tx = ox === null ? 0 : lx + ox - rx;
        const ty = oy === null ? 0 : ly + oy - ry;
        let nx = eye.x + (tx - eye.x) * 0.16;
        let ny = eye.y + (ty - eye.y) * 0.16;
        if (Math.abs(tx - nx) < 0.2 && Math.abs(ty - ny) < 0.2) { nx = tx; ny = ty; } else { moving = true; }
        if (reduceMotion.matches) { nx = tx; ny = ty; }
        eye.x = nx;
        eye.y = ny;
        eye.el.style.transform = `translate(${nx.toFixed(2)}px, ${ny.toFixed(2)}px)`;
      }
    }
    if (moving) kick();
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const face = faces.find((f) => f.svg === entry.target);
        if (face) face.visible = entry.isIntersecting;
      }
      kick();
    });
    faces.forEach((f) => io.observe(f.svg));
  }

  function scheduleBlink(face) {
    setTimeout(() => {
      if (!reduceMotion.matches && face.visible && !document.hidden) {
        face.svg.classList.add('is-blink');
        setTimeout(() => face.svg.classList.remove('is-blink'), 140);
      }
      scheduleBlink(face);
    }, 2400 + Math.random() * 4200);
  }
  faces.forEach(scheduleBlink);

  /* =======================================================
     2. ÚSMEV pri CTA a easter egg „gg“
     ======================================================= */
  document.querySelectorAll('[data-happy]').forEach((el) => {
    const on = () => root.classList.add('is-happy');
    const off = () => root.classList.remove('is-happy');
    el.addEventListener('pointerenter', on);
    el.addEventListener('pointerleave', off);
    el.addEventListener('focus', on);
    el.addEventListener('blur', off);
  });

  const toast = document.querySelector('.toast');
  let ggTimer = 0;
  function gg(message) {
    root.classList.add('is-gg');
    toast.textContent = typeof message === 'string' ? message : 'gg. Dobrá hra.';
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    if (motion) {
      gsap.fromTo('.face', { rotation: 0 }, { rotation: 8, duration: .12, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 60%' });
    }
    clearTimeout(ggTimer);
    ggTimer = setTimeout(() => {
      root.classList.remove('is-gg');
      toast.classList.remove('is-visible');
    }, typeof message === 'string' ? 4200 : 2400);
  }
  let lastG = 0;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key && e.key.toLowerCase() === 'g') {
      const now = performance.now();
      if (now - lastG < 700) { gg(); lastG = 0; } else { lastG = now; }
    } else {
      lastG = 0;
    }
  });
  document.querySelectorAll('[data-gg]').forEach((el) => el.addEventListener('click', gg));

  /* =======================================================
     3. ZÓNY PRIESTORU – náhľad v tvare loga
     ======================================================= */
  const zoneButtons = [...document.querySelectorAll('.zone')];
  const glasses = document.querySelector('.glasses');
  let zonesST = null;   // ScrollTrigger, keď sú zóny pripnuté
  let selectIndex = () => {};

  if (zoneButtons.length && glasses) {
    const zoneName = glasses.querySelector('.glasses__zone');
    const zoneLine = glasses.querySelector('.glasses__line');
    const lens = glasses.querySelector('.glasses__lens--photo');
    const photo = lens.querySelector('img');
    const ghost = document.querySelector('.zones__ghost');
    const home = glasses.parentElement;
    let current = 0;

    // bod (u, v) fotky do stredu šošovky, okraj fotky nikdy nie je vidieť
    const focus = () => {
      const active = zoneButtons[current];
      const u = Number(active.dataset.fx) / 100;
      const v = Number(active.dataset.fy) / 100;
      const z = Number(active.dataset.z) || 1;
      const W = lens.clientWidth;
      const H = lens.clientHeight;
      const dw = photo.clientWidth;
      const dh = photo.clientHeight;
      if (!W || !H || !dw || !dh) return;
      const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
      const tx = clamp(W / 2 - z * u * dw, W - z * dw, 0);
      const ty = clamp(H / 2 - z * v * dh, H - z * dh, 0);
      photo.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z})`;
    };

    const place = () => {
      const active = zoneButtons[current];
      if (isMobile.matches) {
        if (glasses.parentElement !== active.parentElement) active.parentElement.append(glasses);
      } else if (glasses.parentElement !== home) {
        home.append(glasses);
      }
    };

    selectIndex = (i) => {
      if (i === current) return;
      const dir = i > current ? 1 : -1;
      current = i;
      const btn = zoneButtons[i];
      zoneButtons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      const name = btn.querySelector('.zone__name').textContent;
      zoneName.textContent = name;
      zoneLine.textContent = btn.dataset.line;
      if (ghost) ghost.textContent = name;
      place();
      focus();
      if (motion) {
        gsap.fromTo([zoneName, zoneLine], { yPercent: 70 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .55, stagger: .06, ease: 'power3.out', overwrite: true });
        gsap.fromTo('.glasses__lenses', { scale: .94, rotation: -2 * dir }, { scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1, .45)', overwrite: true });
        gsap.fromTo('.glasses__smile', { scaleY: 1.6 }, { scaleY: 1, duration: .7, ease: 'elastic.out(1, .4)', transformOrigin: '50% 0%', overwrite: true });
        if (ghost) gsap.fromTo(ghost, { xPercent: 12 * dir, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .8, ease: 'power3.out', overwrite: true });
      }
    };

    // v pripnutom režime: zóna sa prepne hneď a scroll sa potichu presunie na jej miesto
    // (žiadne prechádzanie cez ostatné zóny)
    const syncScroll = (i) => {
      if (!zonesST || !window.__lenis) return;
      const span = zonesST.end - zonesST.start;
      window.__lenis.scrollTo(zonesST.start + span * ((i + .5) / zoneButtons.length), { immediate: true, force: true });
    };

    zoneButtons.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        selectIndex(i);
        syncScroll(i);
      });
      btn.addEventListener('focus', () => {
        selectIndex(i);
        if (btn.matches(':focus-visible')) syncScroll(i); // pri prechádzaní klávesnicou
      });
      btn.addEventListener('pointerenter', () => { if (canHover.matches && !zonesST) selectIndex(i); });
    });

    isMobile.addEventListener('change', () => { place(); focus(); });
    window.addEventListener('resize', focus);
    if (photo.complete) focus(); else photo.addEventListener('load', focus);
    place();
  }

  /* =======================================================
     NAVIGÁCIA – zvýraznenie aktuálnej sekcie (lišta aj mobilný dock)
     ======================================================= */
  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  const navSections = [...document.querySelectorAll('[data-nav]')];
  const topCta = document.querySelector('.topbar__cta');
  let navPending = false;
  const updateNav = () => {
    navPending = false;
    const mark = window.innerHeight * 0.4;
    let current = null;
    for (const section of navSections) {
      if (section.getBoundingClientRect().top <= mark) current = section.dataset.nav;
    }
    navLinks.forEach((a) => {
      const on = a.dataset.navLink === current;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (topCta) topCta.classList.toggle('is-active', current === 'pridaj-sa');
  };
  window.addEventListener('scroll', () => { if (!navPending) { navPending = true; requestAnimationFrame(updateNav); } }, { passive: true });
  window.addEventListener('resize', updateNav);
  updateNav();

  /* =======================================================
     PRIHLÁŠKA – predvyplnenie cesty a odoslanie
     ======================================================= */
  const form = document.querySelector('.apply');
  const nameField = form ? form.querySelector('input[name="meno"]') : null;
  const prefill = ({ path, interest, role } = {}) => {
    if (!form) return;
    if (path) {
      const radio = [...form.querySelectorAll('input[name="cesta"]')].find((r) => r.value === path);
      if (radio) radio.checked = true;
    }
    if (interest) {
      const box = [...form.querySelectorAll('input[name="bavi"]')].find((c) => c.value === interest);
      if (box) box.checked = true;
    }
    if (role) form.querySelector('input[name="postava"]').value = role;
  };
  const goToForm = () => goTo(form, () => nameField && nameField.focus({ preventScroll: true }));

  if (form) {
    const status = form.querySelector('.apply__status');
    const submitBtn = form.querySelector('[type="submit"]');

    document.querySelectorAll('[data-path]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        prefill({ path: link.dataset.path });
        goToForm();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = new FormData(form);
      const endpoint = form.dataset.endpoint;

      // A) formulárová služba (napr. Formspree) – stačí vyplniť data-endpoint vo formulári
      if (endpoint) {
        submitBtn.disabled = true;
        status.textContent = 'Odosielam…';
        try {
          const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(String(res.status));
          form.reset();
          status.textContent = 'gg! Prihláška je u nás. Ozveme sa ti na e-mail.';
          gg('gg! Prihláška je u nás.');
        } catch (err) {
          status.textContent = `Prihlášku sa nepodarilo odoslať. Skús to o chvíľu znova alebo nám napíš na ${form.dataset.mailto}.`;
        } finally {
          submitBtn.disabled = false;
        }
        return;
      }

      // B) bez služby – otvorí e-mail s vyplnenou prihláškou
      const lines = [
        `Cesta: ${data.get('cesta')}`,
        `Meno: ${data.get('meno')}`,
        `E-mail: ${data.get('email')}`,
        data.get('telefon') && `Telefón: ${data.get('telefon')}`,
        data.get('skola') && `Škola: ${data.get('skola')}`,
        data.getAll('bavi').length && `Baví ma: ${data.getAll('bavi').join(', ')}`,
        data.get('odkaz') && `Profil / portfólio: ${data.get('odkaz')}`,
        data.get('postava') && `Postava z kvízu: ${data.get('postava')}`,
        data.get('sprava') && `\n${data.get('sprava')}`,
        '\nSúhlasím so spracovaním mojich osobných údajov na účely výberu do Ascensio Garage.',
      ].filter(Boolean);
      const subject = `Prihláška do garáže – ${data.get('cesta')}`;
      window.location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      status.textContent = `Otvoril sa ti e-mail s vyplnenou prihláškou, stačí ho odoslať. Ak sa neotvoril, napíš nám na ${form.dataset.mailto}.`;
      gg('gg! Už len odoslať e-mail.');
    });
  }

  /* =======================================================
     KVÍZ „Aká postava si?“ + obrázok na Instagram story
     ======================================================= */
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
  const SMILE_D = 'M10 858C80 953 210 961 338 961S596 953 666 858';

  // obrázok 1080 × 1920 pre story, kreslený priamo z geometrie loga
  async function makeStory(roleName, pathName) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    try {
      await Promise.all(['800 120px Dosis', '200 110px Dosis', '700 34px Dosis', '700 46px Manrope'].map((f) => document.fonts.load(f)));
    } catch (e) { /* použije sa náhradné písmo */ }

    ctx.fillStyle = '#fe6a00';
    ctx.fillRect(0, 0, W, H);

    const s = 0.78;
    ctx.save();
    ctx.translate((W - 692 * s) / 2 + 8 * s, 330 + 4 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = '#131015';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 32;
    ctx.stroke(new Path2D(LENS_D));
    ctx.lineWidth = 30;
    ctx.stroke(new Path2D('M230 491V643M569 491V643'));
    ctx.lineWidth = 25;
    ctx.stroke(new Path2D(SMILE_D));
    ctx.restore();

    ctx.fillStyle = '#131015';
    ctx.textAlign = 'center';
    ctx.font = '700 46px Manrope, sans-serif';
    ctx.fillText('Moja postava v garáži', W / 2, 230);
    let size = 136;
    ctx.font = `800 ${size}px Dosis, sans-serif`;
    while (ctx.measureText(roleName).width > W - 140 && size > 60) {
      size -= 4;
      ctx.font = `800 ${size}px Dosis, sans-serif`;
    }
    ctx.fillText(roleName, W / 2, 1300);
    ctx.font = '700 46px Manrope, sans-serif';
    ctx.fillText(`Cesta: ${pathName}`, W / 2, 1390);
    ctx.font = '200 110px Dosis, sans-serif';
    ctx.fillText('ascensio', W / 2, 1700);
    ctx.font = '700 34px Dosis, sans-serif';
    ctx.fillText('G A R A G E', W / 2, 1765);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  async function shareStory(roleName, pathName, btn) {
    const label = btn.textContent;
    btn.textContent = 'Pripravujem…';
    btn.disabled = true;
    try {
      const blob = await makeStory(roleName, pathName);
      const file = new File([blob], 'ascensio-garage-postava.png', { type: 'image/png' });
      const touch = window.matchMedia('(hover: none)').matches;
      if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Moja postava v Ascensio Garage' });
          return;
        } catch (err) {
          if (err.name === 'AbortError') return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } finally {
      btn.textContent = label;
      btn.disabled = false;
    }
  }

  const quiz = document.getElementById('quiz');
  if (quiz && typeof quiz.showModal === 'function') {
    const body = quiz.querySelector('.quiz__body');
    const bar = quiz.querySelector('.quiz__bar span');
    const faceTemplate = quiz.querySelector('.face--quiz');
    let answers = [];
    let result = null;

    const animateIn = () => {
      if (!motion) return;
      gsap.from(body.querySelectorAll('.quiz__step, .quiz__q, .quiz__label, .quiz__role, .quiz__path, .quiz__desc'), { y: 30, opacity: 0, duration: .5, stagger: .06, ease: 'power3.out' });
      gsap.from(body.querySelectorAll('.quiz__answer, .quiz__actions > *'), { y: 24, opacity: 0, scale: .96, duration: .5, stagger: .06, delay: .1, ease: 'back.out(1.6)' });
      const big = body.querySelector('.quiz__result-face');
      if (big) gsap.from(big, { scale: .3, rotation: -20, opacity: 0, duration: .9, ease: 'back.out(1.8)', transformOrigin: '50% 50%' });
    };

    const showQuestion = (i) => {
      const item = QUIZ[i];
      bar.style.transform = `scaleX(${i / QUIZ.length})`;
      body.innerHTML = `
        <p class="quiz__step">Otázka ${i + 1} zo ${QUIZ.length}</p>
        <p class="quiz__q" id="quiz-q">${item.q}</p>
        <div class="quiz__answers" role="group" aria-labelledby="quiz-q">
          ${item.a.map(([label, value], j) => `<button class="quiz__answer" type="button" data-val="${value}"><span class="quiz__key" aria-hidden="true">${'ABCD'[j]}</span><span>${label}</span></button>`).join('')}
        </div>`;
      body.querySelector('.quiz__answer').focus();
      animateIn();
    };

    const showResult = () => {
      const scores = { video: 0, design: 0, social: 0, ideas: 0 };
      answers.slice(1).forEach((v, k) => { scores[v] += 1 + k * 0.01; }); // neskoršia odpoveď rozhodne remízu
      const roleKey = Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0];
      const role = ROLES[roleKey];
      const pathName = PATHS[answers[0]];
      result = { role, pathName };
      bar.style.transform = 'scaleX(1)';
      body.innerHTML = `
        <div class="quiz__result">
          <div class="quiz__result-slot"></div>
          <div>
            <p class="quiz__label">Tvoja postava</p>
            <p class="quiz__role">${role.name}</p>
            <p class="quiz__path">Cesta: ${pathName}</p>
            <p class="quiz__desc">${role.text}</p>
            <div class="quiz__actions">
              <button class="btn btn--orange" type="button" data-quiz-apply>Prihlásiť sa s touto postavou</button>
              <button class="btn btn--ghost" type="button" data-quiz-story>Uložiť obrázok na story</button>
              <button class="link-btn" type="button" data-quiz-again>Skúsiť znova</button>
            </div>
          </div>
        </div>`;
      const face = faceTemplate.cloneNode(true);
      face.setAttribute('class', 'face quiz__result-face face--winking face--happy');
      body.querySelector('.quiz__result-slot').replaceWith(face);
      body.querySelector('[data-quiz-apply]').focus();
      animateIn();
    };

    const open = () => {
      answers = [];
      result = null;
      showQuestion(0);
      quiz.showModal();
      root.classList.add('has-dialog');
      if (window.__lenis) window.__lenis.stop();
      if (motion) gsap.fromTo(quiz, { y: 40, opacity: 0, scale: .96 }, { y: 0, opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.6)' });
    };

    document.querySelectorAll('[data-quiz-open]').forEach((btn) => btn.addEventListener('click', open));
    // upratanie po zatvorení: odomkne scroll stránky. Nespolieha sa len na udalosť „close“
    // (v niektorých prehliadačoch nepríde), preto aj priamo pri zatvorení a cez sledovanie atribútu open (napr. Esc).
    const cleanup = () => {
      if (!root.classList.contains('has-dialog')) return;
      root.classList.remove('has-dialog');
      if (window.__lenis) { window.__lenis.resize(); window.__lenis.start(); }
    };
    const closeQuiz = () => {
      if (quiz.open) quiz.close();
      cleanup();
    };
    new MutationObserver(() => { if (!quiz.open) cleanup(); }).observe(quiz, { attributes: true, attributeFilter: ['open'] });
    quiz.addEventListener('close', cleanup);
    quiz.querySelector('[data-quiz-close]').addEventListener('click', closeQuiz);
    quiz.addEventListener('click', (e) => { if (e.target === quiz) closeQuiz(); }); // klik mimo okna

    body.addEventListener('click', (e) => {
      const answer = e.target.closest('.quiz__answer');
      if (answer && !answer.disabled) {
        answers.push(answer.dataset.val);
        answer.classList.add('is-picked');
        body.querySelectorAll('.quiz__answer').forEach((b) => { b.disabled = true; });
        setTimeout(() => (answers.length < QUIZ.length ? showQuestion(answers.length) : showResult()), motion ? 380 : 120);
        return;
      }
      if (!result) return;
      if (e.target.closest('[data-quiz-again]')) { answers = []; result = null; showQuestion(0); return; }
      const storyBtn = e.target.closest('[data-quiz-story]');
      if (storyBtn) { shareStory(result.role.name, result.pathName, storyBtn); return; }
      if (e.target.closest('[data-quiz-apply]')) {
        prefill({ path: result.pathName, interest: result.role.interest, role: result.role.name });
        closeQuiz();
        goToForm();
      }
    });

    // klávesy A–D alebo 1–4 vyberú odpoveď
    quiz.addEventListener('keydown', (e) => {
      if (!e.key) return;
      const idx = 'abcd'.indexOf(e.key.toLowerCase()) >= 0 ? 'abcd'.indexOf(e.key.toLowerCase()) : '1234'.indexOf(e.key);
      if (idx < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      const btn = body.querySelectorAll('.quiz__answer')[idx];
      if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    });
  }

  /* =======================================================
     4. STATICKÁ BRÁNA (bez GSAP) – scroll → premenná --p
     ======================================================= */
  const door = document.querySelector('.door');
  if (door && !motion) {
    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    let pending = false;
    const update = () => {
      pending = false;
      if (reduceMotion.matches) { door.style.setProperty('--p', '1'); return; }
      const box = door.getBoundingClientRect();
      const travel = door.offsetHeight - window.innerHeight;
      const raw = Math.min(Math.max(-box.top / (travel * 0.7), 0), 1);
      door.style.setProperty('--p', easeInOut(raw).toFixed(4));
    };
    const request = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }

  if (!motion) return;

  /* =======================================================
     5. ANIMÁCIE (GSAP + ScrollTrigger + SplitText + Lenis)
     ======================================================= */
  const hasSplit = !!window.SplitText;
  gsap.registerPlugin(...[ScrollTrigger, hasSplit ? SplitText : null].filter(Boolean));

  /* ---------- Plynulý scroll ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    // pripnuté sekcie menia výšku stránky – Lenis si ju po každom prepočte znova zmeria
    ScrollTrigger.addEventListener('refresh', () => lenis.resize());
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // odkazy v rámci stránky idú plynulo (tlačidlá ciest [data-path] riešia prihlášku samé)
  document.querySelectorAll('a[href^="#"]:not(.skip):not([data-path])').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const el = id === 'top' ? 0 : document.getElementById(id);
      if (el === null) return;
      e.preventDefault();
      goTo(el, null, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null);
    });
  });

  /* ---------- Skok z menu: šošovka z miesta kliknutia → okamžitý skok → brána hore ---------- */
  const jumpEl = document.querySelector('.jump');
  const jumpLabel = jumpEl.querySelector('.jump__label');
  let jumping = false;
  jumpTransition = (y, label, origin, done) => {
    if (jumping) return;
    jumping = true;
    const ox = origin ? origin.x : window.innerWidth / 2;
    const oy = origin ? origin.y : window.innerHeight / 2;
    // elipsa v pomere šošovky z loga, dosť veľká, aby zakryla najvzdialenejší roh
    const dx = Math.max(ox, window.innerWidth - ox);
    const dy = Math.max(oy, window.innerHeight - oy);
    const rx = Math.ceil(Math.hypot(dx, dy / 1.55)) + 40;
    const ry = Math.ceil(rx * 1.55);
    jumpLabel.textContent = label;
    if (lenis) lenis.stop();
    gsap.timeline({ onComplete: () => { gsap.set(jumpEl, { display: 'none' }); jumping = false; } })
      .set(jumpEl, { display: 'grid', yPercent: 0, clipPath: `ellipse(0px 0px at ${ox}px ${oy}px)` })
      .set(jumpLabel, { yPercent: 0, opacity: 1 })
      .to(jumpEl, { clipPath: `ellipse(${rx}px ${ry}px at ${ox}px ${oy}px)`, duration: .55, ease: 'power3.in' })
      .from(jumpLabel, { yPercent: 120, opacity: 0, duration: .4, ease: 'power3.out' }, '-=.25')
      .add(() => {
        // skok pod zakrytou obrazovkou; animácie naviazané na scroll sa hneď dorovnajú
        if (lenis) { lenis.start(); lenis.scrollTo(y, { immediate: true, force: true }); } else window.scrollTo(0, y);
        ScrollTrigger.update();
        ScrollTrigger.getAll().forEach((st) => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
        updateNav();
      })
      .to(jumpLabel, { yPercent: -120, opacity: 0, duration: .3, ease: 'power2.in' }, '+=.12')
      .to(jumpEl, { yPercent: -100, duration: .75, ease: 'power4.inOut' }, '<.05')
      .add(() => { if (done) done(); }, '-=.35');
  };

  /* ---------- Horná lišta: ostáva viditeľná (prehľadnosť), ukazuje priebeh stránky ---------- */
  const progressBar = document.querySelector('.topbar__progress');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => gsap.set(progressBar, { scaleX: self.progress }),
  });

  /* ---------- Pomocník: odkrytie nadpisu po riadkoch ---------- */
  const revealLines = (el, vars = {}) => {
    if (!el) return;
    if (!hasSplit) {
      gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' }, ...vars });
      return;
    }
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 125,
        rotation: 5,
        transformOrigin: '0% 100%',
        duration: .9,
        stagger: .08,
        ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 92%' },
        ...vars,
      }),
    });
  };

  /* ---------- LOADER + vstup hero ---------- */
  const loader = document.querySelector('.loader');
  const seen = root.classList.contains('intro-seen');
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });

  if (loader && !seen) {
    if (lenis) lenis.stop();
    const num = loader.querySelector('.loader__num');
    const count = { v: 0 };
    intro
      .to(loader.querySelectorAll('.face__lens'), { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, 0)
      .to(loader.querySelectorAll('.face__smile'), { strokeDashoffset: 0, duration: .6, ease: 'power2.inOut' }, .95)
      .from(loader.querySelectorAll('.face__pop'), { scale: 0, duration: .35, stagger: .08, ease: 'back.out(3)' }, 1.2)
      .to(count, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(count.v); } }, 0)
      .to(loader.querySelector('.loader__bar span'), { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0)
      // brána sa zatrasie a vytiahne hore
      .to(loader, { keyframes: { y: [0, -14, -4, -22, -10] }, duration: .35, ease: 'none' }, '+=0.1')
      .to(loader, { yPercent: -100, duration: 1, ease: 'power4.inOut' })
      .add(() => {
        loader.remove();
        if (lenis) lenis.start();
        try { sessionStorage.setItem('gg-intro', '1'); } catch (e) { /* súkromný režim */ }
      });
  } else if (loader) {
    loader.remove();
  }

  // Vstup hero sa skladá až po načítaní fontu (riadky nadpisu sa delia podľa skutočného písma)
  const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  fontsReady.then(() => {
    const heroLines = hasSplit ? SplitText.create('.hero__title', { type: 'lines', mask: 'lines' }).lines : '.hero__title';
    const heroTl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .from(heroLines, { yPercent: 115, duration: 1, stagger: .1, ease: 'power4.out' }, 0)
      .from('.face--hero', { scale: .35, rotation: -18, opacity: 0, duration: 1.2, ease: 'back.out(1.7)', transformOrigin: '50% 50%' }, .1)
      .from('.tape', { xPercent: (i) => (i ? 40 : -40), opacity: 0, duration: 1.2, stagger: .12 }, .1)
      .from('.hero__lead, .hero__actions > *', { y: 26, opacity: 0, duration: .7, stagger: .08 }, .45)
      .from('.topbar', { y: -110, duration: .8, clearProps: 'transform' }, .45);
    gsap.set('.hero__grid, .hero__tapes', { opacity: 1 }); // CSS ich skrýva, kým sa animácia nepripraví

    // s loaderom štartuje hero tesne pred koncom vytiahnutia brány
    const startAt = intro.duration() - .55;
    if (loader && !seen && intro.time() < startAt) intro.call(() => heroTl.play(), null, startAt);
    else heroTl.play();
    ScrollTrigger.refresh();
  });

  const mm = gsap.matchMedia();

  /* ---------- HERO: kamera preletí cez šošovku loga, pásky odletia ---------- */
  mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, (ctx) => {
    const { mobile } = ctx.conditions;
    const hero = document.querySelector('.hero');
    const faceSvg = document.querySelector('.face--hero');
    const zoom = document.querySelector('.hero__zoom');
    const P = { x: 177, y: mobile ? 215 : 300 }; // bod vo vnútri ľavej šošovky (nad priečkou)
    const K = mobile ? 18 : 12;                   // koľkokrát sa priblíži
    let base = null;

    const float = gsap.to('.hero__float', { y: -16, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    let calm = false; // počas preletu tvár nepláva ani sa nenakláňa

    // viewBox, pri ktorom SVG na celú obrazovku presne prekryje malú tvár
    const measure = () => {
      gsap.set('.hero__float', { y: 0, rotationX: 0, rotationY: 0 });
      // obal tváre: jeho rozmer neovplyvní úvodná animácia samotného SVG (zväčšenie, otočenie)
      const r = faceSvg.parentElement.getBoundingClientRect();
      const h = hero.getBoundingClientRect();
      const z = zoom.getBoundingClientRect();
      const s = Math.min(r.width / 692, r.height / 990);
      const ox = r.left - h.left + (r.width - 692 * s) / 2;
      const oy = r.top - h.top + (r.height - 990 * s) / 2;
      return { x: -8 - ox / s, y: -4 - oy / s, w: z.width / s, h: z.height / s };
    };

    const state = { t: 0 };
    const render = () => {
      const t = state.t;
      if (t > .01 && !base) {
        base = measure();
        zoom.style.visibility = 'visible';
        faceSvg.style.visibility = 'hidden';
      } else if (t <= .01 && base) {
        base = null;
        zoom.style.visibility = '';
        faceSvg.style.visibility = '';
      }
      if (!base) return;
      const k = 1 + (K - 1) * t * t * t;   // priblíženie zrýchľuje
      const c = 1 - (1 - t) * (1 - t);     // stred sa presunie skôr, potom sa letí rovno dnu
      const w = base.w / k;
      const hh = base.h / k;
      const cx0 = base.x + base.w / 2;
      const cy0 = base.y + base.h / 2;
      const cx = cx0 + (P.x - cx0) * c;
      const cy = cy0 + (P.y - cy0) * c;
      zoom.setAttribute('viewBox', `${(cx - w / 2).toFixed(2)} ${(cy - hh / 2).toFixed(2)} ${w.toFixed(2)} ${hh.toFixed(2)}`);
    };
    const resetBase = () => { if (base) { base = null; render(); } };
    ScrollTrigger.addEventListener('refreshInit', resetBase);

    gsap.timeline({
      scrollTrigger: {
        trigger: hero, start: 'top top', end: mobile ? '+=70%' : '+=110%', scrub: .6, pin: true, anticipatePin: 1,
        onUpdate: (self) => {
          const next = self.progress > .005;
          if (next === calm) return;
          calm = next;
          if (calm) float.pause(); else float.resume();
        },
      },
    })
      // obal .hero__copy – úvodná animácia mení priehľadnosť jeho vnútra, nie jeho samotného
      .to('.hero__copy', { opacity: 0, ease: 'power1.in', duration: .4 }, 0)
      .to('.hero__title', { yPercent: -70, ease: 'power1.in', duration: .45 }, 0)
      .to('.hero__actions', { y: -70, ease: 'power1.in', duration: .35 }, 0)
      .to('.hero__scroll', { opacity: 0, duration: .1 }, 0)
      // pásky odletia dole za okraj hero (ten ich oreže)
      .to('.tape--a', { yPercent: 1100, rotation: -22, ease: 'power2.in', duration: .55 }, 0)
      .to('.tape--b', { yPercent: 1100, rotation: 18, ease: 'power2.in', duration: .55 }, 0)
      .set('.hero__tapes', { visibility: 'hidden' }, .55) // na mobile je hero vyššie ako obrazovka
      .to('.tape--a .tape__track', { xPercent: -22, ease: 'none', duration: 1 }, 0)
      .fromTo('.tape--b .tape__track', { xPercent: -22 }, { xPercent: 0, ease: 'none', duration: 1 }, 0)
      .to(state, { t: 1, ease: 'none', duration: 1, onUpdate: render }, 0);

    let off = () => {};
    if (!mobile && canHover.matches) {
      const rx = gsap.quickTo('.hero__float', 'rotationX', { duration: .8, ease: 'power3' });
      const ry = gsap.quickTo('.hero__float', 'rotationY', { duration: .8, ease: 'power3' });
      const move = (e) => { if (calm) return; ry((e.clientX / window.innerWidth - .5) * 26); rx(-(e.clientY / window.innerHeight - .5) * 18); };
      window.addEventListener('mousemove', move);
      off = () => window.removeEventListener('mousemove', move);
    }
    return () => {
      float.kill();
      off();
      ScrollTrigger.removeEventListener('refreshInit', resetBase);
      zoom.style.visibility = '';
      faceSvg.style.visibility = '';
    };
  });

  /* ---------- Sekcie sa otvárajú cez šošovku z loga až na celú obrazovku ----------
     Šošovka má veľkosť obrazovky (nie sekcie), takže funguje aj pri vysokých sekciách. */
  const lensReveal = (selector, mobile) => {
    const el = document.querySelector(selector);
    const from = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sx = mobile ? .1 : .3;
      const sy = mobile ? .09 : .13;
      const side = vw * sx;
      const top = vh * sy;
      const bottom = Math.max(0, el.offsetHeight - vh * (1 - sy));
      return `inset(${top}px ${side}px ${bottom}px ${side}px round ${(vw - 2 * side) / 2}px / ${vh * (1 - 2 * sy) * .34}px)`;
    };
    return gsap.fromTo(el, { clipPath: from }, {
      clipPath: 'inset(0px 0px 0px 0px round 0px / 0px)',
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true },
    });
  };

  /* ---------- MANIFEST: dve g sa k sebe otočia a spoja do tváre ---------- */
  mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, (ctx) => {
    const { mobile } = ctx.conditions;
    const build = document.querySelector('.face--build');
    const split = hasSplit ? SplitText.create('.manifest__big', { type: 'words' }) : null;
    const titleSplit = hasSplit ? SplitText.create('.manifest__title', { type: 'lines', mask: 'lines' }) : null;
    gsap.set(build.querySelector('.face__smile'), { strokeDasharray: '1 1.1', strokeDashoffset: 1.05 });
    const reach = mobile ? 180 : 360;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.manifest__stage', start: 'top top', end: mobile ? '+=90%' : '+=110%', scrub: .8, pin: true, anticipatePin: 1 },
    });
    tl.from(titleSplit ? titleSplit.lines : '.manifest__title', { yPercent: 115, duration: .35, stagger: .08, ease: 'power3.out' }, 0)
      .from('.build__l', { x: -reach, y: 60, rotation: -100, opacity: 0, transformOrigin: '50% 50%', duration: 1, ease: 'power2.out' }, 0)
      .from('.build__r', { x: reach, y: -60, rotation: 100, opacity: 0, transformOrigin: '50% 50%', duration: 1, ease: 'power2.out' }, 0)
      .from(build.querySelectorAll('.face__pop'), { scale: 0, duration: .2, stagger: .06, ease: 'back.out(3)' }, 1)
      .to(build.querySelector('.face__smile'), { strokeDashoffset: 0, duration: .35, ease: 'power2.inOut' }, 1.1)
      .fromTo(build, { scale: .92 }, { scale: 1, duration: .3, ease: 'back.out(2)', transformOrigin: '50% 50%' }, 1.35);
    if (split) tl.from(split.words, { opacity: .1, duration: .1, stagger: .045 }, .15);
    else tl.from('.manifest__big', { opacity: .1, duration: 1 }, .15);
    lensReveal('.manifest', mobile); // až po pripnutí, aby výška sekcie zahŕňala jeho dĺžku

    return () => { if (split) split.revert(); if (titleSplit) titleSplit.revert(); };
  });

  // fotka a text pod manifestom
  gsap.fromTo('.manifest__photo', { clipPath: 'inset(100% 0% 0% 0% round 50% / 34%)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 50% / 34%)', duration: 1.3, ease: 'power4.inOut',
    scrollTrigger: { trigger: '.manifest__more', start: 'top 85%' },
  });
  gsap.fromTo('.manifest__photo img', { scale: 1.35 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.manifest__more', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.manifest__body p', {
    y: 50, opacity: 0, duration: 1, stagger: .15, ease: 'power3.out',
    scrollTrigger: { trigger: '.manifest__body', start: 'top 88%' },
  });

  /* ---------- BRÁNA: zatrasie sa, vytiahne hore, prelet dovnútra, zelený prechod ---------- */
  if (door) {
    const doorTl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: door, start: 'top top', end: '+=210%', scrub: 1, pin: true, anticipatePin: 1 },
    });
    doorTl
      .to('.door__panel', { keyframes: { y: [0, -12, -3, -20, -8] }, duration: .25 }, 0)
      .to('.door__hint', { opacity: 0, duration: .15 }, .1)
      .fromTo('.door__media', { scale: 1.3 }, { scale: 1, duration: 1.2, ease: 'power1.out' }, .1)
      .to('.door__panel', { yPercent: -101, duration: 1, ease: 'power2.in' }, .25)
      .to('.door__sign', { rotation: -6, y: -40, duration: 1, ease: 'power2.in' }, .25)
      .fromTo('.door__title', { scale: 3.2, opacity: 0 }, { scale: 1, opacity: 1, duration: .7, ease: 'power3.out' }, 1.05)
      .to('.door__media', { scale: 1.22, duration: 1.2, ease: 'power1.inOut' }, 1.3)
      .from('.door__caption', { y: 60, opacity: 0, duration: .4, ease: 'power3.out' }, 1.35)
      .to('.door__title', { scale: .75, opacity: 0, duration: .5, ease: 'power2.in' }, 2)
      .to('.door__caption', { opacity: 0, duration: .3 }, 2.05)
      .fromTo('.door__wipe',
        { clipPath: 'inset(50% 50% 50% 50% round 50% / 34%)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0% / 0%)', duration: .8, ease: 'power3.in' }, 2.1);
  }

  /* ---------- ZÓNY: pripnuté na desktope, scroll prepína zóny ---------- */
  revealLines(document.querySelector('.zones__title'));
  mm.add('(min-width: 901px) and (min-height: 820px)', () => {
    root.classList.add('zones-pinned');
    const n = zoneButtons.length;
    const bar = document.querySelector('.zones__progress span');
    zonesST = ScrollTrigger.create({
      trigger: '.zones',
      start: 'top top',
      end: `+=${n * 35}%`,
      pin: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        gsap.set(bar, { scaleX: self.progress });
        selectIndex(Math.min(n - 1, Math.floor(self.progress * n)));
      },
    });
    ScrollTrigger.refresh();
    return () => { zonesST = null; root.classList.remove('zones-pinned'); };
  });
  gsap.from('.zone', {
    x: -60, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out',
    scrollTrigger: { trigger: '.zones__list', start: 'top 92%' },
  });
  gsap.from('.glasses', {
    scale: .6, rotation: 8, opacity: 0, duration: 1.2, ease: 'back.out(1.6)',
    scrollTrigger: { trigger: '.zones', start: 'top 60%' },
  });

  /* ---------- PRÍBEH: počítadlo rokov beží so scrollom ---------- */
  revealLines(document.querySelector('.story__title'));
  const storyItems = [...document.querySelectorAll('.story__item')];
  const counter = document.querySelector('.story__counter');
  mm.add('(min-width: 901px)', () => {
    const years = storyItems.map((li) => Number(li.dataset.year));
    const last = years.length - 1;
    const smooth = (t) => t * t * (3 - 2 * t);
    ScrollTrigger.create({
      trigger: '.story__list',
      start: 'top 55%',
      end: 'bottom 55%',
      onUpdate: (self) => {
        const f = self.progress * last;
        const i = Math.min(Math.floor(f), last);
        const next = Math.min(i + 1, last);
        const value = years[i] + (years[next] - years[i]) * smooth(f - i);
        counter.textContent = Math.round(value);
        const active = Math.round(f);
        storyItems.forEach((li, j) => li.classList.toggle('is-active', j === active));
        counter.classList.toggle('is-now', active === last);
      },
    });
    storyItems[0].classList.add('is-active');
    return () => storyItems.forEach((li) => li.classList.remove('is-active'));
  });
  // animuje sa celá položka; priehľadnosť textu (aktívny/neaktívny) riadi CSS
  storyItems.forEach((li) => {
    gsap.from(li, {
      y: 80, opacity: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: li, start: 'top 92%' },
    });
  });

  /* ---------- PRIDAJ SA: sekcia sa otvorí cez šošovku, postavy sa otočia ---------- */
  mm.add({ desktop: '(min-width: 721px)', mobile: '(max-width: 720px)' }, (ctx) => { lensReveal('.join', ctx.conditions.mobile); });
  const joinTitle = document.querySelector('.join__title');
  if (hasSplit) {
    SplitText.create(joinTitle, {
      type: 'chars,words',
      autoSplit: true,
      onSplit: (self) => gsap.from(self.chars, {
        yPercent: 120, rotation: 12, opacity: 0, duration: .8, stagger: .025, ease: 'back.out(2.2)',
        scrollTrigger: { trigger: joinTitle, start: 'top 88%' },
      }),
    });
  }
  gsap.from('.path', {
    rotationY: (i) => (i ? -75 : 75),
    opacity: 0,
    transformPerspective: 1200,
    transformOrigin: (i) => (i ? '100% 50%' : '0% 50%'),
    duration: 1.2,
    stagger: .15,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.join__paths', start: 'top 88%' },
  });
  gsap.from('.join__note', {
    scale: .6, rotation: -4, opacity: 0, duration: 1, ease: 'elastic.out(1, .5)',
    scrollTrigger: { trigger: '.join__note', start: 'top 95%' },
  });

  // 3D náklon kariet za myšou
  if (canHover.matches) {
    document.querySelectorAll('.path').forEach((card) => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      gsap.set(card, { transformPerspective: 900 });
      card.addEventListener('mousemove', (e) => {
        const b = card.getBoundingClientRect();
        ry(((e.clientX - b.left) / b.width - .5) * 10);
        rx(-((e.clientY - b.top) / b.height - .5) * 8);
      });
      card.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });

    // magnetické tlačidlá
    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      const x = gsap.quickTo(btn, 'x', { duration: .5, ease: 'power3' });
      const y = gsap.quickTo(btn, 'y', { duration: .5, ease: 'power3' });
      btn.addEventListener('mousemove', (e) => {
        const b = btn.getBoundingClientRect();
        x((e.clientX - b.left - b.width / 2) * .35);
        y((e.clientY - b.top - b.height / 2) * .45);
      });
      btn.addEventListener('mouseleave', () => {
        gsap.to(btn, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1, .4)' });
      });
    });
  }

  /* ---------- AKO NA TO: čiara sa natiahne, tváre vyskočia ---------- */
  revealLines(document.querySelector('.steps__title'));
  mm.add({ desktop: '(min-width: 721px)', mobile: '(max-width: 720px)' }, (ctx) => {
    lensReveal('.steps', ctx.conditions.mobile);
    const prop = ctx.conditions.mobile ? 'scaleY' : 'scaleX';
    gsap.fromTo('.steps__line span', { [prop]: 0 }, {
      [prop]: 1, ease: 'none',
      scrollTrigger: { trigger: '.steps__track', start: 'top 70%', end: 'bottom 55%', scrub: true },
    });
  });
  gsap.from('.step', {
    y: 70, opacity: 0, duration: .9, stagger: .15, ease: 'power3.out',
    scrollTrigger: { trigger: '.steps__track', start: 'top 88%' },
  });
  gsap.from('.face--step', {
    scale: 0, rotation: -25, duration: .9, stagger: .15, delay: .15, ease: 'back.out(2.2)', transformOrigin: '50% 50%',
    scrollTrigger: { trigger: '.steps__track', start: 'top 88%' },
  });

  /* ---------- PRIHLÁŠKA: formulár sa vysunie, polia za ním ---------- */
  gsap.from('.apply', {
    y: 90, rotation: -1.5, opacity: 0, duration: 1.1, ease: 'power3.out',
    scrollTrigger: { trigger: '.apply', start: 'top 88%' },
  });
  gsap.from('.apply .chip, .apply .field, .apply .consent', {
    y: 24, opacity: 0, duration: .6, stagger: .03, ease: 'power2.out',
    scrollTrigger: { trigger: '.apply', start: 'top 70%' },
  });

  /* ---------- KURZOR-ŠOŠOVKA: nad fotkami ukáže „príbeh“ vo farbách značky ---------- */
  if (canHover.matches) {
    const cursor = document.querySelector('.cursor');
    root.classList.add('has-cursor');
    cursor.classList.add('is-hidden');
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { ...pos };
    const LENS = { w: 200, h: 310 };
    const reveals = [...document.querySelectorAll('[data-reveal]')].map((el) => ({ el, img: el.querySelector('.reveal__story'), k: 0, on: false }));
    let shown = false;
    let activeReveal = null;
    let mode = '';

    const setMode = (next) => {
      if (next === mode) return;
      cursor.classList.remove('is-link', 'is-reveal', 'is-hidden');
      if (next) cursor.classList.add(`is-${next}`);
      mode = next;
    };

    // podľa prvku pod kurzorom: bodka, obrys nad odkazom, veľká šošovka nad fotkou, skrytý nad textovým poľom
    const evaluate = (t) => {
      if (!(t instanceof Element)) { setMode(''); return; }
      const field = t.closest('input[type="text"], input[type="email"], input[type="tel"], textarea');
      const rev = t.closest('[data-reveal]');
      const link = t.closest('a, button, label, summary');
      setMode(field ? 'hidden' : rev ? 'reveal' : link ? 'link' : '');
      cursor.classList.toggle('is-dark', !!t.closest('.join'));
      const state = rev ? reveals.find((r) => r.el === rev) : null;
      if (state !== activeReveal) {
        if (activeReveal) gsap.to(activeReveal, { k: 0, duration: .35, ease: 'power2.in', overwrite: true });
        if (state) gsap.to(state, { k: 1, duration: .55, ease: 'power3.out', overwrite: true });
        activeReveal = state;
      }
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!shown) { pos.x = target.x; pos.y = target.y; shown = true; }
      evaluate(e.target);
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { setMode('hidden'); shown = false; });

    // pri scrollovaní kolieskom sa myš nehýbe, ale obsah pod ňou áno – stav kurzora sa musí prepočítať
    // (scroll udalosť chodí najviac raz za snímok, takže stačí prepočítať priamo v nej)
    window.addEventListener('scroll', () => {
      if (shown) evaluate(document.elementFromPoint(target.x, target.y));
    }, { passive: true });

    gsap.ticker.add(() => {
      pos.x += (target.x - pos.x) * 0.22;
      pos.y += (target.y - pos.y) * 0.22;
      cursor.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      for (const r of reveals) {
        if (r.k <= 0.001) {
          if (r.on) { r.img.style.clipPath = 'inset(50% 50% 50% 50%)'; r.on = false; }
          continue;
        }
        r.on = true;
        // súradnice v rámci obrázka (zohľadní aj jeho zväčšenie cez transform)
        const box = r.img.getBoundingClientRect();
        if (!box.width) continue;
        const scale = r.img.offsetWidth / box.width;
        const W = r.img.offsetWidth;
        const H = r.img.offsetHeight;
        const lx = (pos.x - box.left) * scale;
        const ly = (pos.y - box.top) * scale;
        const hw = (LENS.w / 2) * r.k * scale;
        const hh = (LENS.h / 2) * r.k * scale;
        r.img.style.clipPath = `inset(${(ly - hh).toFixed(1)}px ${(W - lx - hw).toFixed(1)}px ${(H - ly - hh).toFixed(1)}px ${(lx - hw).toFixed(1)}px round 50% / 34%)`;
      }
    });
  }

  /* ---------- PÄTIČKA: obrie „gg“ vyrastie zo spodku, tvár žmurkne ---------- */
  revealLines(document.querySelector('.footer__quote'));
  gsap.fromTo('.footer__giant', { yPercent: 45, scaleY: .4, transformOrigin: '50% 100%' }, {
    yPercent: 0, scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top 88%', end: 'bottom bottom', scrub: true },
  });
  gsap.from('.face-btn', {
    scale: .4, rotation: -20, opacity: 0, duration: 1.1, ease: 'back.out(1.8)',
    scrollTrigger: { trigger: '.footer', start: 'top 85%' },
  });
  const footerFace = document.querySelector('.face--footer');
  ScrollTrigger.create({
    trigger: '.footer',
    start: 'bottom bottom+=20',
    onEnter: () => {
      footerFace.classList.add('is-wink');
      setTimeout(() => footerFace.classList.remove('is-wink'), 650);
    },
  });

  // po načítaní obrázkov prepočítať pozície pripnutých sekcií
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
