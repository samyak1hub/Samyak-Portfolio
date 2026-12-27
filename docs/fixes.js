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
      enhanceNavigationAndSkills();
      setTimeout(() => {
        observeAll();
        ensureMobileOpenSourceLink();
        enhanceNavigationAndSkills();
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

  function enhanceNavigationAndSkills() {
    // The looping technology strip duplicates the actual skill cards.
    const loop = document.querySelector('.bits-technology-loop');
    if (loop) loop.setAttribute('aria-hidden', 'true');
    const list = document.querySelector('.bits-mobile-nav .sm-panel-list');
    if (!list || list.querySelector('[data-resume-link]')) return;
    const template = list.querySelector('li');
    const originalLink = template?.querySelector('a');
    if (!template || !originalLink) return;
    const li = document.createElement('li');
    li.className = template.className;
    const link = document.createElement('a');
    link.className = originalLink.className;
    link.href = 'resume.pdf';
    link.target = '_blank';
    link.rel = 'noopener';
    link.dataset.resumeLink = 'true';
    const label = document.createElement('span');
    label.className = 'sm-panel-itemLabel';
    label.textContent = 'Résumé';
    link.appendChild(label);
    li.appendChild(link);
    list.appendChild(li);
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
    // The visual archive is rendered separately from the fallback grid.
    // Label private-source cards as contact links in both presentations.
    const archiveSection = document.getElementById('archive');
    const labelPrivateProject = () => {
      archiveSection?.querySelectorAll('a[href="#contact"]').forEach(link => {
        if (!link.querySelector('h3') || !link.textContent.includes('Employee Management Portal')) return;
        link.removeAttribute('target');
        const label = link.querySelector('.bits-card-link');
        if (label && label.textContent !== 'Request project details') label.textContent = 'Request project details';
      });
    };
    if (archiveSection) {
      labelPrivateProject();
      new MutationObserver(labelPrivateProject).observe(archiveSection, { childList: true, subtree: true });
    }

    // Cursor-tracking spotlight on Technical Skills cards
    document.querySelectorAll('#about .constellation button').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
        btn.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    // SpaceEdu original planet layout + smooth physical glide switcher (#work)
    // The expanding UrbanTwin preview needs its own document flow after the
    // entire sticky showcase, not inside the planet scroll track.
    const workTrack = document.getElementById('work');
    if (workTrack) {
      const movePreview = () => {
        const preview = workTrack.querySelector(':scope > .bits-expand-host');
        if (!preview) return false;
        workTrack.insertAdjacentElement('afterend', preview);
        return true;
      };
      if (!movePreview()) {
        const observer = new MutationObserver(() => { if (movePreview()) observer.disconnect(); });
        observer.observe(workTrack, { childList: true });
      }
    }
    const spaceRoot = document.getElementById('space-showcase');
    if (spaceRoot) {
      const ORDER = ['urban', 'stock', 'haqbol'];
      const ITEMS = {
        urban: {
          eyebrow: '01 · GEOSPATIAL & ML',
          name: 'URBANTWIN AI',
          short: 'URBANTWIN',
          lede: 'A 3D Nagpur digital twin uniting OpenStreetMap geometry, SUMO traffic replay, and 5-minute congestion forecasting.',
          kpis: [['2,789', 'pilot buildings'], ['56', 'features'], ['83.06%', 'simulation accuracy · night fallback']],
          main: { text: 'LIVE DEMO', href: 'https://urbantwinai.samyakdhawale.me' },
          sub: { text: 'GITHUB', href: 'https://github.com/samyak1hub/UrbanTwinAI' },
          study: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/urbantwin.html' }
        },
        stock: {
          eyebrow: '02 · FINANCIAL RESEARCH',
          name: 'STOCKPREDICT',
          short: 'STOCKPREDICT',
          lede: 'A Streamlit research dashboard pairing historical market charts with LSTM forecasts, sentiment, and portfolio tracking.',
          kpis: [['15', 'modules'], ['6', 'LSTM models'], ['12', 'stocks']],
          main: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/stockpredict.html' },
          sub: null,
          study: null
        },
        haqbol: {
          eyebrow: '03 · SOCIAL IMPACT',
          name: 'HAQBOL',
          short: 'HAQBOL',
          lede: 'A voice-first wage ledger for daily-wage workers in Hindi, Marathi, and English with instant PDF summaries.',
          kpis: [['3', 'languages'], ['Voice + text', 'input'], ['PDF', 'reports']],
          main: { text: 'GITHUB', href: 'https://github.com/samyak1hub/HaqBol' },
          sub: null,
          study: { text: 'CASE STUDY', href: 'https://samyak-portfolio.onrender.com/haqbol.html' }
        }
      };

      const nodes = Array.from(spaceRoot.querySelectorAll('.space-planet-node'));
      const layers = Array.from(spaceRoot.querySelectorAll('.space-sky-layer'));
      const stepBtns = Array.from(spaceRoot.querySelectorAll('.space-progress-dots button'));
      const copyInner = document.getElementById('space-copy-inner');
      const labelL = document.getElementById('space-label-l');
      const labelR = document.getElementById('space-label-r');
      const eyebrowEl = document.getElementById('space-eyebrow');
      const titleEl = document.getElementById('space-title');
      const ledeEl = document.getElementById('space-lede');
      const kpisEl = document.getElementById('space-kpis');
      const mainCta = document.getElementById('space-main-cta');
      const subCta = document.getElementById('space-sub-cta');
      const studyCta = document.getElementById('space-study-cta');
      let activeIdx = 0, copyTimer = 0, programmaticTarget = null, scrollTimer = 0;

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

      const go = (nextIdx) => {
        nextIdx = (nextIdx + ORDER.length) % ORDER.length;
        if (nextIdx === activeIdx) return;
        activeIdx = nextIdx;
        clearTimeout(copyTimer);
        const centerId = ORDER[activeIdx];
        const rightId = ORDER[(activeIdx + 1) % ORDER.length];
        const leftId = ORDER[(activeIdx + 2) % ORDER.length];

        nodes.forEach((node) => {
          const id = node.dataset.project;
          node.dataset.slot = id === centerId ? 'center' : id === rightId ? 'right' : 'left';
        });
        layers.forEach((layer) => layer.classList.toggle('is-active', layer.dataset.project === centerId));
        stepBtns.forEach((b, i) => b.setAttribute('aria-current', i === activeIdx ? 'true' : 'false'));

        const applyCopy = () => {
          const item = ITEMS[centerId];
          if (eyebrowEl) eyebrowEl.textContent = item.eyebrow;
          if (titleEl) titleEl.textContent = item.name;
          if (ledeEl) ledeEl.textContent = item.lede;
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
          if (labelL) {
            labelL.textContent = ITEMS[leftId].short;
            labelL.dataset.idx = String(ORDER.indexOf(leftId));
          }
          if (labelR) {
            labelR.textContent = ITEMS[rightId].short;
            labelR.dataset.idx = String(ORDER.indexOf(rightId));
          }
        };

        if (reduced) {
          applyCopy();
          return;
        }
        if (copyInner) copyInner.classList.add('is-fading');
        if (labelL) labelL.classList.add('is-fading');
        if (labelR) labelR.classList.add('is-fading');
        copyTimer = window.setTimeout(() => {
          applyCopy();
          if (copyInner) copyInner.classList.remove('is-fading');
          if (labelL) labelL.classList.remove('is-fading');
          if (labelR) labelR.classList.remove('is-fading');
        }, 210);
      };

      if (labelL) labelL.dataset.idx = '2';
      if (labelR) labelR.dataset.idx = '1';

      const workSection = document.getElementById('work');
      const scrollToIdx = (idx) => {
        idx = (idx + ORDER.length) % ORDER.length;
        go(idx);
        if (workSection && !reduced) {
          const span = Math.max(0, workSection.offsetHeight - window.innerHeight);
          if (span > 40) {
            const stops = [0.08, 0.5, 0.92];
            const top = workSection.getBoundingClientRect().top + window.scrollY + span * stops[idx];
            programmaticTarget = top;
            clearTimeout(scrollTimer);
            scrollTimer = window.setTimeout(() => { programmaticTarget = null; }, 2000);
            window.scrollTo({ top, behavior: 'smooth' });
          }
        }
      };

      nodes.forEach((node) => {
        node.addEventListener('click', () => {
          const idx = ORDER.indexOf(node.dataset.project);
          if (idx !== -1 && idx !== activeIdx) scrollToIdx(idx);
        });
      });
      [labelL, labelR].forEach((lbl) => {
        if (lbl) lbl.addEventListener('click', () => scrollToIdx(Number(lbl.dataset.idx)));
      });
      stepBtns.forEach((btn) => {
        btn.addEventListener('click', () => scrollToIdx(Number(btn.dataset.step)));
      });
      spaceRoot.tabIndex = -1;
      spaceRoot.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          scrollToIdx(activeIdx + (e.key === 'ArrowRight' ? 1 : -1));
        }
      });

      // Steady pinned portal: only switches once #work is pinned at the top of the viewport
      if (workSection && !reduced) {
        let rafPending = false;
        const syncFromScroll = () => {
          rafPending = false;
          const span = workSection.offsetHeight - window.innerHeight;
          if (span <= 20) return;
          if (programmaticTarget !== null) {
            if (Math.abs(window.scrollY - programmaticTarget) < 3) {
              programmaticTarget = null;
              clearTimeout(scrollTimer);
            }
            return;
          }
          const rect = workSection.getBoundingClientRect();
          // Stays firmly on Earth (0) until the portal reaches top: 0
          const p = Math.max(0, Math.min(1, -rect.top / span));
          const targetIdx = p < 0.33 ? 0 : p < 0.67 ? 1 : 2;
          if (targetIdx !== activeIdx) go(targetIdx);
        };
        const onScroll = () => {
          if (!rafPending) {
            rafPending = true;
            requestAnimationFrame(syncFromScroll);
          }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        syncFromScroll();
      }
      // A new gesture always takes control back from programmatic scrolling.
      const cancelProgrammaticScroll = () => { programmaticTarget = null; clearTimeout(scrollTimer); };
      window.addEventListener('wheel', cancelProgrammaticScroll, { passive: true });
      window.addEventListener('touchstart', cancelProgrammaticScroll, { passive: true });
      // Touch swipe support on mobile
      let touchStartX = null;
      spaceRoot.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
      }, { passive: true });
      spaceRoot.addEventListener('touchend', (e) => {
        if (touchStartX === null || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) > 48) scrollToIdx(activeIdx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  });
})();


