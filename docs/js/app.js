(() => {
  const state = {
    settings: null,
    apartments: [],
    selectedApartmentId: null,
    availability: { booked: [], blocked: [] },
    lastBooking: null,
    utm: {},
  };

  const els = {
    header: document.getElementById('siteHeader'),
    scrollProgressBar: document.getElementById('scrollProgressBar'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    mobileThemeBtn: document.getElementById('mobileThemeBtn'),
    openSearchBtn: document.getElementById('openSearchBtn'),
    mobileSearchBtn: document.getElementById('mobileSearchBtn'),
    searchModal: document.getElementById('searchModal'),
    closeSearchModal: document.getElementById('closeSearchModal'),
    siteSearchInput: document.getElementById('siteSearchInput'),
    siteSearchResults: document.getElementById('siteSearchResults'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    apartmentsGrid: document.getElementById('apartmentsGrid'),
    apartmentsError: document.getElementById('apartmentsError'),
    retryApartmentsBtn: document.getElementById('retryApartmentsBtn'),
    apartmentSelect: document.getElementById('apartmentSelect'),
    checkInInput: document.getElementById('checkInInput'),
    checkOutInput: document.getElementById('checkOutInput'),
    guestsInput: document.getElementById('guestsInput'),
    guestNameInput: document.getElementById('guestNameInput'),
    guestEmailInput: document.getElementById('guestEmailInput'),
    guestPhoneInput: document.getElementById('guestPhoneInput'),
    guestWhatsappInput: document.getElementById('guestWhatsappInput'),
    bookingForm: document.getElementById('bookingForm'),
    bookingError: document.getElementById('bookingError'),
    bookingErrorText: document.getElementById('bookingErrorText'),
    bookingSuccessBanner: document.getElementById('bookingSuccessBanner'),
    bookingSuccessText: document.getElementById('bookingSuccessText'),
    bookingProgressPct: document.getElementById('bookingProgressPct'),
    bookingProgressFill: document.getElementById('bookingProgressFill'),
    bookingProgressTrack: document.getElementById('bookingProgressTrack'),
    stepLbl1: document.getElementById('stepLbl1'),
    stepLbl2: document.getElementById('stepLbl2'),
    stepLbl3: document.getElementById('stepLbl3'),
    submitBookingBtn: document.getElementById('submitBookingBtn'),
    summaryImg: document.getElementById('summaryImg'),
    summaryBadge: document.getElementById('summaryBadge'),
    summaryAptName: document.getElementById('summaryAptName'),
    summaryUrgencyNote: document.getElementById('summaryUrgencyNote'),
    availabilityBanner: document.getElementById('availabilityBanner'),
    availabilityText: document.getElementById('availabilityText'),
    rateFormulaLabel: document.getElementById('rateFormulaLabel'),
    subtotalAmount: document.getElementById('subtotalAmount'),
    cautionAmount: document.getElementById('cautionAmount'),
    totalAmount: document.getElementById('totalAmount'),
    bookedDatesList: document.getElementById('bookedDatesList'),
    confirmModal: document.getElementById('confirmModal'),
    closeConfirmModal: document.getElementById('closeConfirmModal'),
    modalBookingRef: document.getElementById('modalBookingRef'),
    modalDetailsGrid: document.getElementById('modalDetailsGrid'),
    modalWaStatus: document.getElementById('modalWaStatus'),
    modalWaPreview: document.getElementById('modalWaPreview'),
    modalWaSendBtn: document.getElementById('modalWaSendBtn'),
    copyRefBtn: document.getElementById('copyRefBtn'),
    copyWaMsgBtn: document.getElementById('copyWaMsgBtn'),
    printReceiptBtn: document.getElementById('printReceiptBtn'),
    lookupForm: document.getElementById('lookupForm'),
    lookupRefInput: document.getElementById('lookupRefInput'),
    lookupBtn: document.getElementById('lookupBtn'),
    lookupResult: document.getElementById('lookupResult'),
    lightboxModal: document.getElementById('lightboxModal'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    closeLightbox: document.getElementById('closeLightbox'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    contactFabBtn: document.getElementById('contactFabBtn'),
    contactFabMenu: document.getElementById('contactFabMenu'),
    cookieBanner: document.getElementById('cookieBanner'),
    cookieManageBtn: document.getElementById('cookieManageBtn'),
    cookieEssentialBtn: document.getElementById('cookieEssentialBtn'),
    cookieAcceptBtn: document.getElementById('cookieAcceptBtn'),
    cookiePrefsRow: document.getElementById('cookiePrefsRow'),
    cookieUtmToggle: document.getElementById('cookieUtmToggle'),
    updatedDateText: document.getElementById('updatedDateText'),
    footerUpdatedSpan: document.getElementById('footerUpdatedSpan'),
    yearSpan: document.getElementById('yearSpan'),
    toastStack: document.getElementById('toastStack'),
  };

  // --- UTILITIES ---
  function formatNaira(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function formatDateISO(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function calcNights(ci, co) {
    if (!ci || !co) return 0;
    const a = new Date(`${ci}T00:00:00Z`);
    const b = new Date(`${co}T00:00:00Z`);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, type = 'info') {
    const item = document.createElement('div');
    item.className = `toast-item toast-${type}`;
    item.textContent = message;
    els.toastStack.appendChild(item);
    setTimeout(() => item.remove(), 3600);
  }

  async function copyToClipboard(text, btnEl) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btnEl) {
      const original = btnEl.dataset.originalText || btnEl.textContent;
      btnEl.dataset.originalText = original;
      btnEl.classList.add('copied');
      btnEl.textContent = 'Copied!';
      setTimeout(() => {
        btnEl.classList.remove('copied');
        btnEl.textContent = original;
      }, 1800);
    }
    showToast(`Copied: ${text.length > 42 ? text.slice(0, 42) + '…' : text}`, 'success');
  }

  // --- UPDATED DATES ---
  function renderUpdatedDates(isoString) {
    const d = isoString ? new Date(isoString) : new Date();
    const formatted = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    if (els.updatedDateText) els.updatedDateText.textContent = formatted;
    if (els.footerUpdatedSpan) els.footerUpdatedSpan.textContent = `Updated ${formatted}`;
    if (els.yearSpan) els.yearSpan.textContent = String(d.getFullYear());
  }
  renderUpdatedDates();

  // --- DARK MODE TOGGLE ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('hamstone_theme', theme);
    } catch {}
    const isDark = theme === 'dark';
    els.themeToggleBtn?.setAttribute('aria-pressed', String(isDark));
    if (els.mobileThemeBtn) {
      els.mobileThemeBtn.textContent = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? 'Dark Espresso mode enabled' : 'Light Cream mode enabled');
  }

  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  els.themeToggleBtn?.addEventListener('click', toggleTheme);
  els.mobileThemeBtn?.addEventListener('click', toggleTheme);

  // --- UTM TRACKING & COOKIE CONSENT ---
  function captureUtmParams() {
    const params = new URLSearchParams(window.location.search);
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    let stored = {};
    try {
      stored = JSON.parse(sessionStorage.getItem('hamstone_utm') || '{}');
    } catch {}

    let foundNew = false;
    for (const k of keys) {
      const val = params.get(k);
      if (val) {
        stored[k] = val;
        foundNew = true;
      }
    }
    if (!stored.referrer && document.referrer && !document.referrer.startsWith(window.location.origin)) {
      stored.referrer = document.referrer;
    }
    if (!stored.landing_path) {
      stored.landing_path = window.location.pathname + window.location.search;
    }

    state.utm = stored;
    try {
      const consent = JSON.parse(localStorage.getItem('hamstone_cookie_consent') || 'null');
      if (!consent || consent.utm !== false) {
        sessionStorage.setItem('hamstone_utm', JSON.stringify(stored));
      }
    } catch {}
    if (foundNew) {
      showToast(`Campaign source tracked: ${stored.utm_source || stored.utm_campaign}`);
    }
  }
  captureUtmParams();

  function initCookieBanner() {
    try {
      const saved = localStorage.getItem('hamstone_cookie_consent');
      if (!saved) {
        els.cookieBanner.hidden = false;
      }
    } catch {
      els.cookieBanner.hidden = false;
    }
  }
  initCookieBanner();

  function saveCookieConsent(utmAllowed) {
    try {
      localStorage.setItem(
        'hamstone_cookie_consent',
        JSON.stringify({ essential: true, utm: utmAllowed, savedAt: new Date().toISOString() })
      );
      if (!utmAllowed) {
        sessionStorage.removeItem('hamstone_utm');
        state.utm = {};
      }
    } catch {}
    els.cookieBanner.hidden = true;
    showToast(utmAllowed ? 'Cookie preferences saved (All accepted)' : 'Saved: Essential cookies only', 'success');
  }

  els.cookieManageBtn?.addEventListener('click', () => {
    els.cookiePrefsRow.hidden = !els.cookiePrefsRow.hidden;
  });
  els.cookieEssentialBtn?.addEventListener('click', () => saveCookieConsent(false));
  els.cookieAcceptBtn?.addEventListener('click', () => {
    const allowUtm = els.cookiePrefsRow.hidden ? true : Boolean(els.cookieUtmToggle.checked);
    saveCookieConsent(allowUtm);
  });

  // --- SILKY EASED SMOOTH SCROLL (EaseInOutQuart + Sticky Header Offset) ---
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeScrollRaf = null;

  function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
  }

  function easedScrollTo(targetY, duration = 780) {
    if (activeScrollRaf) cancelAnimationFrame(activeScrollRaf);
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const destY = Math.min(maxY, Math.max(0, targetY));
    if (prefersReducedMotion) {
      window.scrollTo(0, destY);
      return;
    }
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    const delta = destY - startY;
    if (Math.abs(delta) < 2) return;

    const startTime = performance.now();
    const cancelOnUser = () => {
      if (activeScrollRaf) {
        cancelAnimationFrame(activeScrollRaf);
        activeScrollRaf = null;
      }
      window.removeEventListener('wheel', cancelOnUser);
      window.removeEventListener('touchstart', cancelOnUser);
    };
    window.addEventListener('wheel', cancelOnUser, { passive: true, once: true });
    window.addEventListener('touchstart', cancelOnUser, { passive: true, once: true });

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      window.scrollTo({ top: startY + delta * easeInOutQuart(t), behavior: 'instant' });
      if (t < 1) {
        activeScrollRaf = requestAnimationFrame(step);
      } else {
        activeScrollRaf = null;
        window.removeEventListener('wheel', cancelOnUser);
        window.removeEventListener('touchstart', cancelOnUser);
      }
    };
    activeScrollRaf = requestAnimationFrame(step);
  }

  function easedScrollToElement(el) {
    if (!el) return;
    const headerOffset = 78;
    const rect = el.getBoundingClientRect();
    const targetY = (window.scrollY || 0) + rect.top - headerOffset;
    const dist = Math.abs(targetY - (window.scrollY || 0));
    const dur = Math.min(920, Math.max(540, Math.round(dist * 0.45)));
    easedScrollTo(targetY, dur);
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const target = document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    setMobileMenu(false);
    setContactFab(false);
    if (hash === '#top') {
      easedScrollTo(0, 740);
    } else {
      easedScrollToElement(target);
    }
    if (history.replaceState) history.replaceState(null, '', hash);
  });

  // --- SMOOTH STAGGERED SCROLL REVEALS ---
  let revealObserver = null;

  function initScrollReveals(root = document) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('reveal-ready');

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
      );
    }

    const targets = root.querySelectorAll(
      '.section-header, .gallery-card, .video-reel-card, .lifestyle-editorial, .features-panel, .apartment-row, .booking-form-card, .booking-summary-card, .tracker-card, .faq-item'
    );
    targets.forEach((el, idx) => {
      if (el.dataset.revealBound) return;
      el.dataset.revealBound = '1';
      el.setAttribute('data-reveal', 'up');
      el.style.setProperty('--reveal-delay', `${Math.min(idx % 3, 2) * 85}ms`);
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.classList.add('is-revealed');
      } else {
        revealObserver.observe(el);
      }
    });
  }

  // --- SCROLL HANDLERS (Sticky Header, Progress Bar, Back To Top, Smooth Parallax & Nav Sync) ---
  const heroBgImg = document.querySelector('.hero-media img');
  const navLinks = Array.from(document.querySelectorAll('.main-nav a[href^="#"]'));
  const navSections = navLinks
    .map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
    .filter((item) => item.el);

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    els.header?.classList.toggle('scrolled', y > 24);
    if (els.backToTopBtn) els.backToTopBtn.hidden = y < 320;

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    if (els.scrollProgressBar) els.scrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;

    if (heroBgImg && !prefersReducedMotion && y < 1000) {
      heroBgImg.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0) scale(1.06)`;
    }

    let currentHash = '';
    for (const item of navSections) {
      if (item.el.getBoundingClientRect().top <= 160) {
        currentHash = item.link.getAttribute('href');
      }
    }
    navLinks.forEach((a) => {
      if (currentHash && a.getAttribute('href') === currentHash) {
        a.setAttribute('aria-current', 'page');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  initScrollReveals();

  els.backToTopBtn?.addEventListener('click', () => {
    easedScrollTo(0, 740);
  });

  // --- MOBILE MENU ---
  function setMobileMenu(open) {
    els.mobileDrawer.hidden = !open;
    els.mobileMenuBtn?.setAttribute('aria-expanded', String(open));
  }
  els.mobileMenuBtn?.addEventListener('click', () => setMobileMenu(els.mobileDrawer.hidden));
  els.mobileDrawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMobileMenu(false));
  });

  // --- FLOATING CONTACT BUTTON ---
  function setContactFab(open) {
    els.contactFabMenu.hidden = !open;
    els.contactFabBtn?.setAttribute('aria-expanded', String(open));
  }
  els.contactFabBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setContactFab(els.contactFabMenu.hidden);
  });
  document.getElementById('fabBookLink')?.addEventListener('click', () => setContactFab(false));
  document.addEventListener('click', (e) => {
    if (!els.contactFabMenu.hidden && !e.target.closest('.contact-fab-wrap')) {
      setContactFab(false);
    }
  });

  // --- GENERIC COPY BUTTONS ---
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyToClipboard(btn.dataset.copy, btn));
  });

  // --- FAQ ACCORDION ---
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      const answer = trigger.nextElementSibling;
      trigger.setAttribute('aria-expanded', String(!expanded));
      if (answer) answer.hidden = expanded;
    });
  });

  // --- SITE SEARCH MODAL ---
  function buildSearchIndex() {
    const items = [];
    for (const apt of state.apartments) {
      const cleanSize = String(apt.size_label || '').replace(/\s*[·•]\s*/g, ', ');
      items.push({
        title: apt.name,
        subtitle: `${formatNaira(apt.nightly_rate)} per night, ${cleanSize}, up to ${apt.max_guests} guests`,
        category: 'Suite',
        keywords: `${apt.name} ${apt.subtitle} ${apt.description} suite apartment rate price`.toLowerCase(),
        action: () => {
          selectApartment(apt.id);
          easedScrollToElement(document.getElementById('book'));
        },
      });
    }

    const staticEntries = [
      { title: 'Comfy Bedroom', subtitle: 'King upholstered bed, bronze drapes & recessed lighting', category: 'Feature', target: '#lifestyle', keywords: 'bedroom bed mattress sleep drapes' },
      { title: 'Spacious Living Room', subtitle: 'Veined marble tiles, dark velvet lounge & Smart TV', category: 'Feature', target: '#lifestyle', keywords: 'living room sofa lounge tv marble' },
      { title: 'Modern Bathroom', subtitle: 'Glass walk-in rain shower & veined marble walls', category: 'Feature', target: '#lifestyle', keywords: 'bathroom shower toilet modern bath' },
      { title: 'Fully Equipped Kitchen', subtitle: 'Cook and dine comfortably during your stay', category: 'Feature', target: '#lifestyle', keywords: 'kitchen cooking utensils dining' },
      { title: 'Fast WiFi & Air Conditioned', subtitle: 'High-speed internet & full split AC with 24/7 power', category: 'Feature', target: '#lifestyle', keywords: 'wifi internet air conditioning ac power electricity' },
      { title: 'Apartment Video Walkthrough', subtitle: 'Watch 3 real video tours of the living room, bedroom & finishes', category: 'Video', target: '#tour', keywords: 'video tour walkthrough clip reel watch inside' },
      { title: 'Book Your Stay', subtitle: 'Direct online reservation sent to Admin & WhatsApp 08060023341', category: 'Action', target: '#book', keywords: 'book reserve reservation checkout dates' },
      { title: 'Check Reservation Status', subtitle: 'Track your HAM-XXXXXX booking reference live', category: 'Action', target: '#status', keywords: 'track status lookup reference booking' },
      { title: 'Location & Directions (Ede, Osun State)', subtitle: 'Surulere Housing Estate, Zone B, Country Home, Ede, Osun State', category: 'Location', target: '#location', keywords: 'location address map ede osun surulere housing estate country home' },
      { title: 'Call or WhatsApp Reception', subtitle: 'Call 09021900499 or message WhatsApp 08060023341', category: 'Contact', target: '#location', keywords: 'phone call whatsapp contact number 09021900499 08060023341' },
    ];

    for (const s of staticEntries) {
      items.push({
        ...s,
        action: () => easedScrollToElement(document.querySelector(s.target)),
      });
    }

    document.querySelectorAll('.faq-item').forEach((faqEl) => {
      const q = faqEl.querySelector('.faq-trigger span')?.textContent?.trim() || '';
      const a = faqEl.querySelector('.faq-answer')?.textContent?.trim() || '';
      items.push({
        title: q,
        subtitle: a.slice(0, 95) + (a.length > 95 ? '…' : ''),
        category: 'FAQ',
        keywords: `${q} ${a} faq policy question`.toLowerCase(),
        action: () => {
          const btn = faqEl.querySelector('.faq-trigger');
          const ans = faqEl.querySelector('.faq-answer');
          btn?.setAttribute('aria-expanded', 'true');
          if (ans) ans.hidden = false;
          easedScrollToElement(faqEl);
        },
      });
    });

    return items;
  }

  function renderSearchResults(query) {
    const q = String(query || '').trim().toLowerCase();
    const index = buildSearchIndex();
    const matches = q
      ? index.filter((item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q) || item.keywords.includes(q))
      : index.slice(0, 7);

    if (matches.length === 0) {
      els.siteSearchResults.innerHTML = `<div style="padding:1.4rem;text-align:center;color:var(--text-muted);font-size:0.9375rem;">No results found for "<strong>${escapeHtml(query)}</strong>". Try searching for <em>WiFi</em>, <em>Bedroom</em>, <em>Ede</em>, or <em>Caution</em>.</div>`;
      return;
    }

    els.siteSearchResults.innerHTML = matches
      .slice(0, 10)
      .map(
        (m, idx) => `
      <button type="button" class="search-hit" data-hit-idx="${idx}">
        <div>
          <strong>${escapeHtml(m.title)}</strong>
          <span>${escapeHtml(m.subtitle)}</span>
        </div>
        <span class="search-cat">${escapeHtml(m.category)}</span>
      </button>
    `
      )
      .join('');

    els.siteSearchResults.querySelectorAll('[data-hit-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = matches[Number(btn.dataset.hitIdx)];
        closeSearchModal();
        hit?.action();
      });
    });
  }

  function openSearchModal() {
    setMobileMenu(false);
    els.searchModal.hidden = false;
    els.siteSearchInput.value = '';
    renderSearchResults('');
    setTimeout(() => els.siteSearchInput.focus(), 30);
  }

  function closeSearchModal() {
    els.searchModal.hidden = true;
  }

  els.openSearchBtn?.addEventListener('click', openSearchModal);
  els.mobileSearchBtn?.addEventListener('click', openSearchModal);
  els.closeSearchModal?.addEventListener('click', closeSearchModal);
  els.searchModal?.addEventListener('click', (e) => {
    if (e.target === els.searchModal) closeSearchModal();
  });
  els.siteSearchInput?.addEventListener('input', () => renderSearchResults(els.siteSearchInput.value));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearchModal();
      els.confirmModal.hidden = true;
      els.lightboxModal.hidden = true;
      setContactFab(false);
      setMobileMenu(false);
    }
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) && !['input', 'textarea', 'select'].includes(tag)) {
      e.preventDefault();
      openSearchModal();
    }
  });

  // --- VERTICAL SWIPE VIDEO REEL DECK (Touch, Mouse Drag, Keyboard & Playlist) ---
  const reelDeck = document.getElementById('reelDeck');
  const reelSlides = Array.from(document.querySelectorAll('.reel-slide'));
  const reelTrackBtns = Array.from(document.querySelectorAll('.reel-track-btn'));
  const reelTopBars = Array.from(document.querySelectorAll('#reelTopBars span'));
  const reelPrevBtn = document.getElementById('reelPrevBtn');
  const reelNextBtn = document.getElementById('reelNextBtn');
  const reelCounter = document.getElementById('reelCounter');
  const reelSwipeCue = document.getElementById('reelSwipeCue');
  const tourVideos = Array.from(document.querySelectorAll('.tour-video'));

  let activeReelIdx = 0;
  let userHasPlayedReel = false;
  let globalReelMuted = false;

  function syncReelVideoStates() {
    reelSlides.forEach((slide, i) => {
      const video = slide.querySelector('.tour-video');
      const overlay = slide.querySelector('.video-play-overlay');
      if (!video) return;
      video.muted = globalReelMuted;
      slide.classList.toggle('is-muted', globalReelMuted);
      const isPlaying = !video.paused && !video.ended;
      slide.classList.toggle('is-playing', isPlaying);
      if (overlay) overlay.classList.toggle('is-hidden', isPlaying);
      if (i !== activeReelIdx && !video.paused) video.pause();
    });
  }

  function applyReelPositions(dragOffsetPx = 0) {
    const deckH = reelDeck?.clientHeight || 580;
    const dragPct = (dragOffsetPx / deckH) * 100;

    reelSlides.forEach((slide, i) => {
      slide.classList.remove('is-active', 'is-prev', 'is-next', 'is-far-prev', 'is-far-next');
      const diff = i - activeReelIdx;

      if (dragOffsetPx !== 0) {
        if (diff === 0) {
          const shrink = Math.min(0.08, Math.abs(dragPct) * 0.0012);
          slide.style.zIndex = '5';
          slide.style.opacity = String(Math.max(0.55, 1 - Math.abs(dragPct) * 0.005));
          slide.style.transform = `translate3d(0, ${dragPct.toFixed(2)}%, 0) scale(${(1 - shrink).toFixed(3)})`;
        } else if (diff === 1 && dragOffsetPx < 0) {
          const y = 100 + dragPct;
          const s = 0.92 + Math.min(0.08, Math.abs(dragPct) * 0.0012);
          slide.style.zIndex = '6';
          slide.style.opacity = String(Math.min(1, 0.45 + Math.abs(dragPct) * 0.01));
          slide.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) scale(${s.toFixed(3)})`;
        } else if (diff === -1 && dragOffsetPx > 0) {
          const y = -100 + dragPct;
          const s = 0.92 + Math.min(0.08, Math.abs(dragPct) * 0.0012);
          slide.style.zIndex = '6';
          slide.style.opacity = String(Math.min(1, 0.45 + Math.abs(dragPct) * 0.01));
          slide.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) scale(${s.toFixed(3)})`;
        } else {
          slide.style.zIndex = '1';
          slide.style.opacity = '0';
          slide.style.transform = `translate3d(0, ${diff > 0 ? 115 : -115}%, 0) scale(0.88)`;
        }
        return;
      }

      // Clear inline drag styles so CSS spring transition takes over cleanly
      slide.style.zIndex = '';
      slide.style.opacity = '';
      slide.style.transform = '';

      if (diff === 0) slide.classList.add('is-active');
      else if (diff === -1) slide.classList.add('is-prev');
      else if (diff === 1) slide.classList.add('is-next');
      else if (diff < -1) slide.classList.add('is-far-prev');
      else slide.classList.add('is-far-next');
    });

    reelTrackBtns.forEach((btn, i) => {
      const active = i === activeReelIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    reelTopBars.forEach((bar, i) => bar.classList.toggle('is-active', i === activeReelIdx));
    if (reelCounter) reelCounter.textContent = `${activeReelIdx + 1} / ${reelSlides.length}`;
    if (reelPrevBtn) reelPrevBtn.disabled = activeReelIdx === 0;
    if (reelNextBtn) reelNextBtn.disabled = activeReelIdx === reelSlides.length - 1;
  }

  function goToReel(nextIdx, autoPlayIfActive = true) {
    const clamped = Math.max(0, Math.min(reelSlides.length - 1, nextIdx));
    const changed = clamped !== activeReelIdx;
    activeReelIdx = clamped;
    applyReelPositions(0);

    if (changed && reelSwipeCue) reelSwipeCue.classList.add('is-gone');

    tourVideos.forEach((v, i) => {
      if (i !== activeReelIdx && !v.paused) v.pause();
    });

    if (autoPlayIfActive && userHasPlayedReel) {
      const activeVideo = reelSlides[activeReelIdx]?.querySelector('.tour-video');
      activeVideo?.play().catch(() => {});
    }
    syncReelVideoStates();
  }

  function toggleActiveReelPlayback(slide) {
    const video = slide?.querySelector('.tour-video');
    if (!video) return;
    if (video.paused || video.ended) {
      userHasPlayedReel = true;
      tourVideos.forEach((other) => {
        if (other !== video && !other.paused) other.pause();
      });
      video.muted = globalReelMuted;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    syncReelVideoStates();
  }

  if (reelDeck && reelSlides.length > 0) {
    applyReelPositions(0);

    reelPrevBtn?.addEventListener('click', () => goToReel(activeReelIdx - 1));
    reelNextBtn?.addEventListener('click', () => goToReel(activeReelIdx + 1));
    reelTrackBtns.forEach((btn) => {
      btn.addEventListener('click', () => goToReel(Number(btn.dataset.reelIndex || 0)));
    });

    reelSlides.forEach((slide) => {
      const video = slide.querySelector('.tour-video');
      const overlay = slide.querySelector('.video-play-overlay');
      const playToggleBtn = slide.querySelector('[data-reel-playtoggle]');
      const muteBtn = slide.querySelector('[data-reel-mute]');

      overlay?.addEventListener('click', (e) => {
        if (reelDeck.dataset.justDragged === '1') return;
        e.stopPropagation();
        toggleActiveReelPlayback(slide);
      });
      playToggleBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleActiveReelPlayback(slide);
      });
      muteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        globalReelMuted = !globalReelMuted;
        syncReelVideoStates();
      });
      video?.addEventListener('play', syncReelVideoStates);
      video?.addEventListener('pause', syncReelVideoStates);
      video?.addEventListener('ended', syncReelVideoStates);
    });

    // Pointer / Touch Vertical Swipe Gesture with Rubber-Band Physics
    let dragStartY = 0;
    let dragDeltaY = 0;
    let isPointerDown = false;
    let pointerMoved = false;

    const onDragStart = (clientY, target) => {
      if (target?.closest('.reel-slide-tools')) return;
      isPointerDown = true;
      pointerMoved = false;
      dragStartY = clientY;
      dragDeltaY = 0;
      reelDeck.dataset.justDragged = '0';
      reelDeck.classList.add('is-dragging');
    };

    const onDragMove = (clientY) => {
      if (!isPointerDown) return;
      let delta = clientY - dragStartY;
      if (Math.abs(delta) > 8) pointerMoved = true;
      // Add subtle edge resistance at top of clip 1 and bottom of last clip
      if ((activeReelIdx === 0 && delta > 0) || (activeReelIdx === reelSlides.length - 1 && delta < 0)) {
        delta *= 0.28;
      }
      dragDeltaY = delta;
      applyReelPositions(dragDeltaY);
    };

    const onDragEnd = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      reelDeck.classList.remove('is-dragging');
      const threshold = 54;
      if (pointerMoved) {
        reelDeck.dataset.justDragged = '1';
        setTimeout(() => {
          reelDeck.dataset.justDragged = '0';
        }, 180);
      }
      if (dragDeltaY < -threshold && activeReelIdx < reelSlides.length - 1) {
        goToReel(activeReelIdx + 1);
      } else if (dragDeltaY > threshold && activeReelIdx > 0) {
        goToReel(activeReelIdx - 1);
      } else {
        applyReelPositions(0);
      }
    };

    reelDeck.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target?.closest('.reel-slide-tools')) return;
      e.preventDefault();
      onDragStart(e.clientY, e.target);
    });
    window.addEventListener('mousemove', (e) => onDragMove(e.clientY));
    window.addEventListener('mouseup', onDragEnd);

    reelDeck.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) onDragStart(e.touches[0].clientY, e.target);
      },
      { passive: true }
    );
    reelDeck.addEventListener(
      'touchmove',
      (e) => {
        if (!isPointerDown || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - dragStartY;
        if (Math.abs(dy) > 10) e.preventDefault();
        onDragMove(e.touches[0].clientY);
      },
      { passive: false }
    );
    reelDeck.addEventListener('touchend', onDragEnd);
    reelDeck.addEventListener('touchcancel', onDragEnd);

    // Tap active slide body to pause/play when overlay is hidden
    reelDeck.addEventListener('click', (e) => {
      if (reelDeck.dataset.justDragged === '1') return;
      if (e.target.closest('.reel-slide-tools') || e.target.closest('.video-play-overlay')) return;
      toggleActiveReelPlayback(reelSlides[activeReelIdx]);
    });

    // Keyboard Up/Down arrow navigation when deck is focused
    reelDeck.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goToReel(activeReelIdx + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToReel(activeReelIdx - 1);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleActiveReelPlayback(reelSlides[activeReelIdx]);
      }
    });
  }

  // --- PHOTO LIGHTBOX ---
  document.querySelectorAll('[data-lightbox]').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.lightboxImg.src = btn.dataset.lightbox;
      els.lightboxImg.alt = btn.dataset.caption || 'Hamstone Apartment';
      els.lightboxCaption.textContent = btn.dataset.caption || '';
      els.lightboxModal.hidden = false;
    });
  });
  els.closeLightbox?.addEventListener('click', () => (els.lightboxModal.hidden = true));
  els.lightboxModal?.addEventListener('click', (e) => {
    if (e.target === els.lightboxModal) els.lightboxModal.hidden = true;
  });

  // --- BOOKING FORM PROGRESS BAR & FIELD VALIDATION ---
  function setFieldState(inputEl, errorId, message) {
    const errEl = document.getElementById(errorId);
    if (message) {
      inputEl?.classList.add('is-invalid');
      inputEl?.classList.remove('is-valid');
      inputEl?.setAttribute('aria-invalid', 'true');
      if (errEl) {
        errEl.textContent = message;
        errEl.hidden = false;
      }
    } else {
      inputEl?.classList.remove('is-invalid');
      inputEl?.removeAttribute('aria-invalid');
      if (inputEl && inputEl.value.trim()) inputEl.classList.add('is-valid');
      if (errEl) {
        errEl.textContent = '';
        errEl.hidden = true;
      }
    }
  }

  function updateBookingProgress() {
    const nights = calcNights(els.checkInInput.value, els.checkOutInput.value);
    const checks = [
      Boolean(els.apartmentSelect.value),
      nights >= 1 && !findLocalConflict(els.checkInInput.value, els.checkOutInput.value),
      els.guestNameInput.value.trim().length >= 2,
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(els.guestEmailInput.value.trim()),
      els.guestPhoneInput.value.replace(/\D/g, '').length >= 7,
      els.guestWhatsappInput.value.replace(/\D/g, '').length >= 7,
    ];
    const doneCount = checks.filter(Boolean).length;
    const ratio = doneCount / checks.length;
    const pct = Math.round(ratio * 100);
    if (els.bookingProgressFill) els.bookingProgressFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
    if (els.bookingProgressPct) els.bookingProgressPct.textContent = `${pct}% Complete`;
    els.bookingProgressTrack?.setAttribute('aria-valuenow', String(pct));

    els.stepLbl1?.classList.toggle('active', checks[0] && checks[1]);
    els.stepLbl2?.classList.toggle('active', checks[2] && checks[3] && checks[4]);
    els.stepLbl3?.classList.toggle('active', pct === 100);
  }

  let whatsappTouched = false;
  els.guestWhatsappInput?.addEventListener('input', () => {
    whatsappTouched = Boolean(els.guestWhatsappInput.value.trim());
    setFieldState(els.guestWhatsappInput, 'err-guest_whatsapp', '');
    updateBookingProgress();
  });
  els.guestPhoneInput?.addEventListener('input', () => {
    if (!whatsappTouched) els.guestWhatsappInput.value = els.guestPhoneInput.value;
    setFieldState(els.guestPhoneInput, 'err-guest_phone', '');
    updateBookingProgress();
  });
  els.guestNameInput?.addEventListener('input', () => {
    setFieldState(els.guestNameInput, 'err-guest_name', '');
    updateBookingProgress();
  });
  els.guestEmailInput?.addEventListener('input', () => {
    setFieldState(els.guestEmailInput, 'err-guest_email', '');
    updateBookingProgress();
  });

  // --- APARTMENTS & AVAILABILITY ---
  function getSelectedApartment() {
    return state.apartments.find((a) => a.id === state.selectedApartmentId) || state.apartments[0];
  }

  function renderApartments() {
    if (!state.apartments.length) {
      els.apartmentsGrid.innerHTML = `
        <div class="empty-state-card">
          <h3>All Suites Are Currently Offline for Direct Booking</h3>
          <p>Reach our reception desk directly and we will check same-day suite availability for you in Ede.</p>
          <div class="empty-state-actions">
            <a href="https://wa.me/2348060023341" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">WhatsApp 08060023341</a>
            <a href="tel:09021900499" class="btn btn-outline btn-sm">Call 09021900499</a>
          </div>
        </div>
      `;
      els.apartmentSelect.innerHTML = `<option value="">No active suites available</option>`;
      return;
    }

    els.apartmentsGrid.innerHTML = state.apartments
      .map(
        (apt) => `
      <article class="apartment-row ${apt.id === state.selectedApartmentId ? 'selected' : ''}" data-apt-id="${escapeHtml(apt.id)}">
        <div class="apt-media">
          <img src="${escapeHtml(apt.image_url)}" alt="${escapeHtml(apt.name)}" width="960" height="720" />
        </div>
        <div class="apt-body">
          <div>
            <div class="apt-top-line">
              <h3 class="apt-name">${escapeHtml(apt.name)}</h3>
              <div class="suite-rate-figure">${formatNaira(apt.nightly_rate)} <span>/ night</span></div>
            </div>
            <p class="apt-specs">${escapeHtml(apt.subtitle)}, accommodates up to ${apt.max_guests} guests</p>
            <p class="apt-desc">${escapeHtml(apt.description)}</p>
          </div>
          <div class="apt-actions">
            <span class="apt-caution">Refundable caution deposit: ${formatNaira(apt.caution_fee)}</span>
            <button type="button" class="btn select-apt-btn" data-select-apt="${escapeHtml(apt.id)}">
              <span>Reserve this suite</span>
              <span class="btn-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </article>
    `
      )
      .join('');

    els.apartmentsGrid.querySelectorAll('[data-select-apt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectApartment(btn.dataset.selectApt);
        easedScrollToElement(document.getElementById('book'));
      });
    });

    initScrollReveals(els.apartmentsGrid);

    els.apartmentSelect.innerHTML = state.apartments
      .map(
        (apt) =>
          `<option value="${escapeHtml(apt.id)}">${escapeHtml(apt.name)} (${formatNaira(apt.nightly_rate)} per night, up to ${apt.max_guests} guests)</option>`
      )
      .join('');

    if (state.selectedApartmentId) els.apartmentSelect.value = state.selectedApartmentId;
  }

  async function selectApartment(aptId) {
    state.selectedApartmentId = aptId;
    els.apartmentSelect.value = aptId;

    document.querySelectorAll('.apartment-row').forEach((card) => {
      card.classList.toggle('selected', card.dataset.aptId === aptId);
    });

    const apt = getSelectedApartment();
    if (!apt) return;

    els.summaryImg.src = apt.image_url;
    els.summaryBadge.textContent = apt.subtitle;
    els.summaryAptName.textContent = apt.name;

    const currentGuests = Number(els.guestsInput.value || 1);
    els.guestsInput.innerHTML = Array.from({ length: apt.max_guests }, (_, i) => {
      const n = i + 1;
      return `<option value="${n}" ${n === Math.min(currentGuests, apt.max_guests) ? 'selected' : ''}>${n} Guest${n > 1 ? 's' : ''}</option>`;
    }).join('');

    await loadAvailability(apt.id);
    updateSummaryAndAvailability();
    updateBookingProgress();
  }

  async function loadAvailability(apartmentId) {
    if (els.bookedDatesList) {
      els.bookedDatesList.innerHTML =
        '<li><div class="sk-line-dark w-80 shimmer-dark"></div></li><li><div class="sk-line-dark w-60 shimmer-dark"></div></li>';
    }
    try {
      const res = await fetch(`/api/availability?apartmentId=${encodeURIComponent(apartmentId)}`);
      const data = await res.json();
      state.availability = { booked: data.booked || [], blocked: data.blocked || [] };
    } catch {
      state.availability = { booked: [], blocked: [] };
    }

    const today = formatDateISO(0);
    const items = [
      ...state.availability.booked
        .filter((b) => b.check_out >= today)
        .map((b) => `<li>Reserved: <strong>${b.check_in}</strong> &rarr; <strong>${b.check_out}</strong></li>`),
      ...state.availability.blocked
        .filter((b) => b.end_date >= today)
        .map((b) => `<li>Unavailable: <strong>${b.start_date}</strong> &rarr; <strong>${b.end_date}</strong></li>`),
    ];

    els.bookedDatesList.innerHTML =
      items.length > 0 ? items.slice(0, 6).join('') : '<li>All upcoming dates are currently open!</li>';

    if (els.summaryUrgencyNote) {
      const upcomingCount = state.availability.booked.filter((b) => b.check_out >= today).length;
      els.summaryUrgencyNote.textContent =
        upcomingCount > 0
          ? `${upcomingCount} upcoming stay${upcomingCount > 1 ? 's are' : ' is'} already booked on this suite. Reserve today to hold your dates.`
          : `Direct reservation for this suite in Ede, with immediate confirmation sent to reception.`;
    }
  }

  function findLocalConflict(ci, co) {
    for (const b of state.availability.booked) {
      if (b.check_in < co && b.check_out > ci) return `Already booked from ${b.check_in} to ${b.check_out}`;
    }
    for (const bl of state.availability.blocked) {
      if (bl.start_date < co && bl.end_date > ci) return `Unavailable from ${bl.start_date} to ${bl.end_date}`;
    }
    return null;
  }

  function updateSummaryAndAvailability() {
    const apt = getSelectedApartment();
    if (!apt) return;

    const ci = els.checkInInput.value;
    const co = els.checkOutInput.value;
    const nights = calcNights(ci, co);

    if (nights < 1) {
      els.availabilityBanner.className = 'availability-banner conflict';
      els.availabilityText.textContent = 'Check-out date must be after check-in date';
      els.rateFormulaLabel.textContent = `${formatNaira(apt.nightly_rate)} × 0 nights`;
      els.subtotalAmount.textContent = formatNaira(0);
      els.cautionAmount.textContent = formatNaira(apt.caution_fee);
      els.totalAmount.textContent = formatNaira(0);
      return;
    }

    const subtotal = apt.nightly_rate * nights;
    const total = subtotal + Number(apt.caution_fee || 0);
    els.rateFormulaLabel.textContent = `${formatNaira(apt.nightly_rate)} × ${nights} night${nights > 1 ? 's' : ''}`;
    els.subtotalAmount.textContent = formatNaira(subtotal);
    els.cautionAmount.textContent = formatNaira(apt.caution_fee);
    els.totalAmount.textContent = formatNaira(total);

    const conflict = findLocalConflict(ci, co);
    if (conflict) {
      els.availabilityBanner.className = 'availability-banner conflict';
      els.availabilityText.textContent = conflict;
    } else {
      els.availabilityBanner.className = 'availability-banner available';
      els.availabilityText.textContent = `Available for ${nights} night${nights > 1 ? 's' : ''} (${ci} → ${co})`;
    }
  }

  els.apartmentSelect?.addEventListener('change', () => selectApartment(els.apartmentSelect.value));

  els.checkInInput?.addEventListener('change', () => {
    if (els.checkOutInput.value <= els.checkInInput.value) {
      const next = new Date(`${els.checkInInput.value}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      els.checkOutInput.value = next.toISOString().slice(0, 10);
    }
    els.checkOutInput.min = els.checkInInput.value;
    setFieldState(els.checkInInput, 'err-check_in', '');
    setFieldState(els.checkOutInput, 'err-check_out', '');
    updateSummaryAndAvailability();
    updateBookingProgress();
  });

  els.checkOutInput?.addEventListener('change', () => {
    setFieldState(els.checkOutInput, 'err-check_out', '');
    updateSummaryAndAvailability();
    updateBookingProgress();
  });

  function showBookingError(msg) {
    els.bookingSuccessBanner.hidden = true;
    els.bookingErrorText.textContent = msg;
    els.bookingError.hidden = false;
  }

  function clearBookingBanners() {
    els.bookingError.hidden = true;
    els.bookingSuccessBanner.hidden = true;
  }

  els.bookingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBookingBanners();

    const fd = new FormData(els.bookingForm);
    const payload = Object.fromEntries(fd.entries());
    payload.guests = Number(payload.guests || 1);
    payload.utm = state.utm || {};

    let valid = true;
    const nights = calcNights(payload.check_in, payload.check_out);
    if (nights < 1) {
      setFieldState(els.checkOutInput, 'err-check_out', 'Check-out must be at least 1 night after check-in.');
      valid = false;
    }
    if (!payload.guest_name?.trim() || payload.guest_name.trim().length < 2) {
      setFieldState(els.guestNameInput, 'err-guest_name', 'Please enter your full name.');
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(payload.guest_email || '').trim())) {
      setFieldState(els.guestEmailInput, 'err-guest_email', 'Please enter a valid email address.');
      valid = false;
    }
    if (String(payload.guest_phone || '').replace(/\D/g, '').length < 7) {
      setFieldState(els.guestPhoneInput, 'err-guest_phone', 'Please enter a valid phone number.');
      valid = false;
    }
    if (String(payload.guest_whatsapp || '').replace(/\D/g, '').length < 7) {
      setFieldState(els.guestWhatsappInput, 'err-guest_whatsapp', 'Please enter a valid WhatsApp number.');
      valid = false;
    }

    if (!valid) {
      return showBookingError('Please fix the highlighted fields above before confirming your reservation.');
    }

    els.submitBookingBtn.disabled = true;
    els.submitBookingBtn.classList.add('is-loading');
    els.submitBookingBtn.querySelector('.btn-label').textContent = 'Sending reservation…';

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showBookingError(data.error || 'Unable to complete booking. Please try again.');
        return;
      }

      state.lastBooking = data;
      els.bookingSuccessText.textContent = `Reservation ${data.booking.booking_ref} confirmed and delivered to Hamstone Admin & WhatsApp!`;
      els.bookingSuccessBanner.hidden = false;
      showToast(`Reservation ${data.booking.booking_ref} confirmed!`, 'success');
      openConfirmationModal(data);

      els.bookingForm.reset();
      whatsappTouched = false;
      els.bookingForm.querySelectorAll('.is-valid, .is-invalid').forEach((el) => el.classList.remove('is-valid', 'is-invalid'));
      els.apartmentSelect.value = state.selectedApartmentId;
      initDefaultDates();
      await loadAvailability(state.selectedApartmentId);
      updateSummaryAndAvailability();
      updateBookingProgress();
    } catch {
      showBookingError('Network error while submitting your reservation. Please retry.');
    } finally {
      els.submitBookingBtn.disabled = false;
      els.submitBookingBtn.classList.remove('is-loading');
      els.submitBookingBtn.querySelector('.btn-label').textContent = 'Confirm reservation';
    }
  });

  function openConfirmationModal(data) {
    const { booking, whatsapp } = data;
    els.modalBookingRef.textContent = booking.booking_ref;
    els.modalDetailsGrid.innerHTML = `
      <div><span>Apartment</span><strong>${escapeHtml(booking.apartment_name)}</strong></div>
      <div><span>Guest Name</span><strong>${escapeHtml(booking.guest_name)}</strong></div>
      <div><span>Check-in</span><strong>${escapeHtml(booking.check_in)}</strong></div>
      <div><span>Check-out</span><strong>${escapeHtml(booking.check_out)}</strong></div>
      <div><span>Duration &amp; guests</span><strong>${booking.nights} night(s), ${booking.guests} guest(s)</strong></div>
      <div><span>Total Amount</span><strong>${formatNaira(booking.total_amount)}</strong></div>
    `;

    const adminDisplay = state.settings?.admin_whatsapp_display || '08060023341';
    els.modalWaStatus.textContent =
      whatsapp.status === 'sent'
        ? `Delivered to Hamstone WhatsApp (${adminDisplay})`
        : `Saved with Hamstone Reception. Tap below to send via WhatsApp (${adminDisplay}).`;
    els.modalWaPreview.textContent = whatsapp.message_body;
    els.modalWaSendBtn.href = whatsapp.wa_link;
    els.modalWaSendBtn.textContent = `Send Booking Details to Admin WhatsApp (${adminDisplay})`;

    els.confirmModal.hidden = false;
  }

  els.closeConfirmModal?.addEventListener('click', () => (els.confirmModal.hidden = true));
  els.confirmModal?.addEventListener('click', (e) => {
    if (e.target === els.confirmModal) els.confirmModal.hidden = true;
  });

  els.copyRefBtn?.addEventListener('click', () => copyToClipboard(els.modalBookingRef.textContent, els.copyRefBtn));
  els.copyWaMsgBtn?.addEventListener('click', () => copyToClipboard(els.modalWaPreview.textContent, els.copyWaMsgBtn));
  els.printReceiptBtn?.addEventListener('click', () => window.print());

  // --- BOOKING STATUS LOOKUP ---
  els.lookupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ref = els.lookupRefInput.value.trim();
    if (!ref) return;
    els.lookupBtn.disabled = true;
    els.lookupBtn.classList.add('is-loading');
    els.lookupResult.hidden = false;
    els.lookupResult.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:0.55rem;"><div class="sk-line w-40 shimmer"></div><div class="sk-line w-80 shimmer"></div></div>';

    try {
      const res = await fetch(`/api/bookings/lookup?ref=${encodeURIComponent(ref)}`);
      const data = await res.json();
      if (!res.ok) {
        els.lookupResult.innerHTML = `<div class="state-banner state-error" style="margin:0;"><div class="state-icon">!</div><div class="state-copy">${escapeHtml(data.error)}</div></div>`;
        return;
      }
      const b = data.booking;
      els.lookupResult.innerHTML = `
        <div class="tracker-result-grid">
          <div>
            <strong>${escapeHtml(b.booking_ref)}</strong>, ${escapeHtml(b.apartment_name)}<br />
            <span style="color:var(--text-muted);font-size:0.875rem;">Guest: ${escapeHtml(b.guest_name)}, ${escapeHtml(b.check_in)} to ${escapeHtml(b.check_out)} (${b.nights} nights), ${formatNaira(b.total_amount)}</span>
          </div>
          <span class="status-pill status-${escapeHtml(b.status)}">${escapeHtml(b.status.replace('_', ' '))}</span>
        </div>
      `;
    } catch {
      els.lookupResult.innerHTML = `<div class="state-banner state-error" style="margin:0;"><div class="state-icon">!</div><div class="state-copy">Unable to check status right now. Please try again.</div></div>`;
    } finally {
      els.lookupBtn.disabled = false;
      els.lookupBtn.classList.remove('is-loading');
    }
  });

  function initDefaultDates() {
    const today = formatDateISO(0);
    const ci = formatDateISO(1);
    const co = formatDateISO(3);
    els.checkInInput.min = today;
    els.checkInInput.value = ci;
    els.checkOutInput.min = ci;
    els.checkOutInput.value = co;
  }

  function renderApartmentsSkeleton() {
    els.apartmentsGrid.innerHTML = Array.from(
      { length: 3 },
      () =>
        '<div class="skeleton-row"><div class="sk-media shimmer"></div><div class="sk-body"><div class="sk-line w-40 shimmer"></div><div class="sk-line w-80 shimmer"></div><div class="sk-line w-100 shimmer"></div></div></div>'
    ).join('');
  }

  async function boot() {
    initDefaultDates();
    els.apartmentsError.hidden = true;
    renderApartmentsSkeleton();
    try {
      const res = await fetch('/api/property');
      if (!res.ok) throw new Error('Property API failed');
      const data = await res.json();
      state.settings = data.settings;
      state.apartments = data.apartments || [];
      if (data.updated_at) renderUpdatedDates(data.updated_at);

      if (state.settings) {
        const waDisp = state.settings.admin_whatsapp_display || '08060023341';
        const waE164 = state.settings.admin_whatsapp_e164 || '2348060023341';
        const callPhone = state.settings.call_phone || '09021900499';
        const footerCall = document.getElementById('footerCallPhone');
        const footerWa = document.getElementById('footerWhatsappPhone');
        const footerWaLink = document.getElementById('footerWhatsappLink');
        const heroContactBtn = document.getElementById('heroContactBtn');
        const copyCallBtn = document.getElementById('copyCallBtn');
        const copyWaBtn = document.getElementById('copyWaBtn');
        if (footerCall) footerCall.textContent = callPhone;
        if (footerWa) footerWa.textContent = waDisp;
        if (footerWaLink) footerWaLink.href = `https://wa.me/${waE164}`;
        if (heroContactBtn) heroContactBtn.href = `https://wa.me/${waE164}`;
        if (copyCallBtn) copyCallBtn.dataset.copy = callPhone;
        if (copyWaBtn) copyWaBtn.dataset.copy = waDisp;
      }

      if (state.apartments.length > 0) {
        state.selectedApartmentId = state.apartments[0].id;
        renderApartments();
        await selectApartment(state.selectedApartmentId);
      }
    } catch (err) {
      console.error('Failed to load Hamstone property info:', err);
      els.apartmentsError.hidden = false;
      els.apartmentsGrid.innerHTML = '';
    }
  }

  els.retryApartmentsBtn?.addEventListener('click', boot);
  boot();
})();
