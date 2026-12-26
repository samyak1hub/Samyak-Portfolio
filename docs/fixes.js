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

  /* Interactive Vertical Slice Accordion + deterministic #work carousel controls */
  window.addEventListener('DOMContentLoaded', () => {
    const slices = Array.from(document.querySelectorAll('#slice-showcase .slice-card'));
    if (slices.length) {
      const activate = (card) => {
        slices.forEach((c) => c.classList.toggle('is-active', c === card));
      };
      slices.forEach((card) => {
        card.addEventListener('mouseenter', () => {
          if (matchMedia('(hover: hover)').matches) activate(card);
        });
        card.addEventListener('focus', () => activate(card));
        card.addEventListener('click', (e) => {
          if (e.target.closest('a')) return;
          activate(card);
        });
      });
    }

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
        // Mossline lime corner arrow + 3D perspective tilt on pointermove
        if (!card.querySelector('.ml-arrow')) {
          const arrow = document.createElement('span');
          arrow.className = 'ml-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '→';
          card.style.position = 'relative';
          card.appendChild(arrow);
        }
        if (!card.dataset.mlTilt) {
          card.dataset.mlTilt = '1';
          card.addEventListener('pointermove', (e) => {
            if (reduced) return;
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(1000px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
          });
          card.addEventListener('pointerleave', () => {
            card.style.transform = '';
          });
        }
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
  });
})();
