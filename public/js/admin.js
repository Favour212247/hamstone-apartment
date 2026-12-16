(() => {
  const state = {
    overview: null,
    filter: 'all',
    search: '',
    activeBookingId: null,
    eventSource: null,
    confirmCallback: null,
  };

  const els = {
    loginScreen: document.getElementById('loginScreen'),
    adminShell: document.getElementById('adminShell'),
    adminFloatingControls: document.getElementById('adminFloatingControls'),
    openSidebarBtn: document.getElementById('openSidebarBtn'),
    mobileAdminDrawer: document.getElementById('mobileAdminDrawer'),
    mobileAdminSearchBtn: document.getElementById('mobileAdminSearchBtn'),
    mobileAdminThemeBtn: document.getElementById('mobileAdminThemeBtn'),
    mobileLogoutBtn: document.getElementById('mobileLogoutBtn'),
    loginThemeBtn: document.getElementById('loginThemeBtn'),
    adminThemeBtn: document.getElementById('adminThemeBtn'),
    adminSearchShortcutBtn: document.getElementById('adminSearchShortcutBtn'),
    adminScrollProgressBar: document.getElementById('adminScrollProgressBar'),
    adminSearchModal: document.getElementById('adminSearchModal'),
    closeAdminSearchModal: document.getElementById('closeAdminSearchModal'),
    adminModalSearchInput: document.getElementById('adminModalSearchInput'),
    adminModalSearchResults: document.getElementById('adminModalSearchResults'),
    adminFabBtn: document.getElementById('adminFabBtn'),
    adminFabMenu: document.getElementById('adminFabMenu'),
    fabJumpBlockBtn: document.getElementById('fabJumpBlockBtn'),
    loginForm: document.getElementById('loginForm'),
    loginEmail: document.getElementById('loginEmail'),
    loginPassword: document.getElementById('loginPassword'),
    loginError: document.getElementById('loginError'),
    loginErrorText: document.getElementById('loginErrorText'),
    loginBtn: document.getElementById('loginBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    printAdminBtn: document.getElementById('printAdminBtn'),
    pageTitle: document.getElementById('pageTitle'),
    topAdminWa: document.getElementById('topAdminWa'),
    lastSyncedTime: document.getElementById('lastSyncedTime'),
    waFeedNumber: document.getElementById('waFeedNumber'),
    pendingBadge: document.getElementById('pendingBadge'),
    waLogCount: document.getElementById('waLogCount'),
    statTotal: document.getElementById('statTotal'),
    statPending: document.getElementById('statPending'),
    statConfirmed: document.getElementById('statConfirmed'),
    confirmRateFill: document.getElementById('confirmRateFill'),
    confirmRateLabel: document.getElementById('confirmRateLabel'),
    statRevenue: document.getElementById('statRevenue'),
    bookingsTableBody: document.getElementById('bookingsTableBody'),
    bookingSearch: document.getElementById('bookingSearch'),
    waLogsList: document.getElementById('waLogsList'),
    sendTestWaBtn: document.getElementById('sendTestWaBtn'),
    suitesEditorGrid: document.getElementById('suitesEditorGrid'),
    blockDateForm: document.getElementById('blockDateForm'),
    blockAptSelect: document.getElementById('blockAptSelect'),
    blockStartInput: document.getElementById('blockStartInput'),
    blockEndInput: document.getElementById('blockEndInput'),
    blockReasonInput: document.getElementById('blockReasonInput'),
    blockedDatesList: document.getElementById('blockedDatesList'),
    settingsForm: document.getElementById('settingsForm'),
    settingsError: document.getElementById('settingsError'),
    settingsErrorText: document.getElementById('settingsErrorText'),
    settingsSuccess: document.getElementById('settingsSuccess'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    setWaProvider: document.getElementById('setWaProvider'),
    openNewBookingBtn: document.getElementById('openNewBookingBtn'),
    newBookingModal: document.getElementById('newBookingModal'),
    closeNewBookingModal: document.getElementById('closeNewBookingModal'),
    cancelNewBookingBtn: document.getElementById('cancelNewBookingBtn'),
    newBookingForm: document.getElementById('newBookingForm'),
    nbAptSelect: document.getElementById('nbAptSelect'),
    nbCheckIn: document.getElementById('nbCheckIn'),
    nbCheckOut: document.getElementById('nbCheckOut'),
    newBookingError: document.getElementById('newBookingError'),
    newBookingErrorText: document.getElementById('newBookingErrorText'),
    submitNewBookingBtn: document.getElementById('submitNewBookingBtn'),
    openAddSuiteBtn: document.getElementById('openAddSuiteBtn'),
    addSuiteModal: document.getElementById('addSuiteModal'),
    closeAddSuiteModal: document.getElementById('closeAddSuiteModal'),
    cancelAddSuiteBtn: document.getElementById('cancelAddSuiteBtn'),
    addSuiteForm: document.getElementById('addSuiteForm'),
    asPhotoFile: document.getElementById('asPhotoFile'),
    addSuiteError: document.getElementById('addSuiteError'),
    addSuiteErrorText: document.getElementById('addSuiteErrorText'),
    submitAddSuiteBtn: document.getElementById('submitAddSuiteBtn'),
    detailModal: document.getElementById('detailModal'),
    closeDetailModal: document.getElementById('closeDetailModal'),
    detailRef: document.getElementById('detailRef'),
    copyDetailRefBtn: document.getElementById('copyDetailRefBtn'),
    detailGuestName: document.getElementById('detailGuestName'),
    detailSuiteInfo: document.getElementById('detailSuiteInfo'),
    detailGrid: document.getElementById('detailGrid'),
    detailStatus: document.getElementById('detailStatus'),
    detailPayment: document.getElementById('detailPayment'),
    detailNotes: document.getElementById('detailNotes'),
    detailUpdateForm: document.getElementById('detailUpdateForm'),
    detailReplyGuestWa: document.getElementById('detailReplyGuestWa'),
    detailResendWaBtn: document.getElementById('detailResendWaBtn'),
    detailForwardAdminWa: document.getElementById('detailForwardAdminWa'),
    actionConfirmModal: document.getElementById('actionConfirmModal'),
    actionConfirmTitle: document.getElementById('actionConfirmTitle'),
    actionConfirmBody: document.getElementById('actionConfirmBody'),
    actionConfirmCancel: document.getElementById('actionConfirmCancel'),
    actionConfirmOk: document.getElementById('actionConfirmOk'),
    adminBackToTop: document.getElementById('adminBackToTop'),
    overviewError: document.getElementById('overviewError'),
    overviewErrorText: document.getElementById('overviewErrorText'),
    retryOverviewBtn: document.getElementById('retryOverviewBtn'),
    toastContainer: document.getElementById('toastContainer'),
  };

  function formatNaira(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    els.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  async function copyText(text, btn) {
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
    if (btn) {
      const orig = btn.dataset.orig || btn.textContent;
      btn.dataset.orig = orig;
      btn.classList.add('copied');
      btn.textContent = 'Copied!';
      setTimeout(() => {
        btn.classList.remove('copied');
        btn.textContent = orig;
      }, 1500);
    }
    toast('Copied to clipboard', 'success');
  }

  // --- THEME TOGGLE ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('hamstone_theme', theme);
    } catch {}
    const isDark = theme === 'dark';
    els.adminThemeBtn?.setAttribute('aria-pressed', String(isDark));
    els.loginThemeBtn?.setAttribute('aria-pressed', String(isDark));
    if (els.mobileAdminThemeBtn) {
      els.mobileAdminThemeBtn.textContent = isDark ? 'Switch to Light Cream' : 'Switch to Dark Espresso';
    }
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  els.loginThemeBtn?.addEventListener('click', toggleTheme);
  els.adminThemeBtn?.addEventListener('click', toggleTheme);
  els.mobileAdminThemeBtn?.addEventListener('click', toggleTheme);

  // --- PASSWORD TOGGLES ---
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.togglePw);
      if (!input) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-pressed', String(!showing));
    });
  });

  // --- MOBILE DRAWER ---
  function setMobileDrawer(open) {
    if (els.mobileAdminDrawer) els.mobileAdminDrawer.hidden = !open;
    els.openSidebarBtn?.setAttribute('aria-expanded', String(open));
  }
  els.openSidebarBtn?.addEventListener('click', () => setMobileDrawer(els.mobileAdminDrawer.hidden));

  // --- FLOATING DESK CONTACT FAB ---
  function setAdminFab(open) {
    if (els.adminFabMenu) els.adminFabMenu.hidden = !open;
    els.adminFabBtn?.setAttribute('aria-expanded', String(open));
  }
  els.adminFabBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setAdminFab(els.adminFabMenu.hidden);
  });
  els.fabJumpBlockBtn?.addEventListener('click', () => {
    setAdminFab(false);
    switchTab('calendar');
    window.scrollTo({ top: 180, behavior: 'instant' });
  });
  document.addEventListener('click', (e) => {
    if (els.adminFabMenu && !els.adminFabMenu.hidden && !e.target.closest('.contact-fab-wrap')) {
      setAdminFab(false);
    }
  });

  // --- SUBTLE EASED SCROLL + REVEALS (Rule 9: <= 400ms, <= 12px) ---
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function easedScrollToTop(duration = 400) {
    if (prefersReducedMotion) return window.scrollTo(0, 0);
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    if (startY < 2) return;
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const ease = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
      window.scrollTo({ top: startY * (1 - ease), behavior: 'instant' });
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function animateAdminCards() {
    if (prefersReducedMotion) return;
    document.documentElement.classList.add('reveal-ready');
    document.querySelectorAll('.stat-card, .panel-card').forEach((el, idx) => {
      el.setAttribute('data-reveal', 'up');
      el.style.setProperty('--reveal-delay', `${Math.min(idx, 3) * 45}ms`);
      requestAnimationFrame(() => el.classList.add('is-revealed'));
    });
  }
  animateAdminCards();

  function onAdminScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (els.adminBackToTop) els.adminBackToTop.hidden = y < 280;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    if (els.adminScrollProgressBar) els.adminScrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  window.addEventListener('scroll', onAdminScroll, { passive: true });
  onAdminScroll();
  els.adminBackToTop?.addEventListener('click', () => easedScrollToTop(400));
  els.printAdminBtn?.addEventListener('click', () => window.print());

  // --- TAB SWITCHING ---
  const tabTitles = {
    bookings: 'Reservations overview',
    whatsapp: 'WhatsApp reservation feed',
    apartments: 'Suites & nightly rates',
    calendar: 'Availability & date holds',
    settings: 'Desk & WhatsApp settings',
  };

  function switchTab(tab) {
    document.querySelectorAll('[data-tab]').forEach((b) => {
      const isCurrent = b.dataset.tab === tab;
      b.classList.toggle('active', isCurrent);
      if (isCurrent) {
        b.setAttribute('aria-current', 'page');
      } else {
        b.removeAttribute('aria-current');
      }
    });
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
    if (els.pageTitle) els.pageTitle.textContent = tabTitles[tab] || 'Reception desk';
    setMobileDrawer(false);
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // --- COMMAND SEARCH MODAL (/ or Cmd+K) ---
  function buildAdminSearchIndex() {
    const items = [];
    for (const b of state.overview?.bookings || []) {
      items.push({
        title: `${b.booking_ref}, ${b.guest_name}`,
        subtitle: `${b.apartment_name}, ${b.check_in} to ${b.check_out}, ${formatNaira(b.total_amount)} (${b.status})`,
        category: 'Booking',
        keywords: `${b.booking_ref} ${b.guest_name} ${b.guest_phone} ${b.guest_email} ${b.apartment_name} ${b.status}`.toLowerCase(),
        action: () => {
          switchTab('bookings');
          openDetailModal(b.id);
        },
      });
    }
    for (const apt of state.overview?.apartments || []) {
      items.push({
        title: apt.name,
        subtitle: `${formatNaira(apt.nightly_rate)} per night, up to ${apt.max_guests} guests`,
        category: 'Suite',
        keywords: `${apt.name} ${apt.subtitle} rate price suite`.toLowerCase(),
        action: () => switchTab('apartments'),
      });
    }
    const navItems = [
      { title: 'Incoming & Active Reservations', subtitle: 'View guest ledger and approve stays', category: 'Section', tab: 'bookings', keywords: 'bookings ledger stays guests' },
      { title: 'WhatsApp Alert Feed', subtitle: 'Inspect formatted WhatsApp alerts for 08060023341', category: 'Section', tab: 'whatsapp', keywords: 'whatsapp alerts dispatch log' },
      { title: 'Suites & Nightly Pricing', subtitle: 'Edit rates, caution fees, and availability', category: 'Section', tab: 'apartments', keywords: 'suites pricing rates rooms' },
      { title: 'Block Apartment Dates', subtitle: 'Hold dates offline for walk-ins or maintenance', category: 'Section', tab: 'calendar', keywords: 'block calendar hold dates maintenance' },
      { title: 'WhatsApp & Security Settings', subtitle: 'Configure CallMeBot, Meta Cloud API, Twilio, or password', category: 'Section', tab: 'settings', keywords: 'settings password whatsapp api callmebot twilio meta' },
    ];
    for (const n of navItems) {
      items.push({ ...n, action: () => switchTab(n.tab) });
    }
    return items;
  }

  function renderAdminSearchResults(query) {
    const q = String(query || '').trim().toLowerCase();
    const index = buildAdminSearchIndex();
    const hits = q
      ? index.filter((x) => x.title.toLowerCase().includes(q) || x.subtitle.toLowerCase().includes(q) || x.keywords.includes(q))
      : index.slice(0, 7);

    if (!hits.length) {
      els.adminModalSearchResults.innerHTML = `<div style="padding:1.3rem;text-align:center;color:var(--text-muted);">No matches for "<strong>${escapeHtml(query)}</strong>".</div>`;
      return;
    }

    els.adminModalSearchResults.innerHTML = hits
      .slice(0, 10)
      .map(
        (m, i) => `
      <button type="button" class="search-hit" data-admin-hit="${i}">
        <div>
          <strong>${escapeHtml(m.title)}</strong>
          <span>${escapeHtml(m.subtitle)}</span>
        </div>
        <span class="search-cat">${escapeHtml(m.category)}</span>
      </button>
    `
      )
      .join('');

    els.adminModalSearchResults.querySelectorAll('[data-admin-hit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = hits[Number(btn.dataset.adminHit)];
        closeAdminSearch();
        hit?.action();
      });
    });
  }

  function openAdminSearch() {
    setMobileDrawer(false);
    els.adminSearchModal.hidden = false;
    els.adminModalSearchInput.value = '';
    renderAdminSearchResults('');
    setTimeout(() => els.adminModalSearchInput.focus(), 30);
  }

  function closeAdminSearch() {
    els.adminSearchModal.hidden = true;
  }

  els.adminSearchShortcutBtn?.addEventListener('click', openAdminSearch);
  els.mobileAdminSearchBtn?.addEventListener('click', openAdminSearch);
  els.closeAdminSearchModal?.addEventListener('click', closeAdminSearch);
  els.adminSearchModal?.addEventListener('click', (e) => {
    if (e.target === els.adminSearchModal) closeAdminSearch();
  });
  els.adminModalSearchInput?.addEventListener('input', () => renderAdminSearchResults(els.adminModalSearchInput.value));

  // --- CUSTOM CONFIRM MODAL ---
  function openConfirmDialog({ title, body, okLabel = 'Confirm', onConfirm }) {
    els.actionConfirmTitle.textContent = title;
    els.actionConfirmBody.textContent = body;
    els.actionConfirmOk.textContent = okLabel;
    state.confirmCallback = onConfirm;
    els.actionConfirmModal.hidden = false;
  }

  function closeConfirmDialog() {
    els.actionConfirmModal.hidden = true;
    state.confirmCallback = null;
  }

  els.actionConfirmCancel?.addEventListener('click', closeConfirmDialog);
  els.actionConfirmModal?.addEventListener('click', (e) => {
    if (e.target === els.actionConfirmModal) closeConfirmDialog();
  });
  els.actionConfirmOk?.addEventListener('click', async () => {
    const cb = state.confirmCallback;
    closeConfirmDialog();
    if (cb) await cb();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeConfirmDialog();
      closeAdminSearch();
      els.detailModal.hidden = true;
      if (els.newBookingModal) els.newBookingModal.hidden = true;
      if (els.addSuiteModal) els.addSuiteModal.hidden = true;
      setMobileDrawer(false);
      setAdminFab(false);
    }
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (
      !els.adminShell.hidden &&
      (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) &&
      !['input', 'textarea', 'select'].includes(tag)
    ) {
      e.preventDefault();
      openAdminSearch();
    }
  });

  document.querySelectorAll('#statusFilters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.filter = pill.dataset.filter;
      document.querySelectorAll('#statusFilters .pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderBookings();
    });
  });

  els.bookingSearch?.addEventListener('input', () => {
    state.search = els.bookingSearch.value.trim().toLowerCase();
    renderBookings();
  });

  function syncProviderBoxes() {
    const val = els.setWaProvider.value;
    document.querySelectorAll('.provider-box').forEach((box) => {
      box.hidden = box.dataset.provider !== val;
    });
  }
  els.setWaProvider?.addEventListener('change', syncProviderBoxes);

  function setAuthenticatedUI(isAuth) {
    els.loginScreen.hidden = isAuth;
    els.adminShell.hidden = !isAuth;
    if (els.adminFloatingControls) els.adminFloatingControls.hidden = !isAuth;
  }

  async function checkSession() {
    const res = await fetch('/api/admin/session');
    const data = await res.json();
    if (data.authenticated) {
      setAuthenticatedUI(true);
      showAdminSkeletons();
      await loadOverview();
      connectLiveFeed();
    } else {
      setAuthenticatedUI(false);
    }
  }

  els.loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.loginError.hidden = true;
    els.loginBtn.disabled = true;
    els.loginBtn.classList.add('is-loading');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: els.loginEmail.value.trim(),
          password: els.loginPassword.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        els.loginErrorText.textContent = data.error || 'Invalid credentials.';
        els.loginError.hidden = false;
        return;
      }
      setAuthenticatedUI(true);
      showAdminSkeletons();
      await loadOverview();
      connectLiveFeed();
    } finally {
      els.loginBtn.disabled = false;
      els.loginBtn.classList.remove('is-loading');
    }
  });

  function requestSignOut() {
    setMobileDrawer(false);
    openConfirmDialog({
      title: 'Sign Out of Reception Desk?',
      body: 'You will need your desk email and password to sign back in.',
      okLabel: 'Sign Out',
      onConfirm: async () => {
        if (state.eventSource) state.eventSource.close();
        await fetch('/api/admin/logout', { method: 'POST' });
        setAuthenticatedUI(false);
      },
    });
  }
  els.logoutBtn?.addEventListener('click', requestSignOut);
  els.mobileLogoutBtn?.addEventListener('click', requestSignOut);

  function showAdminSkeletons() {
    els.statTotal.innerHTML = '<span class="sk-kpi shimmer"></span>';
    els.statPending.innerHTML = '<span class="sk-kpi shimmer"></span>';
    els.statConfirmed.innerHTML = '<span class="sk-kpi shimmer"></span>';
    els.statRevenue.innerHTML = '<span class="sk-kpi sk-kpi-wide shimmer"></span>';
    els.bookingsTableBody.innerHTML = Array.from(
      { length: 4 },
      () =>
        '<tr class="sk-tr"><td><div class="sk-line w-60 shimmer"></div></td><td><div class="sk-line w-80 shimmer"></div></td><td><div class="sk-line w-80 shimmer"></div></td><td><div class="sk-line w-50 shimmer"></div></td><td><div class="sk-line w-60 shimmer"></div></td><td class="no-print"><div class="sk-line w-80 shimmer"></div></td></tr>'
    ).join('');
    if (els.waLogsList) {
      els.waLogsList.innerHTML = Array.from(
        { length: 2 },
        () => '<div class="sk-card"><div class="sk-line w-50 shimmer"></div><div class="sk-line w-100 shimmer"></div><div class="sk-line w-80 shimmer"></div></div>'
      ).join('');
    }
    if (els.suitesEditorGrid) {
      els.suitesEditorGrid.innerHTML = Array.from(
        { length: 3 },
        () => '<div class="sk-card"><div class="sk-media shimmer"></div><div class="sk-line w-80 shimmer"></div><div class="sk-line w-60 shimmer"></div></div>'
      ).join('');
    }
  }

  els.refreshBtn?.addEventListener('click', async () => {
    els.refreshBtn.classList.add('is-loading');
    showAdminSkeletons();
    await loadOverview(true);
    els.refreshBtn.classList.remove('is-loading');
  });

  function connectLiveFeed() {
    if (state.eventSource) state.eventSource.close();
    const es = new EventSource('/api/admin/events');
    es.addEventListener('new_booking', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        toast(`New Reservation ${data.booking.booking_ref}: ${data.booking.guest_name} (${data.booking.apartment_name})`, 'success');
      } catch {
        toast('New reservation received', 'success');
      }
      loadOverview();
    });
    es.addEventListener('booking_updated', () => loadOverview());
    es.addEventListener('booking_deleted', () => loadOverview());
    state.eventSource = es;
  }

  async function loadOverview(showToast = false) {
    if (els.overviewError) els.overviewError.hidden = true;
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401) {
        setAuthenticatedUI(false);
        return;
      }
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      state.overview = data;

      els.statTotal.textContent = data.stats.total_bookings;
      els.statPending.textContent = data.stats.pending;
      const confirmedActive = data.stats.confirmed + data.stats.checked_in + data.stats.completed;
      const nonCancelled = Math.max(1, data.stats.total_bookings - data.stats.cancelled);
      const rate = data.stats.total_bookings > 0 ? Math.round((confirmedActive / nonCancelled) * 100) : 0;
      els.statConfirmed.textContent = data.stats.confirmed + data.stats.checked_in;
      if (els.confirmRateFill) els.confirmRateFill.style.transform = `scaleX(${(rate / 100).toFixed(3)})`;
      if (els.confirmRateLabel) els.confirmRateLabel.textContent = `${rate}% confirmed`;

      els.statRevenue.textContent = formatNaira(data.stats.total_revenue);
      els.pendingBadge.textContent = data.stats.pending;
      els.waLogCount.textContent = data.whatsappLogs.length;

      els.topAdminWa.textContent = data.settings.admin_whatsapp_display || '08060023341';
      els.waFeedNumber.textContent = `+${data.settings.admin_whatsapp_e164 || '2348060023341'}`;
      if (els.lastSyncedTime) {
        els.lastSyncedTime.textContent = new Date(data.updated_at || Date.now()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      renderBookings();
      renderWhatsAppLogs();
      renderSuitesEditor();
      renderBlockedDates();
      populateSettings(data.settings);

      if (showToast) toast('Desk ledger refreshed', 'success');
    } catch (err) {
      if (els.overviewError) {
        els.overviewErrorText.textContent = `Unable to load reservations right now (${err.message}).`;
        els.overviewError.hidden = false;
      }
      toast('Could not refresh desk ledger', 'error');
    }
  }

  els.retryOverviewBtn?.addEventListener('click', () => loadOverview(true));

  function formatUtmSummary(utm) {
    if (!utm || typeof utm !== 'object') return '';
    return [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ');
  }

  function renderBookings() {
    const bookings = (state.overview?.bookings || []).filter((b) => {
      if (state.filter !== 'all' && b.status !== state.filter) return false;
      if (state.search) {
        const utmStr = formatUtmSummary(b.utm);
        const hay = `${b.booking_ref} ${b.guest_name} ${b.guest_phone} ${b.guest_email} ${b.apartment_name} ${utmStr}`.toLowerCase();
        if (!hay.includes(state.search)) return false;
      }
      return true;
    });

    if (bookings.length === 0) {
      const hasActiveFilters = state.filter !== 'all' || Boolean(state.search);
      els.bookingsTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-cell">
            <div class="empty-cell-inner">
              <strong>${hasActiveFilters ? 'No reservations match your current filter or search.' : 'No reservations recorded yet.'}</strong>
              ${hasActiveFilters ? '<button type="button" class="btn btn-outline btn-xs" id="clearBookingFiltersBtn">Clear Search &amp; Filters</button>' : '<span class="muted">New bookings from the public website will appear here in real time.</span>'}
            </div>
          </td>
        </tr>
      `;
      document.getElementById('clearBookingFiltersBtn')?.addEventListener('click', () => {
        state.filter = 'all';
        state.search = '';
        if (els.bookingSearch) els.bookingSearch.value = '';
        document.querySelectorAll('#statusFilters .pill').forEach((p) => p.classList.toggle('active', p.dataset.filter === 'all'));
        renderBookings();
      });
      return;
    }

    els.bookingsTableBody.innerHTML = bookings
      .map((b) => {
        const utmSummary = formatUtmSummary(b.utm);
        return `
      <tr>
        <td>
          <div class="ref-row">
            <span class="ref-code">${escapeHtml(b.booking_ref)}</span>
            <button type="button" class="copy-chip no-print" data-copy-val="${escapeHtml(b.booking_ref)}">Copy</button>
          </div>
          <div class="muted" style="margin-top:4px;">${escapeHtml(String(b.created_at || '').slice(0, 16))}</div>
          ${utmSummary ? `<span class="utm-tag">Source: ${escapeHtml(utmSummary)}</span>` : ''}
        </td>
        <td>
          <strong>${escapeHtml(b.guest_name)}</strong>
          <div class="muted">${escapeHtml(b.guest_phone)}, WhatsApp ${escapeHtml(b.guest_whatsapp)}</div>
          <div class="muted">${escapeHtml(b.guest_email)}</div>
        </td>
        <td>
          <strong>${escapeHtml(b.apartment_name)}</strong>
          <div class="muted">${escapeHtml(b.check_in)} &rarr; ${escapeHtml(b.check_out)} (${b.nights} nights, ${b.guests} guests)</div>
          ${b.special_requests ? `<div class="muted" style="max-width:220px;">Note: ${escapeHtml(b.special_requests)}</div>` : ''}
        </td>
        <td>
          <strong>${formatNaira(b.total_amount)}</strong>
          <div class="muted">${formatNaira(b.nightly_rate)}/night</div>
        </td>
        <td>
          <span class="status-pill status-${escapeHtml(b.status)}">${escapeHtml(b.status.replace('_', ' '))}</span><br />
          <span class="pay-pill">Payment: ${escapeHtml(b.payment_status.replace('_', ' '))}</span>
        </td>
        <td class="no-print">
          <div class="row-actions">
            <button type="button" class="btn btn-outline btn-xs" data-open-detail="${b.id}">Details</button>
            ${b.status === 'pending' ? `<button type="button" class="btn btn-primary btn-xs" data-quick-confirm="${b.id}">Approve</button>` : ''}
            <a href="${escapeHtml(b.guest_whatsapp_reply_link)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-xs">Message guest</a>
            <a href="${escapeHtml(b.whatsapp_link)}" target="_blank" rel="noopener" class="btn btn-outline btn-xs">Send to desk</a>
            <button type="button" class="btn btn-danger btn-xs" data-delete-booking="${b.id}" data-delete-ref="${escapeHtml(b.booking_ref)}">Remove</button>
          </div>
        </td>
      </tr>
    `;
      })
      .join('');

    els.bookingsTableBody.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copyVal, btn));
    });
    els.bookingsTableBody.querySelectorAll('[data-open-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(Number(btn.dataset.openDetail)));
    });
    els.bookingsTableBody.querySelectorAll('[data-quick-confirm]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.quickConfirm);
        await fetch(`/api/admin/bookings/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'confirmed' }),
        });
        toast('Reservation approved', 'success');
        loadOverview();
      });
    });
    els.bookingsTableBody.querySelectorAll('[data-delete-booking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.deleteBooking);
        const ref = btn.dataset.deleteRef || '';
        openConfirmDialog({
          title: `Remove Reservation ${ref}?`,
          body: 'This will permanently delete this stay from the ledger and reopen its dates for online booking.',
          okLabel: 'Remove Reservation',
          onConfirm: async () => {
            await fetch(`/api/admin/bookings/${id}`, { method: 'DELETE' });
            toast(`Reservation ${ref} removed`, 'success');
            loadOverview();
          },
        });
      });
    });
  }

  function openDetailModal(id) {
    const b = (state.overview?.bookings || []).find((x) => x.id === id);
    if (!b) return;
    state.activeBookingId = id;
    els.detailRef.textContent = b.booking_ref;
    els.detailGuestName.textContent = b.guest_name;
    els.detailSuiteInfo.textContent = `${b.apartment_name}, ${b.check_in} to ${b.check_out} (${b.nights} night(s), ${b.guests} guest(s))`;
    const utmStr = formatUtmSummary(b.utm) || 'Direct / Organic';
    els.detailGrid.innerHTML = `
      <div><span>Phone</span><strong>${escapeHtml(b.guest_phone)}</strong></div>
      <div><span>WhatsApp</span><strong>${escapeHtml(b.guest_whatsapp)}</strong></div>
      <div><span>Email</span><strong>${escapeHtml(b.guest_email)}</strong></div>
      <div><span>Arrival Time</span><strong>${escapeHtml(b.arrival_time || 'Standard (2:00 PM)')}</strong></div>
      <div><span>Total Reservation</span><strong>${formatNaira(b.total_amount)}</strong></div>
      <div><span>Campaign Source</span><strong>${escapeHtml(utmStr)}</strong></div>
      <div style="grid-column:1/-1;"><span>Guest Requests</span><strong>${escapeHtml(b.special_requests || 'None')}</strong></div>
    `;
    els.detailStatus.value = b.status;
    els.detailPayment.value = b.payment_status;
    els.detailNotes.value = b.admin_notes || '';
    els.detailReplyGuestWa.href = b.guest_whatsapp_reply_link;
    els.detailForwardAdminWa.href = b.whatsapp_link;
    els.detailModal.hidden = false;
  }

  els.copyDetailRefBtn?.addEventListener('click', () => copyText(els.detailRef.textContent, els.copyDetailRefBtn));
  els.closeDetailModal?.addEventListener('click', () => (els.detailModal.hidden = true));
  els.detailModal?.addEventListener('click', (e) => {
    if (e.target === els.detailModal) els.detailModal.hidden = true;
  });

  // --- REAL PHOTO UPLOAD HELPER ---
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read selected image'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadSuitePhoto(file) {
    const dataUrl = await fileToDataUrl(file);
    const res = await fetch('/api/admin/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data_url: dataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Image upload failed');
    return data.url;
  }

  // --- RECORD WALK-IN / PHONE BOOKING MODAL ---
  function openNewBookingModal() {
    if (els.newBookingError) els.newBookingError.hidden = true;
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    if (els.nbCheckIn) els.nbCheckIn.value = today;
    if (els.nbCheckOut) els.nbCheckOut.value = tomorrow;
    els.newBookingModal.hidden = false;
  }
  els.openNewBookingBtn?.addEventListener('click', openNewBookingModal);
  els.closeNewBookingModal?.addEventListener('click', () => (els.newBookingModal.hidden = true));
  els.cancelNewBookingBtn?.addEventListener('click', () => (els.newBookingModal.hidden = true));
  els.newBookingModal?.addEventListener('click', (e) => {
    if (e.target === els.newBookingModal) els.newBookingModal.hidden = true;
  });

  els.newBookingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.newBookingError.hidden = true;
    els.submitNewBookingBtn.disabled = true;
    els.submitNewBookingBtn.classList.add('is-loading');
    try {
      const fd = new FormData(els.newBookingForm);
      const payload = Object.fromEntries(fd.entries());
      payload.guests = Number(payload.guests || 1);
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        els.newBookingErrorText.textContent = data.error || 'Could not record booking.';
        els.newBookingError.hidden = false;
        return;
      }
      els.newBookingForm.reset();
      els.newBookingModal.hidden = true;
      toast(`Reservation ${data.booking.booking_ref} recorded`, 'success');
      await loadOverview();
    } finally {
      els.submitNewBookingBtn.disabled = false;
      els.submitNewBookingBtn.classList.remove('is-loading');
    }
  });

  // --- ADD NEW SUITE MODAL ---
  els.openAddSuiteBtn?.addEventListener('click', () => {
    els.addSuiteError.hidden = true;
    els.addSuiteModal.hidden = false;
  });
  els.closeAddSuiteModal?.addEventListener('click', () => (els.addSuiteModal.hidden = true));
  els.cancelAddSuiteBtn?.addEventListener('click', () => (els.addSuiteModal.hidden = true));
  els.addSuiteModal?.addEventListener('click', (e) => {
    if (e.target === els.addSuiteModal) els.addSuiteModal.hidden = true;
  });

  els.addSuiteForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.addSuiteError.hidden = true;
    els.submitAddSuiteBtn.disabled = true;
    els.submitAddSuiteBtn.classList.add('is-loading');
    try {
      const fd = new FormData(els.addSuiteForm);
      const payload = {
        name: fd.get('name'),
        subtitle: fd.get('subtitle'),
        nightly_rate: Number(fd.get('nightly_rate')),
        caution_fee: Number(fd.get('caution_fee')),
        max_guests: Number(fd.get('max_guests')),
        size_label: fd.get('size_label'),
        description: fd.get('description'),
      };
      const file = els.asPhotoFile?.files?.[0];
      if (file) {
        payload.image_url = await uploadSuitePhoto(file);
      }
      const res = await fetch('/api/admin/apartments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        els.addSuiteErrorText.textContent = data.error || 'Could not publish suite.';
        els.addSuiteError.hidden = false;
        return;
      }
      els.addSuiteForm.reset();
      els.addSuiteModal.hidden = true;
      toast(`Published "${data.apartment.name}"`, 'success');
      await loadOverview();
    } catch (err) {
      els.addSuiteErrorText.textContent = err.message || 'Upload error.';
      els.addSuiteError.hidden = false;
    } finally {
      els.submitAddSuiteBtn.disabled = false;
      els.submitAddSuiteBtn.classList.remove('is-loading');
    }
  });

  // --- RESEND WHATSAPP ALERT FROM DETAIL MODAL ---
  els.detailResendWaBtn?.addEventListener('click', async () => {
    if (!state.activeBookingId) return;
    els.detailResendWaBtn.disabled = true;
    try {
      const res = await fetch(`/api/admin/bookings/${state.activeBookingId}/resend-whatsapp`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast(`WhatsApp alert dispatched (${data.whatsapp.status})`, 'success');
        await loadOverview();
      } else {
        toast(data.error || 'Could not resend alert', 'error');
      }
    } finally {
      els.detailResendWaBtn.disabled = false;
    }
  });

  els.detailUpdateForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeBookingId) return;
    const res = await fetch(`/api/admin/bookings/${state.activeBookingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: els.detailStatus.value,
        payment_status: els.detailPayment.value,
        admin_notes: els.detailNotes.value,
      }),
    });
    if (res.ok) {
      toast('Reservation updated', 'success');
      els.detailModal.hidden = true;
      loadOverview();
    }
  });

  function renderWhatsAppLogs() {
    const logs = state.overview?.whatsappLogs || [];
    if (logs.length === 0) {
      els.waLogsList.innerHTML = `<p class="muted">No WhatsApp alerts logged yet.</p>`;
      return;
    }
    els.waLogsList.innerHTML = logs
      .map(
        (log, i) => `
      <div class="wa-log-item">
        <div class="wa-log-top">
          <div>
            <strong>${escapeHtml(log.booking_ref || 'ALERT')}</strong>
            <span class="muted"> &rarr; ${escapeHtml(log.recipient)} via ${escapeHtml(log.provider)}, ${escapeHtml(log.created_at)}</span>
          </div>
          <span class="status-pill ${log.status === 'sent' ? 'status-confirmed' : log.status === 'failed' ? 'status-cancelled' : 'status-pending'}">
            ${escapeHtml(log.status.replace(/_/g, ' '))}
          </span>
        </div>
        <pre class="wa-log-body">${escapeHtml(log.message_body)}</pre>
        <div class="row-actions" style="justify-content:space-between;align-items:center;">
          <span class="muted">${escapeHtml(log.provider_response)}</span>
          <div class="row-actions">
            <button type="button" class="copy-chip" data-copy-wa-idx="${i}">Copy Text</button>
            <a href="${escapeHtml(log.wa_link)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-xs">Open in WhatsApp</a>
          </div>
        </div>
      </div>
    `
      )
      .join('');

    els.waLogsList.querySelectorAll('[data-copy-wa-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const log = logs[Number(btn.dataset.copyWaIdx)];
        if (log) copyText(log.message_body, btn);
      });
    });
  }

  els.sendTestWaBtn?.addEventListener('click', async () => {
    els.sendTestWaBtn.disabled = true;
    els.sendTestWaBtn.classList.add('is-loading');
    try {
      const res = await fetch('/api/admin/whatsapp/test', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast(`WhatsApp test alert logged (${data.whatsapp.status})`, 'success');
        loadOverview();
      }
    } finally {
      els.sendTestWaBtn.disabled = false;
      els.sendTestWaBtn.classList.remove('is-loading');
    }
  });

  function renderSuitesEditor() {
    const apts = state.overview?.apartments || [];
    els.suitesEditorGrid.innerHTML = apts
      .map(
        (apt) => `
      <form class="suite-edit-card" data-edit-apt="${escapeHtml(apt.id)}">
        <img src="${escapeHtml(apt.image_url)}" alt="${escapeHtml(apt.name)}" width="960" height="720" />
        <div class="suite-edit-body">
          <div class="field">
            <label>Suite name</label>
            <input type="text" name="name" value="${escapeHtml(apt.name)}" required />
          </div>
          <div class="field-row">
            <div class="field">
              <label>Nightly rate (₦)</label>
              <input type="number" name="nightly_rate" value="${apt.nightly_rate}" min="0" required />
            </div>
            <div class="field">
              <label>Caution fee (₦)</label>
              <input type="number" name="caution_fee" value="${apt.caution_fee}" min="0" required />
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Max guests</label>
              <input type="number" name="max_guests" value="${apt.max_guests}" min="1" max="16" required />
            </div>
            <div class="field">
              <label>Visibility</label>
              <select name="is_active">
                <option value="1" ${apt.is_active ? 'selected' : ''}>Active (bookable)</option>
                <option value="0" ${!apt.is_active ? 'selected' : ''}>Hidden</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Replace photo (optional)</label>
            <input type="file" name="photo_file" accept="image/jpeg,image/png,image/webp" />
          </div>
          <div class="suite-card-footer-btns">
            <button type="submit" class="btn btn-primary btn-sm">Update suite</button>
            <button type="button" class="btn btn-danger btn-sm" data-delete-apt="${escapeHtml(apt.id)}" data-delete-apt-name="${escapeHtml(apt.name)}">Delete</button>
          </div>
        </div>
      </form>
    `
      )
      .join('');

    els.suitesEditorGrid.querySelectorAll('[data-edit-apt]').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = form.dataset.editApt;
        const fd = new FormData(form);
        const body = {
          name: fd.get('name'),
          nightly_rate: Number(fd.get('nightly_rate')),
          caution_fee: Number(fd.get('caution_fee')),
          max_guests: Number(fd.get('max_guests')),
          is_active: fd.get('is_active') === '1',
        };
        const fileInput = form.querySelector('input[name="photo_file"]');
        if (fileInput?.files?.[0]) {
          try {
            body.image_url = await uploadSuitePhoto(fileInput.files[0]);
          } catch (err) {
            return toast(err.message, 'error');
          }
        }
        const res = await fetch(`/api/admin/apartments/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          toast('Suite updated live', 'success');
          loadOverview();
        }
      });
    });

    els.suitesEditorGrid.querySelectorAll('[data-delete-apt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.deleteApt;
        const name = btn.dataset.deleteAptName;
        openConfirmDialog({
          title: `Delete "${name}"?`,
          body: 'This removes the suite permanently from the booking site (suites with past bookings cannot be deleted and should be hidden instead).',
          okLabel: 'Delete Suite',
          onConfirm: async () => {
            const res = await fetch(`/api/admin/apartments/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok) return toast(data.error || 'Could not delete suite', 'error');
            toast(`Deleted "${name}"`, 'success');
            loadOverview();
          },
        });
      });
    });

    const optsHtml = apts.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join('');
    if (els.blockAptSelect) els.blockAptSelect.innerHTML = optsHtml;
    if (els.nbAptSelect) els.nbAptSelect.innerHTML = optsHtml;
  }

  function renderBlockedDates() {
    const list = state.overview?.blockedDates || [];
    if (list.length === 0) {
      els.blockedDatesList.innerHTML = `<p class="muted">No dates are currently held offline.</p>`;
      return;
    }
    els.blockedDatesList.innerHTML = list
      .map(
        (b) => `
      <div class="blocked-item">
        <div>
          <strong>${escapeHtml(b.apartment_name || b.apartment_id)}</strong>
          <div class="muted">${escapeHtml(b.start_date)} &rarr; ${escapeHtml(b.end_date)}, ${escapeHtml(b.reason)}</div>
        </div>
        <button type="button" class="btn btn-danger btn-xs" data-unblock="${b.id}">Release</button>
      </div>
    `
      )
      .join('');

    els.blockedDatesList.querySelectorAll('[data-unblock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.unblock);
        openConfirmDialog({
          title: 'Release Held Dates?',
          body: 'These dates will reopen for online guest reservations immediately.',
          okLabel: 'Release Dates',
          onConfirm: async () => {
            await fetch(`/api/admin/blocked-dates/${id}`, { method: 'DELETE' });
            toast('Held dates released', 'success');
            loadOverview();
          },
        });
      });
    });
  }

  els.blockDateForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/blocked-dates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apartment_id: els.blockAptSelect.value,
        start_date: els.blockStartInput.value,
        end_date: els.blockEndInput.value,
        reason: els.blockReasonInput.value.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Failed to hold dates', 'error');
    els.blockDateForm.reset();
    toast('Dates held offline', 'success');
    loadOverview();
  });

  function populateSettings(s) {
    if (!s) return;
    const adminEmailEl = document.getElementById('setAdminEmail');
    if (adminEmailEl) adminEmailEl.value = s.admin_email || 'admin@hamstoneapartment.com';
    document.getElementById('setAdminWa').value = s.admin_whatsapp_display || '08060023341';
    document.getElementById('setCallPhone').value = s.call_phone || '09021900499';
    document.getElementById('setCheckIn').value = s.check_in_time || '2:00 PM';
    document.getElementById('setCheckOut').value = s.check_out_time || '12:00 PM';
    els.setWaProvider.value = s.whatsapp_provider || 'wa_link';
    document.getElementById('setCallmebotKey').value = s.callmebot_apikey || '';
    document.getElementById('setMetaPhoneId').value = s.meta_phone_number_id || '';
    document.getElementById('setMetaToken').value = s.meta_access_token || '';
    document.getElementById('setTwilioSid').value = s.twilio_account_sid || '';
    document.getElementById('setTwilioToken').value = s.twilio_auth_token || '';
    document.getElementById('setTwilioFrom').value = s.twilio_from_number || 'whatsapp:+14155238886';
    syncProviderBoxes();
  }

  els.settingsForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.settingsSuccess.hidden = true;
    if (els.settingsError) els.settingsError.hidden = true;
    els.saveSettingsBtn.disabled = true;
    els.saveSettingsBtn.classList.add('is-loading');
    try {
      const fd = new FormData(els.settingsForm);
      const payload = Object.fromEntries(fd.entries());
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (els.settingsError) {
          els.settingsErrorText.textContent = data.error || 'Could not update settings.';
          els.settingsError.hidden = false;
        }
        return;
      }
      document.getElementById('setCurrentPassword').value = '';
      document.getElementById('setNewPassword').value = '';
      els.settingsSuccess.hidden = false;
      toast('Desk settings saved', 'success');
      loadOverview();
    } finally {
      els.saveSettingsBtn.disabled = false;
      els.saveSettingsBtn.classList.remove('is-loading');
    }
  });

  checkSession();
})();
