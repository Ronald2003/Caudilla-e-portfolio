import { profile, courseOverview, activities, reflection, authorGallery, pages, pageFromHash, activityFromHash } from './content.js';

const main = document.querySelector('main');
const audio = document.querySelector('#home-audio');
const dialog = document.querySelector('#entry-dialog');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
const mobileNavQuery = window.matchMedia('(max-width: 700px)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let currentPage;
let heroAnimated = false;
let renderSeq = 0;
let revealObserver = null;
let exitTimer = null;
let enterTimer = null;
let dialogCloseTimer = null;
let pointerStartX = null;

function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function photoMarkup(src, label, enlarge = false) {
  if (!src) return '<div class="photo-placeholder">Photo to be added</div>';
  const image = `<img src="${escapeHtml(src)}" alt="${escapeHtml(label)}">`;
  return enlarge
    ? `<button class="portrait-button" type="button" data-photo aria-label="Enlarge ${escapeHtml(label)}">${image}</button>`
    : image;
}

const icon = (name, className = '') => `<img class="icon ${className}" src="./assets/icons/${name}.svg" alt="" width="24" height="24">`;
const arrow = () => icon('arrow-right');
const cornerBloom = pos => `<img class="winter-corner-bloom winter-corner-bloom--${pos}" src="./assets/icons/winter-bloom-cluster.svg" alt="" width="220" height="220" aria-hidden="true">`;

function portrait(className = '') {
  return `<figure class="polaroid ${className}"><span class="tape" aria-hidden="true"></span>${photoMarkup(profile.photo, profile.name, true)}<figcaption>${escapeHtml(profile.name)}</figcaption></figure>`;
}

const destinations = [
  { page: 'course', name: 'Course Overview', caption: 'About the course & goals', icon: 'map-trifold', color: 'sage' },
  { page: 'activities', name: 'Activities', caption: 'Discover what I’ve made', icon: 'backpack', color: 'lavender' },
  { page: 'reflection', name: 'Reflection', caption: 'Original thoughts & insights', icon: 'lightbulb', color: 'peach' },
  { page: 'about', name: 'About the Author', caption: 'My story behind the pages', icon: 'winter-flower', color: 'yellow' },
];

function activityCard(entry, index) {
  return `<article class="activity-card notebook-card">
    <div class="activity-body"><p class="note-label">Activity ${index + 1}</p><div class="entry-meta"><span>${escapeHtml(entry.date)}</span></div>
      <h3><a href="#activity/${escapeHtml(entry.id)}">${escapeHtml(entry.title)}</a></h3>
      <p>${escapeHtml(entry.description)}</p>
      <a class="text-link" href="#activity/${escapeHtml(entry.id)}">Open field notes ${arrow()}</a>
    </div>
  </article>`;
}

function homePage() {
  const introParagraphs = String(profile.intro || '').split(/\n+/).map(p => p.trim()).filter(Boolean);
  return `<section id="home" class="hero">
    <div class="hero-landscape" aria-hidden="true"></div>
    ${cornerBloom('hero-tl')}
    ${cornerBloom('hero-br')}
    <div class="hero-inner wrap">
      <div class="hero-copy">
        <p class="hero-eyebrow">${escapeHtml(profile.course ? `${profile.course} · STUDENT PORTFOLIO` : 'STUDENT PORTFOLIO')}</p>
        <h1>Hi, I’m<br><span>${escapeHtml(profile.name)}<span class="word-swoosh" aria-hidden="true"></span></span>.</h1>
        <div class="hero-intro">${introParagraphs.map(text => `<p>${escapeHtml(text)}</p>`).join('')}</div>
        <a class="button button-purple" href="#journey">Start exploring ${arrow()}</a>
        ${profile.audio ? `<div class="music-wrap"><button id="music-toggle" class="music-toggle" aria-pressed="false">${icon('play')}<span>Play a little adventure</span><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button><span class="music-hint">${escapeHtml(profile.audioHint || 'a soundtrack for your visit')}</span><p id="music-error" class="music-error" role="status" hidden>Music couldn’t play. Please try again.</p></div>` : ''}
      </div>
      <div class="hero-collage">
        <div class="portrait-backing" aria-hidden="true"></div>
        ${portrait()}
        <div class="explorer-seal" aria-hidden="true">${icon('compass')}<span>curious mind<br>brave heart</span></div>
        <div class="little-note"><span class="note-pin" aria-hidden="true"></span><span class="handwritten">Small efforts.<br>Blooming growth.</span></div>
        <span class="tiny-flower" aria-hidden="true">${icon('winter-flower')}</span>
      </div>
    </div>
  </section>
  <section id="journey" class="journey-section wrap">
    ${cornerBloom('section-tr')}
    <div class="section-heading"><p class="handwritten green">A map to my learning journey</p><h2>Where shall we go?</h2><p>Pick a stop. There’s a little discovery waiting at each one.</p></div>
    <div class="journey-map"><div class="trail-line" aria-hidden="true"></div><span class="map-compass" aria-hidden="true">N ${icon('compass')}</span>
      ${destinations.map((d, i) => `<a class="destination destination-${i + 1}" href="#${d.page}"><span class="destination-art ${d.color}">${icon(d.icon)}</span><span class="stop-number">${String(i + 1).padStart(2, '0')}</span><h3>${d.name}</h3><p>${d.caption}</p></a>`).join('')}
      <span class="map-caption handwritten" aria-hidden="true">a few stops, a world of learning</span>
    </div>
  </section>
  <section class="discoveries wrap">
    ${cornerBloom('section-bl')}
    <div class="discovery-heading"><div><p class="handwritten green">Pages from my scrapbook</p><h2>Little moments. Meaningful learning.</h2></div><a class="text-link" href="#activities">All activities ${arrow()}</a></div>
    <div class="home-activity-grid">${activities.slice(0, 2).map(activityCard).join('')}<aside class="reflection-note">${icon('winter-flower')}<p class="handwritten">Even small<br>efforts count<br>along the way.</p><span>A reminder for the journey</span><a href="#about" class="text-link">Meet the explorer ${arrow()}</a></aside></div>
  </section>`;
}

function pageHeading(kicker, title, text, symbol) {
  return `<div class="page-back wrap"><a class="breadcrumb" href="#home">${icon('arrow-left')} Back to Home</a></div><div class="page-heading wrap"><div class="heading-symbol" aria-hidden="true">${icon(symbol)}</div><p class="handwritten green">${kicker}</p><h1>${title}</h1><p>${text}</p></div>`;
}

function coursePage() {
  const paragraphs = (courseOverview.paragraphs || []).filter(Boolean);
  const highlights = (courseOverview.highlights || []).filter(Boolean);
  return `${pageHeading('About the course', 'Course Overview', 'A closer look at Technology for Teaching and Learning 1 and the goals behind this portfolio.', 'map-trifold')}
    <section class="notebook wrap" aria-label="Course overview">
      <div class="notebook-page notebook-left">
        <span class="paper-label">${escapeHtml(courseOverview.label || 'ABOUT THE COURSE')}</span>
        <h2>${escapeHtml(courseOverview.title)}</h2>
        ${paragraphs.map(text => `<p>${escapeHtml(text)}</p>`).join('')}
        ${highlights.length ? `<div class="subject-details">${highlights.map(item => `<span>${icon(item.icon)} ${escapeHtml(item.text)}</span>`).join('')}</div>` : ''}
        ${courseOverview.signoff ? `<p class="notebook-signoff handwritten">${escapeHtml(courseOverview.signoff)}</p>` : ''}
        <div class="course-links"><a class="text-link" href="#activities">View activities ${arrow()}</a><a class="text-link" href="#reflection">Read reflection ${arrow()}</a></div>
      </div>
    </section>
    <div class="page-next wrap"><p class="handwritten">Ready to see learning in action?</p><a class="button button-purple" href="#activities">Explore activities ${arrow()}</a></div>`;
}

function activitiesPage() {
  return `${pageHeading('Made, tried, and discovered', 'My collection of little discoveries.', 'A scrapbook of outputs, hands-on experiences, and lessons along the way.', 'backpack')}
    <section class="collection-section wrap" aria-label="Activity collection">
      ${cornerBloom('section-tr')}
      <div class="collection-bar"><span>${icon('book-open')} All field notes <strong>${activities.length}</strong></span><p>Created with curiosity. Kept with care.</p></div>
      <div class="activity-grid">${activities.map(activityCard).join('') || '<p>No activities added yet.</p>'}</div>
    </section>
    <div class="page-next wrap"><p class="handwritten">Pause and look back on what mattered most.</p><a class="button button-outline" href="#reflection">Read my reflection ${arrow()}</a></div>`;
}

function reflectionPage() {
  const paragraphs = (reflection.paragraphs || []).filter(Boolean);
  const takeaways = (reflection.takeaways || []).filter(Boolean);
  return `${pageHeading('Original work & insights', 'Reflection', 'Personal thoughts, realizations, and lessons learned throughout the course.', 'lightbulb')}
    <section class="reflection-section wrap" aria-label="Reflection">
      <article class="reflection-sheet notebook-card">
        ${reflection.date ? `<div class="entry-meta"><span>${icon('calendar-blank')} ${escapeHtml(reflection.date)}</span></div>` : ''}
        <h2>${escapeHtml(reflection.title || 'My Reflection')}</h2>
        ${reflection.photo ? `<div class="reflection-photo">${photoMarkup(reflection.photo, reflection.title || 'Reflection photo', true)}</div>` : ''}
        <div class="reflection-body">${paragraphs.map(text => `<p>${escapeHtml(text)}</p>`).join('') || '<p>No reflection added yet.</p>'}</div>
        ${takeaways.length ? `<div class="reflection-takeaways"><h3>Key Takeaways</h3><ul>${takeaways.map(item => `<li>${icon('sparkle')}<span>${escapeHtml(item)}</span></li>`).join('')}</ul></div>` : ''}
      </article>
    </section>
    <div class="page-next wrap"><p class="handwritten">Get to know the person behind these pages.</p><a class="button button-outline" href="#about">About the author ${arrow()}</a></div>`;
}

function coverflowMarkup(items) {
  if (!Array.isArray(items) || !items.length) return '';
  const cards = items.map((item, i) => `
    <button class="coverflow-card" type="button" data-coverflow-card="${i}" aria-label="${escapeHtml(item.caption)} — photo ${i + 1} of ${items.length}">
      <span class="coverflow-photo"><img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}"></span>
      <span class="coverflow-caption">${escapeHtml(item.caption)}</span>
    </button>`).join('');
  const dots = items.map((item, i) => `
    <button class="carousel-dot" type="button" data-coverflow-dot="${i}" aria-label="Show ${escapeHtml(item.caption)}"></button>`).join('');
  return `<section class="about-gallery wrap" aria-label="Photo moments">
    <div class="section-heading"><p class="handwritten green">Moments along the journey</p><h2>Snapshots &amp; Memories</h2></div>
    <div class="coverflow-stage" data-coverflow data-index="0" data-count="${items.length}" role="region" aria-roledescription="carousel" aria-label="Author photo gallery">
      <button class="coverflow-arrow coverflow-arrow--prev" type="button" data-coverflow-prev aria-label="Previous photo">${icon('arrow-left')}</button>
      <div class="coverflow-deck">${cards}</div>
      <button class="coverflow-arrow coverflow-arrow--next" type="button" data-coverflow-next aria-label="Next photo">${icon('arrow-right')}</button>
    </div>
    <div class="coverflow-footer">
      <div class="carousel-dots">${dots}</div>
      <span class="carousel-counter" aria-live="polite">1 / ${items.length}</span>
    </div>
  </section>`;
}

function setCoverflowSlide(stage, targetIndex) {
  if (!stage) return;
  const count = Number(stage.dataset.count) || 0;
  if (!count) return;
  const next = ((targetIndex % count) + count) % count;
  stage.dataset.index = String(next);
  const half = Math.floor(count / 2);

  stage.querySelectorAll('[data-coverflow-card]').forEach((card, i) => {
    let d = i - next;
    if (d > half) d -= count;
    if (d < -half) d += count;
    const absD = Math.abs(d);
    const offset = absD <= 3 ? String(d) : 'hidden';
    card.dataset.offset = offset;
    const isVisible = offset !== 'hidden';
    card.setAttribute('aria-hidden', String(!isVisible));
    card.tabIndex = d === 0 ? 0 : -1;
    if (d === 0) card.setAttribute('aria-current', 'true');
    else card.removeAttribute('aria-current');
  });

  const gallery = stage.closest('.about-gallery');
  if (!gallery) return;
  gallery.querySelectorAll('[data-coverflow-dot]').forEach((dot, i) => {
    const active = i === next;
    dot.classList.toggle('is-active', active);
    if (active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
  const counter = gallery.querySelector('.carousel-counter');
  if (counter) counter.textContent = `${next + 1} / ${count}`;
}

function aboutPage() {
  const bioParagraphs = String(profile.bio || '').split(/\n+/).map(p => p.trim()).filter(Boolean);
  return `${pageHeading('My story behind the pages', 'About the Author', 'A curious learner today. A thoughtful educator in the making.', 'winter-flower')}
    <section class="about-layout wrap"><div class="about-portrait">${portrait('about-polaroid')}</div><div class="about-copy"><span class="paper-label">MY STORY</span><h2>${escapeHtml(profile.name)}</h2>${profile.course ? `<p class="degree">${escapeHtml(profile.course)}</p>` : ''}${bioParagraphs.map(text => `<p>${escapeHtml(text)}</p>`).join('')}</div></section>
    ${coverflowMarkup(authorGallery)}
    <div class="closing-note wrap">${icon('winter-flower')}<h2>The adventure is still unfolding.</h2><p>Thanks for being part of my learning journey.</p><a class="text-link" href="#home">Back to the beginning ${arrow()}</a></div>`;
}

function carouselMarkup(photos, title) {
  const slides = photos.map((src, i) => `
    <div class="carousel-slide${i === 0 ? ' is-active' : ''}" data-slide-index="${i}" aria-hidden="${i === 0 ? 'false' : 'true'}">
      ${photoMarkup(src, `${title} — photo ${i + 1} of ${photos.length}`, true)}
    </div>`).join('');
  const dots = photos.map((_, i) => `
    <button class="carousel-dot${i === 0 ? ' is-active' : ''}" type="button" data-carousel-dot="${i}" aria-label="Show photo ${i + 1} of ${photos.length}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('');
  return `<div class="photo-carousel" data-carousel data-index="0" data-count="${photos.length}" role="region" aria-roledescription="carousel" aria-label="${escapeHtml(title)} photos">
    <div class="carousel-viewport">
      <div class="carousel-track">${slides}</div>
      <button class="carousel-btn carousel-btn--prev" type="button" data-carousel-prev aria-label="Previous photo">${icon('arrow-left')}</button>
      <button class="carousel-btn carousel-btn--next" type="button" data-carousel-next aria-label="Next photo">${icon('arrow-right')}</button>
    </div>
    <div class="carousel-footer">
      <div class="carousel-dots">${dots}</div>
      <span class="carousel-counter" aria-live="polite">1 / ${photos.length}</span>
    </div>
  </div>`;
}

function activityMediaMarkup(entry) {
  const blocks = [];
  const photos = Array.isArray(entry.photos) && entry.photos.length
    ? entry.photos.filter(Boolean)
    : (entry.photo ? [entry.photo] : []);

  if (photos.length > 1) {
    blocks.push(carouselMarkup(photos, entry.title));
  } else if (photos.length === 1) {
    blocks.push(`<div class="activity-detail-photo">${photoMarkup(photos[0], entry.title, true)}</div>`);
  }

  if (entry.embed?.url) {
    const type = entry.embed.type || 'video';
    const ratioStyle = type !== 'doc' && entry.embed.ratio ? ` style="aspect-ratio: ${escapeHtml(entry.embed.ratio)}"` : '';
    blocks.push(`<div class="activity-embed activity-embed--${escapeHtml(type)}"${ratioStyle}><iframe src="${escapeHtml(entry.embed.url)}" title="${escapeHtml(entry.embed.title || entry.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`);
  }

  if (!photos.length && !entry.embed?.url) {
    blocks.push(`<div class="activity-detail-photo">${photoMarkup('', entry.title)}</div>`);
  }

  if (entry.download || entry.link) {
    const actions = [];
    if (entry.download?.url) {
      actions.push(`<a class="button button-purple" href="${escapeHtml(entry.download.url)}" download="${escapeHtml(entry.download.filename || '')}">${icon('download-simple')}<span>${escapeHtml(entry.download.label || 'Download file')}</span></a>`);
    }
    if (entry.link?.url) {
      actions.push(`<a class="button button-outline" href="${escapeHtml(entry.link.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(entry.link.label || 'Open link')}</span>${icon('arrow-up-right')}</a>`);
    }
    blocks.push(`<div class="activity-actions">${actions.join('')}</div>`);
  }
  return blocks.join('');
}

function setCarouselSlide(carousel, targetIndex) {
  if (!carousel) return;
  const count = Number(carousel.dataset.count) || 0;
  if (count < 2) return;
  const next = ((targetIndex % count) + count) % count;
  carousel.dataset.index = String(next);

  const track = carousel.querySelector('.carousel-track');
  if (track) track.style.transform = `translateX(-${next * 100}%)`;

  carousel.querySelectorAll('.carousel-slide').forEach((slide, i) => {
    const active = i === next;
    slide.classList.toggle('is-active', active);
    slide.setAttribute('aria-hidden', String(!active));
    const btn = slide.querySelector('button');
    if (btn) btn.tabIndex = active ? 0 : -1;
  });

  carousel.querySelectorAll('.carousel-dot').forEach((dot, i) => {
    const active = i === next;
    dot.classList.toggle('is-active', active);
    if (active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });

  const counter = carousel.querySelector('.carousel-counter');
  if (counter) counter.textContent = `${next + 1} / ${count}`;
}

function activityPage(entry) {
  const detailClass = entry.embed?.url ? 'activity-detail activity-detail--embed wrap' : 'activity-detail wrap';
  return `<div class="page-back wrap"><a class="breadcrumb" href="#activities">${icon('arrow-left')} Back to Activities</a></div>
    <article class="${detailClass}">
      <div class="activity-detail-media">${activityMediaMarkup(entry)}</div>
      <div class="activity-detail-copy">
        <span class="sample-tag">Activity ${activities.indexOf(entry) + 1}</span>
        <h1>${escapeHtml(entry.title)}</h1>
        ${entry.date ? `<p class="entry-meta">${escapeHtml(entry.date)}</p>` : ''}
        <section class="activity-panel about-panel"><h2>About this activity</h2><p>${escapeHtml(entry.description)}</p></section>
      </div>
    </article>`;
}

const templates = { home: homePage, course: coursePage, activities: activitiesPage, reflection: reflectionPage, about: aboutPage };

function syncMobileNavInert() {
  const isMobile = mobileNavQuery.matches;
  const isOpen = nav.classList.contains('is-open');
  if (isMobile && !isOpen) {
    nav.setAttribute('inert', '');
    nav.setAttribute('aria-hidden', 'true');
  } else {
    nav.removeAttribute('inert');
    nav.removeAttribute('aria-hidden');
  }
}

function closeMenu() {
  nav.classList.remove('is-open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open navigation');
  syncMobileNavInert();
}

function updateMusicButton() {
  const button = document.querySelector('#music-toggle');
  if (!button) return;
  const playing = !audio.paused;
  button.setAttribute('aria-pressed', String(playing));
  button.classList.toggle('is-playing', playing);
  button.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${playing ? 'Pause the adventure' : 'Play a little adventure'}</span><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
}

function setupScrollReveals() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;

  const revealTargets = main.querySelectorAll(
    '.journey-section, .discoveries, .notebook-page, .reflection-sheet, .about-layout, .about-gallery, .closing-note, .collection-bar, .page-next, .activity-detail-media, .activity-detail-copy'
  );
  const staggerGroups = [
    main.querySelectorAll('.activity-grid .activity-card'),
    main.querySelectorAll('.home-activity-grid > *'),
    main.querySelectorAll('.journey-map .destination'),
    main.querySelectorAll('.mission-list li'),
    main.querySelectorAll('.reflection-takeaways li'),
  ];

  const allTargets = [];
  revealTargets.forEach(el => {
    el.setAttribute('data-reveal', 'pending');
    allTargets.push(el);
  });
  staggerGroups.forEach(group => {
    group.forEach((el, idx) => {
      el.setAttribute('data-stagger', 'pending');
      el.style.setProperty('--stagger-delay', `${Math.min(idx, 7) * 75}ms`);
      allTargets.push(el);
    });
  });

  if (!allTargets.length) return;

  const markVisible = el => {
    if (el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', 'visible');
    if (el.hasAttribute('data-stagger')) el.setAttribute('data-stagger', 'visible');
  };

  revealObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        markVisible(entry.target);
        revealObserver?.unobserve(entry.target);
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
  );

  requestAnimationFrame(() => {
    const viewLimit = window.innerHeight * 0.96;
    for (const el of allTargets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewLimit && rect.bottom > 0) {
        markVisible(el);
      } else {
        revealObserver?.observe(el);
      }
    }
  });
}

function triggerHeroEntrance() {
  if (heroAnimated || prefersReducedMotion()) return;
  const hero = main.querySelector('.hero');
  if (!hero) return;
  heroAnimated = true;
  hero.classList.add('hero-animate');
  window.setTimeout(() => hero.classList.remove('hero-animate'), 700);
}

function applyView(page, entry, view, { initial, animateEnter }) {
  if (view !== 'home') {
    audio.pause();
    audio.currentTime = 0;
    document.querySelector('#audio-status').textContent = '';
  }
  if (dialog.open) {
    dialog.classList.remove('is-closing');
    dialog.close();
  }
  currentPage = view;
  main.innerHTML = entry ? activityPage(entry) : templates[page]();
  document.title = `${entry ? entry.title : pages[page]} | ${profile.name}`;
  document.querySelectorAll('[data-page]').forEach(link => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page === 'home') updateMusicButton();
  const activeCarousel = main.querySelector('[data-carousel]');
  if (activeCarousel) setCarouselSlide(activeCarousel, 0);
  const activeCoverflow = main.querySelector('[data-coverflow]');
  if (activeCoverflow) setCoverflowSlide(activeCoverflow, 0);
  closeMenu();

  if (!initial) main.focus({ preventScroll: true });
  if (location.hash === '#journey') {
    document.querySelector('#journey')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  } else if (!initial) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (page === 'home') triggerHeroEntrance();
  setupScrollReveals();

  if (animateEnter && !prefersReducedMotion()) {
    main.classList.remove('page-exiting', 'page-entering');
    void main.offsetWidth;
    main.classList.add('page-entering');
    window.clearTimeout(enterTimer);
    enterTimer = window.setTimeout(() => main.classList.remove('page-entering'), 320);
  } else {
    main.classList.remove('page-exiting', 'page-entering');
  }
}

function render({ initial = false } = {}) {
  const page = location.hash === '#journey' ? 'home' : pageFromHash(location.hash);
  const entry = activityFromHash(location.hash);
  const view = entry ? `activity/${escapeHtml(entry.id)}` : page;

  if (view === currentPage) {
    if (location.hash === '#journey') {
      closeMenu();
      document.querySelector('#journey')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }
    if (!initial) {
      closeMenu();
      main.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    return;
  }

  const seq = ++renderSeq;
  window.clearTimeout(exitTimer);
  window.clearTimeout(enterTimer);

  if (initial || prefersReducedMotion()) {
    applyView(page, entry, view, { initial, animateEnter: false });
    return;
  }

  main.classList.remove('page-entering');
  main.classList.add('page-exiting');
  exitTimer = window.setTimeout(() => {
    if (seq !== renderSeq) return;
    main.classList.remove('page-exiting');
    applyView(page, entry, view, { initial: false, animateEnter: true });
  }, 160);
}

function openPhoto(image) {
  window.clearTimeout(dialogCloseTimer);
  dialog.classList.remove('is-closing');
  document.querySelector('#dialog-content').innerHTML = `<button class="dialog-close" type="button" aria-label="Close photo">${icon('x')}</button><h2 id="dialog-title" class="sr-only">Photo preview</h2><img class="enlarged-photo" src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}">`;
  dialog.className = 'photo-dialog';
  dialog.showModal();
}

function closePhotoDialog() {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  if (prefersReducedMotion()) {
    dialog.close();
    return;
  }
  dialog.classList.add('is-closing');
  window.clearTimeout(dialogCloseTimer);
  dialogCloseTimer = window.setTimeout(() => {
    dialog.classList.remove('is-closing');
    if (dialog.open) dialog.close();
  }, 180);
}

main.addEventListener('click', async event => {
  if (event.target.closest('#music-toggle')) {
    if (audio.paused) {
      try {
        await audio.play();
        document.querySelector('#audio-status').textContent = 'Homepage music playing.';
        document.querySelector('#music-error')?.setAttribute('hidden', '');
      } catch {
        if (currentPage === 'home') document.querySelector('#music-error')?.removeAttribute('hidden');
      }
    } else {
      audio.pause();
    }
    updateMusicButton();
    return;
  }

  const prevBtn = event.target.closest('[data-carousel-prev]');
  if (prevBtn) {
    const carousel = prevBtn.closest('[data-carousel]');
    setCarouselSlide(carousel, Number(carousel.dataset.index || 0) - 1);
    return;
  }

  const nextBtn = event.target.closest('[data-carousel-next]');
  if (nextBtn) {
    const carousel = nextBtn.closest('[data-carousel]');
    setCarouselSlide(carousel, Number(carousel.dataset.index || 0) + 1);
    return;
  }

  const dotBtn = event.target.closest('[data-carousel-dot]');
  if (dotBtn) {
    const carousel = dotBtn.closest('[data-carousel]');
    setCarouselSlide(carousel, Number(dotBtn.dataset.carouselDot));
    return;
  }

  const cfPrev = event.target.closest('[data-coverflow-prev]');
  if (cfPrev) {
    const stage = cfPrev.closest('[data-coverflow]');
    setCoverflowSlide(stage, Number(stage.dataset.index || 0) - 1);
    return;
  }

  const cfNext = event.target.closest('[data-coverflow-next]');
  if (cfNext) {
    const stage = cfNext.closest('[data-coverflow]');
    setCoverflowSlide(stage, Number(stage.dataset.index || 0) + 1);
    return;
  }

  const cfDot = event.target.closest('[data-coverflow-dot]');
  if (cfDot) {
    const stage = cfDot.closest('.about-gallery')?.querySelector('[data-coverflow]');
    setCoverflowSlide(stage, Number(cfDot.dataset.coverflowDot));
    return;
  }

  const cfCard = event.target.closest('[data-coverflow-card]');
  if (cfCard) {
    const stage = cfCard.closest('[data-coverflow]');
    if (cfCard.dataset.offset === '0') {
      openPhoto(cfCard.querySelector('img'));
    } else {
      setCoverflowSlide(stage, Number(cfCard.dataset.coverflowCard));
    }
    return;
  }

  const photoButton = event.target.closest('[data-photo]');
  if (photoButton) openPhoto(photoButton.querySelector('img'));
});

main.addEventListener('keydown', event => {
  const carousel = event.target.closest('[data-carousel]');
  if (carousel) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setCarouselSlide(carousel, Number(carousel.dataset.index || 0) - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setCarouselSlide(carousel, Number(carousel.dataset.index || 0) + 1);
    }
    return;
  }
  const coverflow = event.target.closest('[data-coverflow]');
  if (coverflow) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setCoverflowSlide(coverflow, Number(coverflow.dataset.index || 0) - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setCoverflowSlide(coverflow, Number(coverflow.dataset.index || 0) + 1);
    }
  }
});

main.addEventListener('pointerdown', event => {
  if (event.target.closest('[data-carousel], [data-coverflow]')) {
    pointerStartX = event.clientX;
  }
});

main.addEventListener('pointerup', event => {
  if (pointerStartX === null) return;
  const dx = event.clientX - pointerStartX;
  pointerStartX = null;
  if (Math.abs(dx) <= 40) return;
  const carousel = event.target.closest('[data-carousel]');
  if (carousel) {
    setCarouselSlide(carousel, Number(carousel.dataset.index || 0) + (dx < 0 ? 1 : -1));
    return;
  }
  const coverflow = event.target.closest('[data-coverflow]');
  if (coverflow) {
    setCoverflowSlide(coverflow, Number(coverflow.dataset.index || 0) + (dx < 0 ? 1 : -1));
  }
});

dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('.dialog-close')) closePhotoDialog();
});
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closePhotoDialog();
});
dialog.addEventListener('close', () => {
  window.clearTimeout(dialogCloseTimer);
  dialog.classList.remove('is-closing');
  document.querySelector('#dialog-content').innerHTML = '';
});

menu.addEventListener('click', () => {
  const expanded = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(expanded));
  menu.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('is-open', expanded);
  syncMobileNavInert();
});

nav.addEventListener('click', event => {
  if (event.target.closest('a')) {
    closeMenu();
    main.focus({ preventScroll: true });
  }
});

mobileNavQuery.addEventListener('change', () => {
  if (!mobileNavQuery.matches) closeMenu();
  else syncMobileNavInert();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    closeMenu();
    menu.focus();
  }
});

audio.addEventListener('pause', updateMusicButton);
audio.addEventListener('play', updateMusicButton);
window.addEventListener('hashchange', () => render());

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});

document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-brand]').forEach(label => { label.textContent = profile.brand; });
document.querySelector('#student-name').textContent = profile.name;
if (profile.audio) audio.src = profile.audio;
syncMobileNavInert();
render({ initial: true });
