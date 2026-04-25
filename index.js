(() => {
  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const focusableSelector = [
    'a[href]',
    'area[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  const getFocusable = (container) => {
    if (!container) return [];
    return [...container.querySelectorAll(focusableSelector)].filter(
      (el) => !el.hasAttribute('hidden') && el.offsetParent !== null
    );
  };

  const trapFocus = (event, container) => {
    if (event.key !== 'Tab') return;
    const focusable = getFocusable(container);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = doc.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const lockScroll = (className) => body.classList.add(className);
  const unlockScroll = (className) => body.classList.remove(className);

  const setCurrentLinks = () => {
    const currentPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const links = doc.querySelectorAll('.nav a, .menu-panel__nav a, .site-footer a');

    links.forEach((link) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

      const normalized = href.split('/').pop().toLowerCase();
      if (normalized === currentPath) {
        link.setAttribute('aria-current', 'page');
      } else if (link.getAttribute('aria-current') === 'page') {
        link.removeAttribute('aria-current');
      }
    });
  };

  const initMenu = () => {
    const menu = doc.getElementById('site-menu');
    const openBtn = doc.querySelector('.menu-toggle');
    const closeBtn = menu?.querySelector('.menu-close');
    if (!menu || !openBtn || !closeBtn) return;

    let lastFocused = null;

    const openMenu = () => {
      lastFocused = doc.activeElement;
      menu.classList.add('is-open');
      openBtn.classList.add('is-active');
      openBtn.setAttribute('aria-expanded', 'true');
      menu.setAttribute('aria-hidden', 'false');
      lockScroll('menu-open');
      const focusable = getFocusable(menu);
      (focusable[0] || closeBtn).focus();
    };

    const closeMenu = () => {
      menu.classList.remove('is-open');
      openBtn.classList.remove('is-active');
      openBtn.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-hidden', 'true');
      unlockScroll('menu-open');
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    };

    openBtn.addEventListener('click', () => {
      if (menu.classList.contains('is-open')) closeMenu();
      else openMenu();
    });

    closeBtn.addEventListener('click', closeMenu);

    menu.addEventListener('click', (event) => {
      if (event.target === menu) closeMenu();
      if (event.target instanceof Element && event.target.closest('.menu-panel__nav a')) {
        closeMenu();
      }
    });

    doc.addEventListener('keydown', (event) => {
      if (!menu.classList.contains('is-open')) return;
      if (event.key === 'Escape') closeMenu();
      trapFocus(event, menu);
    });
  };

  const initCatalogModal = () => {
    const modal = doc.getElementById('catalogModal');
    const openButtons = [...doc.querySelectorAll('[data-open-catalog-modal]')];
    const closeButtons = modal ? [...modal.querySelectorAll('[data-close-catalog-modal]')] : [];
    if (!modal || !openButtons.length) return;

    let lastFocused = null;

    const openModal = () => {
      lastFocused = doc.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      lockScroll('catalog-modal-open');
      const focusable = getFocusable(modal);
      (focusable[0] || modal).focus();
    };

    const closeModal = () => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      unlockScroll('catalog-modal-open');
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    };

    openButtons.forEach((button) => button.addEventListener('click', openModal));
    closeButtons.forEach((button) => button.addEventListener('click', closeModal));

    modal.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.matches('[data-close-catalog-modal]')) {
        closeModal();
      }
    });

    doc.addEventListener('keydown', (event) => {
      if (!modal.classList.contains('is-open')) return;
      if (event.key === 'Escape') closeModal();
      trapFocus(event, modal);
    });
  };

  const initSmoothAnchors = () => {
    const header = doc.querySelector('.header');
    const headerOffset = () => (header ? header.offsetHeight + 16 : 16);

    doc.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = doc.querySelector(href);
        if (!target) return;
        event.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
        window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  };

  const initReveal = () => {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const selectors = [
      '.section-head',
      '.split-card',
      '.tile',
      '.about-value-card',
      '.about-category',
      '.pro-category',
      '.step-card',
      '.delivery-note-card',
      '.contacts-action-card',
      '.faq-item',
      '.stock-card',
      '.product-card',
      '.catalog-section',
      '.video-list article',
      '.blog-card',
      '.request-shell__intro',
      '.request-form'
    ];

    const nodes = doc.querySelectorAll(selectors.join(','));
    if (!nodes.length) return;

    nodes.forEach((node) => {
      node.style.opacity = '0';
      node.style.transform = 'translateY(18px)';
      node.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    nodes.forEach((node) => observer.observe(node));
  };

  const initHeaderState = () => {
    const header = doc.querySelector('.header');
    if (!header) return;
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
  };

  const initReadyState = () => {
    root.classList.add('js-ready');
    window.addEventListener('load', () => {
      root.classList.add('page-loaded');
      body.classList.add('page-loaded');
    });
  };

  const initExternalLinks = () => {
    doc.querySelectorAll('a[target="_blank"]').forEach((link) => {
      const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
      rel.add('noopener');
      rel.add('noreferrer');
      link.setAttribute('rel', [...rel].join(' '));
    });
  };

  const init = () => {
    initReadyState();
    setCurrentLinks();
    initMenu();
    initCatalogModal();
    initSmoothAnchors();
    initReveal();
    initHeaderState();
    initExternalLinks();
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
