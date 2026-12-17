// Every element is visible in plain HTML; this file only animates. Reduced motion keeps the static page.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Counter text for a 0..1 progress, keeping the prefix/suffix written in the HTML data attributes.
  const fmt = (el, p) => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    const v = (to * p).toFixed(dec);
    el.textContent = (el.dataset.pre || '') + Number(v).toLocaleString('en-US', { minimumFractionDigits: dec }) + (el.dataset.suf || '');
  };
  const drawable = (path) => { const len = path.getTotalLength(); gsap.set(path, { strokeDasharray: len, strokeDashoffset: len }); return len; };

  // Page progress bar runs even with reduced motion: it is feedback, not decoration.
  gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

  // Marquee needs two copies of its words to loop seamlessly; done once, outside matchMedia, so a resize never doubles it again.
  const inner = $('.marquee-in');
  inner.append(...$$('span', inner).map((s) => s.cloneNode(true)));

  const mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 861px)' }, (ctx) => {
    const { motion, wide } = ctx.conditions;
    if (!motion) return;

    // 1. Hero: lines rise out of their masks, then the growth line draws itself.
    document.fonts.ready.then(() => ctx.add(() => {
      const split = SplitText.create('.hero-title', { type: 'lines', mask: 'lines' });
      const trace = $('.hero-trace path');
      drawable(trace);
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from(split.lines, { yPercent: 110, duration: 1.3, stagger: 0.12 })
        .from(['.hero .eyebrow', '.hero-foot'], { y: 18, autoAlpha: 0, duration: 1, stagger: 0.1 }, '-=0.9')
        .to(trace, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut' }, 0.3);
      // Hero text drifts up slower than the page: a cheap depth cue.
      gsap.to('.hero-title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      return () => split.revert();
    }));

    // Photos: the hero image opens like a curtain, then every photo drifts slower than the page.
    gsap.fromTo('.hero-photo', { clipPath: 'inset(100% 0% 0% 0% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.5, ease: 'expo.inOut', delay: 0.15 });
    gsap.from('.hero-img', { scale: 1.3, duration: 2.2, ease: 'expo.out', delay: 0.15 });
    gsap.to('.hero-img', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('.band img', { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.band figcaption', { y: 24, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.band', start: 'top 55%', once: true } });

    // 2. Peak: the emotional high point, scrubbed by the reader's own scroll.
    const line = $('.chart-line');
    drawable(line);
    const nums = $$('.peak .num');
    const state = { p: 0 };
    nums.forEach((n) => fmt(n, 0));
    gsap.set('.dot', { scale: 0, transformOrigin: '50% 50%' });
    gsap.set('.occ-bar i', { scaleX: 0 });
    const peak = gsap.timeline({
      scrollTrigger: wide
        ? { trigger: '.peak', start: 'top top', end: '+=140%', pin: '.peak-pin', scrub: 0.6 }
        : { trigger: '.peak', start: 'top 65%', end: 'center 40%', scrub: 0.6 },
    });
    peak
      .fromTo('.peak-img', { scale: 1.18 }, { scale: 1, duration: 1.35, ease: 'none' }, 0)
      .from('.peak-copy > *', { y: 30, autoAlpha: 0, stagger: 0.06, duration: 0.25 }, 0)
      .to(state, { p: 1, duration: 1, ease: 'power1.inOut', onUpdate: () => nums.forEach((n) => fmt(n, state.p)) }, 0.1)
      .to(line, { strokeDashoffset: 0, duration: 1, ease: 'power1.inOut' }, 0.1)
      .to('.occ-bar i', { scaleX: 1, duration: 1, ease: 'power1.inOut' }, 0.1)
      .to('.dot', { scale: 1, duration: 0.15, ease: 'back.out(3)' }, 1.05)
      .to({}, { duration: 0.25 }); // a beat of stillness on the final numbers before the pin releases

    // 3. Lean: spend bars stay short, reach bars race past them.
    $$('.pair').forEach((pair) => {
      gsap.timeline({ scrollTrigger: { trigger: pair, start: 'top 80%', once: true } })
        .from(pair, { y: 40, autoAlpha: 0, duration: 0.8, ease: 'power3.out' })
        .fromTo($$('.b i', pair), { '--s': 0 }, { '--s': 1, duration: 1.1, stagger: 0.25, ease: 'expo.out' }, 0.2);
    });

    // 4. Path: a horizontal walk through the years on wide screens; a simple stagger on phones.
    const track = $('.track');
    if (wide) {
      const dist = () => track.scrollWidth - document.documentElement.clientWidth;
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.path', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.5, invalidateOnRefresh: true },
      });
    } else {
      $$('.stop').forEach((s) => gsap.from(s, { y: 30, autoAlpha: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 85%', once: true } }));
    }

    // 5. Signals and headings arrive as they enter.
    ScrollTrigger.batch('.story', { start: 'top 85%', once: true, onEnter: (els) => gsap.from(els, { y: 36, autoAlpha: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out' }) });
    ScrollTrigger.batch('.work', { start: 'top 85%', once: true, onEnter: (els) => gsap.from(els, { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out' }) });
    $$('.lean h2, .build h2, .path h2, .signals h2').forEach((h) => gsap.from(h, { y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%', once: true } }));

    // 6. Toolkit marquee: loops forever, speeds up with scroll velocity, then settles back.
    const inner = $('.marquee-in');
    const loop = gsap.to(inner, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    ScrollTrigger.create({
      trigger: '.kit', start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5);
        gsap.to(loop, { timeScale: self.direction * boost, duration: 0.2, overwrite: true });
        gsap.to(loop, { timeScale: self.direction, duration: 1.2, delay: 0.2, ease: 'power2.out' });
      },
    });

    // 7. Contact: the last question rises like the first headline.
    document.fonts.ready.then(() => ctx.add(() => {
      const split = SplitText.create('.contact-title', { type: 'lines', mask: 'lines' });
      gsap.from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 70%', once: true } });
      ScrollTrigger.refresh();
      return () => split.revert();
    }));

    return () => { gsap.set('.chart-line', { clearProps: 'all' }); nums.forEach((n) => fmt(n, 1)); };
  });
})();
