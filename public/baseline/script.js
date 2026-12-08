(() => {
  'use strict';

  const hero = document.querySelector('.hero');
  const shots = Array.from(document.querySelectorAll('.shot'));
  const shotButtons = Array.from(document.querySelectorAll('.shot-btn'));
  const pauseButton = document.querySelector('.shot-pause');
  const pauseMark = document.querySelector('[data-pause-mark]');
  const pauseLabel = document.querySelector('[data-pause-label]');
  const caption = document.querySelector('[data-caption]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const INTERVAL = 7000;
  let current = 0;
  let paused = false;
  let timer = null;
  let spliceTimer = null;

  const setCaption = (shot) => {
    if (!caption || !shot) return;
    caption.textContent = shot.dataset.label || '';
  };

  const showShot = (next, announceCut = true) => {
    if (!shots.length) return;
    const normalized = ((next % shots.length) + shots.length) % shots.length;
    current = normalized;

    shots.forEach((shot, index) => {
      shot.classList.toggle('is-active', index === normalized);
    });

    shotButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === normalized));
    });

    setCaption(shots[normalized]);

    if (hero && announceCut && !reduceMotion.matches) {
      hero.classList.remove('is-splicing');
      // Restart the two-frame cut without introducing a tween.
      void hero.offsetWidth;
      hero.classList.add('is-splicing');
      window.clearTimeout(spliceTimer);
      spliceTimer = window.setTimeout(() => {
        hero.classList.remove('is-splicing');
      }, 280);
    }
  };

  const schedule = () => {
    window.clearTimeout(timer);
    if (!shots.length || paused || reduceMotion.matches || document.hidden) return;
    timer = window.setTimeout(() => {
      showShot(current + 1);
      schedule();
    }, INTERVAL);
  };

  const updatePauseControl = () => {
    if (!pauseButton) return;
    pauseButton.hidden = reduceMotion.matches;
    if (pauseMark) pauseMark.textContent = paused ? '▶' : 'Ⅱ';
    if (pauseLabel) pauseLabel.textContent = paused ? '播放' : '暂停';
    pauseButton.setAttribute('aria-label', paused ? '继续空镜头轮播' : '暂停空镜头轮播');
  };

  const setPaused = (next) => {
    paused = next;
    updatePauseControl();
    schedule();
  };

  shotButtons.forEach((button) => {
    button.addEventListener('click', () => {
      showShot(Number(button.dataset.shot) || 0);
      schedule();
    });
  });

  if (pauseButton) {
    pauseButton.addEventListener('click', () => {
      setPaused(!paused);
    });
  }

  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) {
        paused = true;
        updatePauseControl();
        schedule();
      } else {
        paused = false;
        updatePauseControl();
        schedule();
      }
    });
  }

  document.addEventListener('visibilitychange', schedule);

  // Initial paint: scene 01 is already in the HTML. Start the timer when
  // the visitor has not asked for reduced motion.
  if (reduceMotion.matches) {
    paused = true;
  }
  updatePauseControl();
  schedule();

  /* ---------------------------------------------------------
     Selected works: one card slot, 01/02 switch.
     Auto-advance is slow and pauses on hover/focus; a manual
     choice stops it for good. Reduced motion disables auto.
     --------------------------------------------------------- */

  const projectSlides = Array.from(document.querySelectorAll('[data-project-slide]'));
  const projectButtons = Array.from(document.querySelectorAll('[data-project-btn]'));
  const projectArea = document.querySelector('.hero__project');
  const PROJECT_INTERVAL = 10000;
  let projectIndex = 0;
  let projectTimer = null;
  let projectAuto = !reduceMotion.matches;

  const showProject = (next) => {
    if (!projectSlides.length) return;
    projectIndex =
      ((next % projectSlides.length) + projectSlides.length) % projectSlides.length;

    projectSlides.forEach((slide, index) => {
      const active = index === projectIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      if (active) {
        slide.removeAttribute('inert');
      } else {
        slide.setAttribute('inert', '');
      }
    });

    projectButtons.forEach((button, index) => {
      const active = index === projectIndex;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };

  const scheduleProject = () => {
    window.clearTimeout(projectTimer);
    if (
      !projectAuto ||
      reduceMotion.matches ||
      document.hidden ||
      !projectArea ||
      projectArea.offsetParent === null
    ) {
      return;
    }
    projectTimer = window.setTimeout(() => {
      showProject(projectIndex + 1);
      scheduleProject();
    }, PROJECT_INTERVAL);
  };

  projectButtons.forEach((button) => {
    button.addEventListener('click', () => {
      projectAuto = false;
      window.clearTimeout(projectTimer);
      showProject(Number(button.dataset.projectBtn) || 0);
    });
  });

  if (projectArea) {
    projectArea.addEventListener('pointerenter', () => window.clearTimeout(projectTimer));
    projectArea.addEventListener('pointerleave', scheduleProject);
    projectArea.addEventListener('focusin', () => window.clearTimeout(projectTimer));
    projectArea.addEventListener('focusout', scheduleProject);
  }

  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) {
        projectAuto = false;
        window.clearTimeout(projectTimer);
      } else {
        projectAuto = true;
        scheduleProject();
      }
    });
  }

  document.addEventListener('visibilitychange', scheduleProject);
  showProject(0);
  scheduleProject();

  /* ---------------------------------------------------------
     Image lightbox: complete images on click, with the
     original file as the href fallback when JS is unavailable.
     --------------------------------------------------------- */

  const lightbox = document.getElementById('lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const lightboxImg = lightbox.querySelector('.lightbox__img');
    const lightboxCaption = lightbox.querySelector('.lightbox__caption');
    const lightboxClose = lightbox.querySelector('.lightbox__close');

    document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
      const source = trigger.querySelector('img');
      // Resolve the real URL after Vite's base rewrite; the raw href can
      // point at /images/... instead of /portfolio/images/...
      if (source) trigger.setAttribute('href', source.src);

      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        lightboxImg.src = source ? source.src : trigger.getAttribute('href');
        lightboxImg.alt = source ? source.alt : '';
        lightboxCaption.textContent = trigger.dataset.caption || '';
        lightbox.showModal();
      });
    });

    lightboxClose.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  /* ---------------------------------------------------------
     Scroll reveals. Elements are fully visible by default;
     the observer replays a three-frame clip only once.
     --------------------------------------------------------- */

  const reveals = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-cut');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );

    reveals.forEach((element) => observer.observe(element));
  }
})();