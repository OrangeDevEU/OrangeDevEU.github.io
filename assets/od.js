/* OrangeDev — скрипт внутрішніх сторінок (послуги, AI, про нас, контакти).
   Меню, випадаючі панелі, брелок на кнопці в шапці та тихе проявлення блоків (Motion). */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches; // телефон: коротший і тихіший рух
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // ---------- Мобільне меню ----------
  const menuBtn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (menuBtn && menu) {
    const lines = menuBtn.querySelectorAll('.menu-line');
    const labels = { open: menuBtn.dataset.open || menuBtn.getAttribute('aria-label'), close: menuBtn.dataset.close || menuBtn.getAttribute('aria-label') };
    let menuTimer;
    const setMenu = (open) => {
      clearTimeout(menuTimer);
      if (open) { menu.classList.remove('hidden'); void menu.offsetHeight; menu.classList.add('is-open'); }
      else { menu.classList.remove('is-open'); menuTimer = setTimeout(() => { if (!menu.classList.contains('is-open')) menu.classList.add('hidden'); }, 160); }
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? labels.close : labels.open);
      lines[0].style.transform = open ? 'translateY(4.5px) rotate(45deg)' : '';
      lines[1].style.transform = open ? 'translateY(-4.5px) rotate(-45deg)' : '';
    };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });
    document.addEventListener('click', (e) => { if (menuBtn.getAttribute('aria-expanded') === 'true' && !e.target.closest('header')) setMenu(false); });
    matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  // ---------- Випадаючі панелі: Esc закриває, панель не «прилипає» після кліку ----------
  document.querySelectorAll('.dd').forEach((dd) => {
    const close = () => { dd.classList.add('is-closed'); };
    dd.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); dd.querySelector('.dd-trigger').focus(); } });
    dd.addEventListener('pointerleave', () => dd.classList.remove('is-closed'));
    dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) dd.classList.remove('is-closed'); });
  });

  // ---------- Брелок на кнопці в шапці (лише миша) ----------
  const charm = document.getElementById('charm');
  const ctaWrap = document.getElementById('cta-wrap');
  if (charm && ctaWrap && finePointer && !reduce) {
    const arm = charm.querySelector('.charm-arm'), bob = charm.querySelector('.charm-bob'), spec = charm.querySelector('.charm-spec');
    const L1 = 15.5, L2 = 17.5, M1 = 0.35, M2 = 1, G = 2600, DAMP = 3.4, MAXW = 22, SUB = 4;
    let a1 = 0, a2 = 0, w1 = 0, w2 = 0, last = 0, raf = 0;
    const deriv = (a1, a2, w1, w2) => {
      const d = a1 - a2, den = 2 * M1 + M2 - M2 * Math.cos(2 * d);
      const n1 = -G * (2 * M1 + M2) * Math.sin(a1) - M2 * G * Math.sin(a1 - 2 * a2)
        - 2 * Math.sin(d) * M2 * (w2 * w2 * L2 + w1 * w1 * L1 * Math.cos(d));
      const n2 = 2 * Math.sin(d) * (w1 * w1 * L1 * (M1 + M2) + G * (M1 + M2) * Math.cos(a1) + w2 * w2 * L2 * M2 * Math.cos(d));
      return [n1 / (L1 * den), n2 / (L2 * den)];
    };
    const draw = () => {
      const r1 = -a1 * 57.29578, r2 = -(a2 - a1) * 57.29578;
      arm.style.transform = `rotate(${r1.toFixed(2)}deg)`;
      bob.style.transform = `rotate(${r2.toFixed(2)}deg)`;
      spec.style.transform = `rotate(${(-(r1 + r2)).toFixed(2)}deg)`;
    };
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016) / SUB;
      last = now;
      for (let i = 0; i < SUB; i++) {
        const [e1, e2] = deriv(a1, a2, w1, w2);
        w1 += e1 * dt; w2 += e2 * dt;
        const k = 1 - DAMP * dt; w1 *= k; w2 = w1 + (w2 - w1) * (1 - 1.5 * DAMP * dt);
        w1 = Math.max(-MAXW, Math.min(MAXW, w1)); w2 = Math.max(-MAXW, Math.min(MAXW, w2));
        a1 += w1 * dt; a2 += w2 * dt;
      }
      draw();
      if (Math.abs(a1) + Math.abs(a2) < 0.002 && Math.abs(w1) + Math.abs(w2) < 0.02) {
        a1 = a2 = w1 = w2 = 0; arm.style.transform = bob.style.transform = spec.style.transform = ''; raf = 0; return;
      }
      raf = requestAnimationFrame(step);
    };
    const push = (dx, k) => {
      const v = Math.max(-36, Math.min(36, dx)) * k;
      w1 += v * 0.11; w2 += v * 0.2;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    };
    charm.addEventListener('pointermove', (e) => push(e.movementX, 1), { passive: true });
    ctaWrap.firstElementChild.addEventListener('pointermove', (e) => push(e.movementX, 0.2), { passive: true });
  }

  // ---------- Проявлення: вступ першого екрана й блоки при прокрутці (Motion) ----------
  // Кінцевий стан задає клас .rv-done (opacity 1 !important), не чекаючи на бібліотеку: так у WebKit нічого не «застрягає».
  if (!root.classList.contains('motion-ok')) return;
  const finalize = (el) => { el.classList.add('rv-done'); el.getAnimations?.().forEach((x) => x.cancel()); };
  const settle = (els, ms) => {
    let tries = 0;
    const last = new Map();
    const check = () => {
      const left = els.filter((el) => {
        if (el.classList.contains('rv-done')) return false;
        const moving = (el.getAnimations?.() || []).some((x) => {
          const t = x.currentTime, prev = last.get(x);
          last.set(x, t);
          return x.playState === 'running' && t !== prev;
        });
        if (moving && tries < 12) return true;
        finalize(el);
        return false;
      });
      tries++;
      if (left.length) { els = left; setTimeout(check, 250); }
    };
    setTimeout(check, ms);
  };
  const allIn = () => root.querySelectorAll('[data-rv],[data-rv-hero],[data-rule] > *,.rv-rule').forEach(finalize);
  addEventListener('pageshow', (e) => { if (e.persisted) allIn(); });
  try {
    const { m } = window.ODM;
    const EASE = [0.23, 1, 0.32, 1];
    const heroEls = [...document.querySelectorAll('[data-rv-hero]')];
    if (root.classList.contains('touch-still')) {
      // Тачскрини: вступ робить CSS (.touch-still), тут лише страховка через 2,5 с.
      if (scrollY > 80) root.classList.add('t-done');
      else setTimeout(() => root.classList.add('t-done'), 2500);
    } else if (scrollY > 80) heroEls.forEach(finalize);
    else heroEls.forEach((el, i) => {
      const delay = 0.06 + i * 0.08;
      m.animate(el, { opacity: [0, 1], transform: ['translateY(18px)', 'none'] }, { duration: 0.85, delay, ease: EASE });
      settle([el], (delay + 0.85) * 1000 + 120);
    });

    document.querySelectorAll('[data-rule]').forEach((el) => {
      const line = document.createElement('span');
      line.className = 'rv-rule';
      line.setAttribute('aria-hidden', 'true');
      line.style.background = getComputedStyle(el).borderTopColor;
      el.style.borderTopColor = 'transparent';
      el.prepend(line);
    });

    let batch = [];
    const flush = () => {
      const els = batch.sort((x, y) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      batch = [];
      els.forEach((el, i) => {
        const d = Math.min(i, 6) * (coarse ? 0.05 : 0.07);
        if (el.matches('[data-rule]')) {
          const line = el.querySelector('.rv-rule');
          const kids = [...el.children].slice(1);
          m.animate(line, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 1, delay: d, ease: [0.77, 0, 0.175, 1] });
          m.animate(kids, { opacity: [0, 1], transform: ['translateY(14px)', 'none'] },
            { duration: 0.8, delay: m.stagger(0.07, { startDelay: d + 0.25 }), ease: EASE });
          settle([line, ...kids], (d + 1.2) * 1000 + 120);
          return;
        }
        const dur = coarse ? 0.55 : 0.8;
        m.animate(el, { opacity: [0, 1], transform: [coarse ? 'translateY(12px)' : 'translateY(22px)', 'none'] }, { duration: dur, delay: d, ease: EASE });
        settle([el], (d + dur) * 1000 + 120);
      });
    };
    m.inView('[data-rv],[data-rule]', (el) => {
      if (!batch.length) requestAnimationFrame(flush);
      batch.push(el);
    }, { amount: coarse ? 0.05 : 0.12 });
  } catch (e) {
    allIn();
    root.classList.remove('motion-ok');
  }
})();
