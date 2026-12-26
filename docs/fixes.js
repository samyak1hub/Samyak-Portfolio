(() => {
  'use strict';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINAL_STATS = [
    ['2,789', '56', '5 min'],
    ['15', '6', '12'],
    ['3', 'Voice + text', 'PDF']
  ];

  function snapStats(root = document) {
    const cards = Array.from(root.querySelectorAll('#work .project'));
    cards.forEach((card, idx) => {
      const target = FINAL_STATS[idx];
      if (!target) return;
      const nums = Array.from(card.querySelectorAll('.stats b'));
      nums.forEach((el, j) => {
        if (target[j] && el.textContent.trim() !== target[j]) {
          el.textContent = target[j];
        }
      });
    });
  }

  function settleAll(scope = document) {
    scope.querySelectorAll('.magic-bento__cell').forEach((cell) => {
      cell.setAttribute('data-state', 'in');
    });
    scope.querySelectorAll('.reveal').forEach((el) => {
      el.classList.add('is-settled');
      el.style.opacity = '1';
      el.style.filter = 'none';
      el.style.transform = 'none';
    });
    scope.querySelectorAll('.scroll-reveal-piece, .scroll-reveal-word').forEach((el) => {
      el.classList.add('is-settled');
      el.style.opacity = '1';
      el.style.filter = 'none';
      el.style.transform = 'none';
    });
  }

  function settleVisibleOrAbove() {
    const threshold = window.innerHeight + 160;
    document.querySelectorAll('.magic-bento__cell, .reveal').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= threshold) {
        if (el.classList.contains('magic-bento__cell')) {
          el.setAttribute('data-state', 'in');
        } else {
          el.classList.add('is-settled');
          el.style.opacity = '1';
          el.style.filter = 'none';
          el.style.transform = 'none';
        }
      }
    });
    document.querySelectorAll('.scroll-reveal-text').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= threshold) {
        el.querySelectorAll('.scroll-reveal-piece, .scroll-reveal-word').forEach((piece) => {
          piece.classList.add('is-settled');
          piece.style.opacity = '1';
          piece.style.filter = 'none';
          piece.style.transform = 'none';
        });
      }
    });
  }

  if (reduced) {
    window.addEventListener('DOMContentLoaded', () => {
      settleAll();
      snapStats();
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.classList.contains('magic-bento__cell')) {
            el.setAttribute('data-state', 'in');
          } else {
            el.classList.add('is-settled');
            el.style.opacity = '1';
            el.style.filter = 'none';
            el.style.transform = 'none';
          }
          io.unobserve(el);
        });
      },
      { rootMargin: '150px 0px', threshold: 0.01 }
    );

    const observeAll = () => {
      document.querySelectorAll('.magic-bento__cell, .reveal').forEach((el) => io.observe(el));
    };

    window.addEventListener('DOMContentLoaded', () => {
      observeAll();
      ensureMobileOpenSourceLink();
      setTimeout(() => {
        observeAll();
        ensureMobileOpenSourceLink();
      }, 600);
      setTimeout(() => {
        settleVisibleOrAbove();
        snapStats();
      }, 1200);
    });
  }

  function ensureMobileOpenSourceLink() {
    const list = document.querySelector('.bits-mobile-nav .sm-panel-list');
    if (!list || list.querySelector('a[href="#open-source"]')) return;
    const processLink = list.querySelector('a[href="#process"]');
    const processItem = processLink ? processLink.closest('li') : null;
    if (!processItem) return;
    const li = document.createElement('li');
    li.className = processItem.className;
    const a = document.createElement('a');
    a.className = processLink.className;
    a.href = '#open-source';
    a.setAttribute('aria-label', 'Open Source');
    const span = document.createElement('span');
    span.className = 'sm-panel-itemLabel';
    span.textContent = 'Open Source';
    a.appendChild(span);
    a.addEventListener('click', () => {
      const toggle = document.querySelector('.bits-mobile-nav .sm-toggle');
      const wrap = document.querySelector('.bits-mobile-nav .staggered-menu-wrapper');
      if (wrap?.hasAttribute('data-open') && toggle) toggle.click();
    });
    li.appendChild(a);
    processItem.after(li);
  }

  function handleAnchorJump() {
    requestAnimationFrame(() => {
      settleVisibleOrAbove();
      snapStats();
      setTimeout(() => {
        settleVisibleOrAbove();
        snapStats();
      }, 350);
    });
  }

  window.addEventListener('hashchange', handleAnchorJump);
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link) handleAnchorJump();
  });
  window.addEventListener('scroll', settleVisibleOrAbove, { passive: true });

  /* Deterministic #work carousel controls (legacy DOM kept hidden for experience.js) */
  window.addEventListener('DOMContentLoaded', () => {
    const slideHost = document.getElementById('slides');
    const slideCards = slideHost ? Array.from(slideHost.querySelectorAll('.project')) : [];
    const slideDots = Array.from(document.querySelectorAll('.slide-dots button'));
    const prevBtn = document.getElementById('prev');
    const nextBtn = document.getElementById('next');
    if (slideHost && slideCards.length) {
      let currentIdx = 0;
      const goSlide = (idx) => {
        currentIdx = Math.max(0, Math.min(slideCards.length - 1, idx));
        const targetLeft = slideCards[currentIdx].offsetLeft - slideHost.offsetLeft;
        slideHost.scrollTo({ left: targetLeft, behavior: reduced ? 'instant' : 'smooth' });
        slideDots.forEach((d, j) => d.setAttribute('aria-current', j === currentIdx ? 'true' : 'false'));
      };
      prevBtn?.addEventListener('click', (e) => {
        e.stopImmediatePropagation();
        goSlide(currentIdx - 1);
      }, true);
      nextBtn?.addEventListener('click', (e) => {
        e.stopImmediatePropagation();
        goSlide(currentIdx + 1);
      }, true);
      slideDots.forEach((dot, i) => {
        dot.addEventListener('click', (e) => {
          e.stopImmediatePropagation();
          goSlide(i);
        }, true);
      });
    }

    const copyFooterBtn = document.getElementById('copy-footer-email');
    const copyFooterStatus = document.getElementById('copy-footer-status');
    if (copyFooterBtn) {
      copyFooterBtn.addEventListener('click', async () => {
        const email = copyFooterBtn.dataset.email || 'founder@samyakdhawale.me';
        const original = copyFooterBtn.textContent;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(email);
          } else {
            const tmp = document.createElement('input');
            tmp.value = email;
            document.body.appendChild(tmp);
            tmp.select();
            document.execCommand('copy');
            tmp.remove();
          }
          copyFooterBtn.textContent = 'Copied!';
          if (copyFooterStatus) copyFooterStatus.textContent = `Copied ${email} to clipboard.`;
        } catch {
          copyFooterBtn.textContent = email;
          if (copyFooterStatus) copyFooterStatus.textContent = `Email address: ${email}`;
        }
        window.setTimeout(() => {
          copyFooterBtn.textContent = original;
          if (copyFooterStatus) copyFooterStatus.textContent = '';
        }, 2000);
      });
    }

    // Bento Grid visual preview banners for #archive cards (re-applies on filter/search)
    const archiveGrid = document.getElementById('archive-grid');
    const previewMap = {
      'UrbanTwinAI': { img: 'cases/urban-live.png', alt: 'UrbanTwinAI live preview' },
      'StockPredictAI': { img: 'cases/stock.webp', alt: 'StockPredictAI dashboard preview' },
      'HaqBol': { img: 'cases/haqbol.webp', alt: 'HaqBol app preview' },
      'filesure-cin-checker': { badge: 'TS', label: 'CIN / LLPIN Validator', tone: 'slate' },
      'Employee Management Portal': { badge: 'Java', label: 'Spring MVC · MySQL', tone: 'indigo' },
      'Random Weather': { badge: 'JS', label: 'UI Experiment', tone: 'sky' },
      'Counter App': { badge: 'JS', label: 'Micro-Interaction', tone: 'zinc' },
      'BMI Calculator': { badge: 'CSS', label: 'Practice Build', tone: 'amber' }
    };
    const enhanceArchiveBento = () => {
      if (!archiveGrid) return;
      archiveGrid.querySelectorAll(':scope > article').forEach((card) => {
        if (card.querySelector('.bento-media')) return;
        const titleEl = card.querySelector('h3');
        const key = titleEl ? titleEl.textContent.trim() : '';
        const meta = previewMap[key];
        const media = document.createElement('div');
        media.className = 'bento-media' + (meta && meta.tone ? ` bento-tone-${meta.tone}` : '');
        if (meta && meta.img) {
          const img = document.createElement('img');
          img.src = meta.img;
          img.alt = meta.alt || key;
          img.loading = 'lazy';
          media.appendChild(img);
        } else {
          const badge = document.createElement('span');
          badge.className = 'bento-badge';
          badge.textContent = (meta && meta.badge) || 'Code';
          const label = document.createElement('span');
          label.className = 'bento-label';
          label.textContent = (meta && meta.label) || key;
          media.append(badge, label);
        }
        card.prepend(media);
      });
    };
    if (archiveGrid) {
      enhanceArchiveBento();
      new MutationObserver(enhanceArchiveBento).observe(archiveGrid, { childList: true });
    }

    // Cursor-tracking spotlight on Technical Skills cards
    document.querySelectorAll('#about .constellation button').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
        btn.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    // SpaceEdu-style Featured Case Study switcher (#work #space-showcase)
    const spaceRoot = document.getElementById('space-showcase');
    if (spaceRoot) {
      const ORDER = ['urban', 'stock', 'haqbol'];
      const ITEMS = {
        urban: {
          idx: '01 / 03',
          eyebrow: 'CASE STUDY 01 · GEOSPATIAL & ML',
          name: 'URBANTWIN AI',
          short: 'URBANTWIN',
          lede: '3D Nagpur digital twin uniting OpenStreetMap footprints, SUMO traffic replay, and 5-minute congestion forecasting.',
          kpis: [['2,789', 'footprints'], ['56', 'features'], ['83.86%', 'test acc']],
          main: { text: 'LIVE DEMO', href: 'https://urbantwinai.samyakdhawale.me' },
          sub: { text: 'GITHUB', href: 'https://github.com/samyak1hub/UrbanTwinAI' },
          study: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/urbantwin.html' }
        },
        stock: {
          idx: '02 / 03',
          eyebrow: 'CASE STUDY 02 · FINANCIAL RESEARCH',
          name: 'STOCKPREDICT AI',
          short: 'STOCKPREDICT',
          lede: 'Streamlit research dashboard combining historical market charts, experimental LSTM forecasts, news sentiment, and portfolio tracking.',
          kpis: [['15', 'modules'], ['6', 'LSTM models'], ['12', 'stocks']],
          main: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/stockpredict.html' },
          sub: null,
          study: null
        },
        haqbol: {
          idx: '03 / 03',
          eyebrow: 'CASE STUDY 03 · SOCIAL IMPACT',
          name: 'HAQBOL',
          short: 'HAQBOL',
          lede: 'Voice-first wage tracking prototype for daily-wage workers supporting Hindi, Marathi, and English with PDF reports.',
          kpis: [['3', 'languages'], ['Voice + text', 'input'], ['PDF', 'reports']],
          main: { text: 'GITHUB', href: 'https://github.com/samyak1hub/HaqBol' },
          sub: null,
          study: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/haqbol.html' }
        }
      };

      const eyebrowEl = document.getElementById('space-eyebrow');
      const titleEl = document.getElementById('space-title');
      const ledeEl = document.getElementById('space-lede');
      const kpisEl = document.getElementById('space-kpis');
      const mainCta = document.getElementById('space-main-cta');
      const subCta = document.getElementById('space-sub-cta');
      const studyCta = document.getElementById('space-study-cta');
      const hintEl = document.getElementById('space-hint');
      const orbL = spaceRoot.querySelector('.space-orb-l');
      const orbR = spaceRoot.querySelector('.space-orb-r');
      const labelL = document.getElementById('space-label-l');
      const labelR = document.getElementById('space-label-r');
      const layers = Array.from(spaceRoot.querySelectorAll('.space-sky-layer'));
      const stepBtns = Array.from(spaceRoot.querySelectorAll('.space-progress-dots button'));
      const workSection = document.getElementById('work');
      let current = 'urban';

      const setLink = (el, cfg) => {
        if (!el) return;
        if (cfg) {
          el.hidden = false;
          el.textContent = cfg.text;
          el.href = cfg.href;
        } else {
          el.hidden = true;
        }
      };

      const triggerSlideAnim = (dir) => {
        if (reduced) return;
        spaceRoot.classList.remove('is-anim-next', 'is-anim-prev');
        void spaceRoot.offsetWidth;
        spaceRoot.classList.add(dir >= 0 ? 'is-anim-next' : 'is-anim-prev');
      };

      const showProject = (next, forceDir) => {
        if (!ITEMS[next] || next === current) return;
        const prevIdx = ORDER.indexOf(current);
        const nextIdx = ORDER.indexOf(next);
        const dir = typeof forceDir === 'number' ? forceDir : nextIdx - prevIdx;
        current = next;
        const item = ITEMS[next];
        layers.forEach((layer) => {
          const idx = ORDER.indexOf(layer.dataset.project);
          layer.classList.toggle('is-active', layer.dataset.project === next);
          layer.classList.toggle('is-past', idx < nextIdx);
        });
        if (eyebrowEl) eyebrowEl.textContent = item.eyebrow;
        if (titleEl) titleEl.textContent = item.name;
        if (ledeEl) ledeEl.textContent = item.lede;
        if (hintEl) hintEl.textContent = `Scroll or click either orb to switch · ${item.idx}`;
        if (kpisEl) {
          kpisEl.replaceChildren();
          item.kpis.forEach(([val, lbl]) => {
            const span = document.createElement('span');
            const b = document.createElement('b');
            b.textContent = val;
            span.append(b, ` ${lbl}`);
            kpisEl.appendChild(span);
          });
        }
        setLink(mainCta, item.main);
        setLink(subCta, item.sub);
        setLink(studyCta, item.study);
        stepBtns.forEach((btn, i) => btn.setAttribute('aria-current', i === nextIdx ? 'true' : 'false'));

        const rest = ORDER.filter((id) => id !== next);
        [[orbL, labelL, rest[0]], [orbR, labelR, rest[1]]].forEach(([orb, lbl, id]) => {
          if (orb) {
            orb.dataset.target = id;
            orb.setAttribute('aria-label', `Show ${ITEMS[id].name}`);
            orb.querySelectorAll('img').forEach((img) => {
              img.classList.toggle('is-shown', img.dataset.project === id);
            });
          }
          if (lbl) {
            lbl.dataset.target = id;
            lbl.textContent = ITEMS[id].short;
          }
        });
        triggerSlideAnim(dir);
      };

      const scrollToProject = (id) => {
        const idx = ORDER.indexOf(id);
        if (idx < 0) return;
        showProject(id);
        if (workSection && !reduced) {
          const span = Math.max(0, workSection.offsetHeight - window.innerHeight);
          if (span > 40) {
            const stops = [0.06, 0.5, 0.94];
            const top = workSection.getBoundingClientRect().top + window.scrollY + span * stops[idx];
            window.scrollTo({ top, behavior: 'smooth' });
          }
        }
      };

      // Set initial targets without skipping DOM sync
      orbL.dataset.target = 'stock';
      labelL.dataset.target = 'stock';
      orbR.dataset.target = 'haqbol';
      labelR.dataset.target = 'haqbol';

      [orbL, orbR, labelL, labelR].forEach((el) => {
        if (!el) return;
        el.addEventListener('click', () => scrollToProject(el.dataset.target));
      });
      stepBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.step);
          if (ORDER[idx]) scrollToProject(ORDER[idx]);
        });
      });

      // Scroll-driven planet switching & parallax drift
      if (workSection && !reduced) {
        let ticking = false;
        const onWorkScroll = () => {
          ticking = false;
          const span = workSection.offsetHeight - window.innerHeight;
          if (span <= 20) return;
          const rect = workSection.getBoundingClientRect();
          const p = Math.max(0, Math.min(1, -rect.top / span));
          spaceRoot.style.setProperty('--space-p', p.toFixed(4));
          spaceRoot.style.setProperty('--orb-drift', ((p - 0.5) * 2).toFixed(4));
          const targetId = p < 0.33 ? ORDER[0] : p < 0.67 ? ORDER[1] : ORDER[2];
          if (targetId !== current) showProject(targetId);
        };
        const queueScroll = () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(onWorkScroll);
          }
        };
        window.addEventListener('scroll', queueScroll, { passive: true });
        window.addEventListener('resize', queueScroll, { passive: true });
        onWorkScroll();
      }
    }
  });
})();
