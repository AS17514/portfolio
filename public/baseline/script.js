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