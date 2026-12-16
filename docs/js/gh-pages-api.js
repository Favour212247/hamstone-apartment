/* ==========================================================================
   HAMSTONE APARTMENT — STATIC GITHUB PAGES API ADAPTER
   Powers https://favour212247.github.io/hamstone-apartment/ so bookings,
   availability, lookup, WhatsApp dispatch, and /admin.html work smoothly
   on static GitHub Pages with zero backend server required.
   ========================================================================== */
(() => {
  const STORE_KEY = 'hamstone_ghpages_store_v2';
  const AUTH_KEY = 'hamstone_ghpages_auth_v2';

  const DEFAULT_SETTINGS = {
    property_name: 'HAMSTONE APARTMENT',
    tagline: 'Live Smart. Stay Stylish.',
    sub_tagline: 'Your comfort, our priority.',
    location_line1: 'Surulere Housing Estate, Zone B',
    location_line2: 'Country Home,',
    location_line3: 'Ede, Osun State',
    call_phone: '09021900499',
    admin_whatsapp_display: '08060023341',
    admin_whatsapp_e164: '2348060023341',
    currency_symbol: '₦',
    check_in_time: '2:00 PM',
    check_out_time: '12:00 PM',
    admin_email: 'admin@hamstoneapartment.com',
    admin_password: 'hamstone2026',
    whatsapp_provider: 'wa_link',
    callmebot_apikey: '',
    meta_phone_number_id: '',
    meta_access_token: '',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_from_number: 'whatsapp:+14155238886',
  };

  const DEFAULT_APARTMENTS = [
    {
      id: 'hamstone-signature',
      name: 'Hamstone Signature 1-Bedroom',
      subtitle: 'Flagship Smart Luxury Suite',
      description:
        'Our main one-bedroom apartment with a veined marble living room, dark velvet seating, upholstered king bedroom with bronze drapes, glass walk-in shower, and full kitchen.',
      nightly_rate: 45000,
      caution_fee: 10000,
      max_guests: 2,
      bedrooms: 1,
      bathrooms: 1,
      size_label: '1 Bed, Spacious Lounge',
      image_url: './images/living-room.jpg?v=6',
      is_active: 1,
      sort_order: 1,
    },
    {
      id: 'hamstone-executive',
      name: 'Hamstone Executive 2-Bedroom',
      subtitle: 'Extended Family & Business Residence',
      description:
        'Two air-conditioned bedrooms with en-suite glass showers, a wide marble lounge, fast WiFi, and a full kitchen for families, colleagues, or extended stays in Ede.',
      nightly_rate: 75000,
      caution_fee: 15000,
      max_guests: 4,
      bedrooms: 2,
      bathrooms: 2,
      size_label: '2 Beds, Executive Lounge',
      image_url: './images/bedroom.jpg?v=6',
      is_active: 1,
      sort_order: 2,
    },
    {
      id: 'hamstone-weekend-escape',
      name: 'Hamstone Studio Retreat',
      subtitle: 'Stylish Comfort for Solo & Short Stays',
      description:
        'A quiet private studio for solo visits, weekend trips to Osun State, and short stopovers, with split air conditioning, fast WiFi, and a modern walk-in shower.',
      nightly_rate: 35000,
      caution_fee: 10000,
      max_guests: 2,
      bedrooms: 1,
      bathrooms: 1,
      size_label: 'Studio, Modern Bath',
      image_url: './images/bathroom.jpg?v=6',
      is_active: 1,
      sort_order: 3,
    },
  ];

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.apartments)) return parsed;
      }
    } catch {}
    return {
      settings: { ...DEFAULT_SETTINGS },
      apartments: DEFAULT_APARTMENTS.map((a) => ({ ...a })),
      bookings: [],
      blockedDates: [],
      whatsappLogs: [],
      nextId: 1,
      updated_at: new Date().toISOString(),
    };
  }

  function saveStore(store) {
    store.updated_at = new Date().toISOString();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {}
  }

  function normalizePhoneE164(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '2348060023341';
    if (digits.startsWith('0') && digits.length === 11) return `234${digits.slice(1)}`;
    return digits;
  }

  function formatNaira(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function calcNights(ci, co) {
    const a = new Date(`${ci}T00:00:00Z`);
    const b = new Date(`${co}T00:00:00Z`);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function buildBookingMessage(b) {
    return [
      'NEW HAMSTONE APARTMENT RESERVATION',
      `Reference: ${b.booking_ref}`,
      `Suite: ${b.apartment_name}`,
      `Guest: ${b.guest_name}`,
      `Phone: ${b.guest_phone}`,
      `WhatsApp: ${b.guest_whatsapp}`,
      `Email: ${b.guest_email || 'Not provided'}`,
      `Check-in: ${b.check_in} (${b.arrival_time || '2:00 PM'})`,
      `Check-out: ${b.check_out} (${b.nights} night(s))`,
      `Guests: ${b.guests}`,
      `Total: ${formatNaira(b.total_amount)} (incl. ${formatNaira(b.caution_fee)} refundable caution)`,
      b.special_requests ? `Notes: ${b.special_requests}` : null,
      'Location: Surulere Housing Estate, Zone B, Country Home, Ede, Osun State',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function buildGuestReplyLink(b) {
    const guestE164 = normalizePhoneE164(b.guest_whatsapp || b.guest_phone);
    const text = `Hello ${b.guest_name}, thank you for reserving ${b.apartment_name} at Hamstone Apartment (${b.booking_ref}) from ${b.check_in} to ${b.check_out}.`;
    return `https://wa.me/${guestE164}?text=${encodeURIComponent(text)}`;
  }

  function jsonRes(body, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function isAuthed() {
    try {
      return sessionStorage.getItem(AUTH_KEY) === '1';
    } catch {
      return false;
    }
  }

  // Patch EventSource on static pages so /admin doesn't log SSE 404 errors
  const NativeEventSource = window.EventSource;
  window.EventSource = function PatchedEventSource(url, cfg) {
    if (String(url).startsWith('/api/')) {
      return {
        addEventListener() {},
        removeEventListener() {},
        close() {},
      };
    }
    return new NativeEventSource(url, cfg);
  };

  const nativeFetch = window.fetch.bind(window);
  window.fetch = async function patchedFetch(input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input?.url || '';
    const urlObj = new URL(rawUrl, window.location.origin);
    const pathname = urlObj.pathname;
    if (!pathname.startsWith('/api/')) {
      return nativeFetch(input, init);
    }

    const method = String(init.method || 'GET').toUpperCase();
    let body = {};
    if (init.body && typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {}
    }

    const store = loadStore();

    // Public Property Info
    if (pathname === '/api/property' && method === 'GET') {
      const publicSettings = { ...store.settings };
      delete publicSettings.admin_password;
      delete publicSettings.meta_access_token;
      delete publicSettings.twilio_auth_token;
      delete publicSettings.callmebot_apikey;
      return jsonRes({
        settings: publicSettings,
        apartments: store.apartments.filter((a) => Number(a.is_active) === 1),
        updated_at: store.updated_at,
      });
    }

    // Public Availability
    if (pathname === '/api/availability' && method === 'GET') {
      const aptId = urlObj.searchParams.get('apartmentId') || '';
      const booked = store.bookings
        .filter((b) => b.apartment_id === aptId && b.status !== 'cancelled')
        .map((b) => ({ check_in: b.check_in, check_out: b.check_out }));
      const blocked = store.blockedDates
        .filter((bl) => bl.apartment_id === aptId)
        .map((bl) => ({ start_date: bl.start_date, end_date: bl.end_date, reason: bl.reason }));
      return jsonRes({ booked, blocked });
    }

    // Create Public Booking (or Admin Walk-in Booking)
    if ((pathname === '/api/bookings' || pathname === '/api/admin/bookings') && method === 'POST') {
      if (pathname === '/api/admin/bookings' && !isAuthed()) return jsonRes({ error: 'Unauthorized' }, 401);
      const apt = store.apartments.find((a) => a.id === body.apartment_id);
      if (!apt) return jsonRes({ error: 'Selected apartment was not found.' }, 404);
      const nights = calcNights(body.check_in, body.check_out);
      if (!nights || nights < 1) return jsonRes({ error: 'Check-out date must be after check-in date.' }, 400);

      const conflictBooking = store.bookings.find(
        (b) => b.apartment_id === apt.id && b.status !== 'cancelled' && b.check_in < body.check_out && b.check_out > body.check_in
      );
      if (conflictBooking) return jsonRes({ error: 'Those dates are already reserved for this suite.' }, 409);

      const conflictBlock = store.blockedDates.find(
        (bl) => bl.apartment_id === apt.id && bl.start_date < body.check_out && bl.end_date > body.check_in
      );
      if (conflictBlock) return jsonRes({ error: 'Those dates are currently held offline.' }, 409);

      const ref = `HAM-${String(Math.floor(100000 + Math.random() * 900000))}`;
      const total = Number(apt.nightly_rate) * nights + Number(apt.caution_fee || 0);
      const adminE164 = normalizePhoneE164(store.settings.admin_whatsapp_display || store.settings.admin_whatsapp_e164);

      const booking = {
        id: store.nextId++,
        booking_ref: ref,
        apartment_id: apt.id,
        apartment_name: apt.name,
        guest_name: String(body.guest_name || '').trim(),
        guest_email: String(body.guest_email || '').trim(),
        guest_phone: String(body.guest_phone || '').trim(),
        guest_whatsapp: String(body.guest_whatsapp || body.guest_phone || '').trim(),
        check_in: body.check_in,
        check_out: body.check_out,
        nights,
        guests: Number(body.guests || 1),
        nightly_rate: Number(apt.nightly_rate),
        caution_fee: Number(apt.caution_fee || 0),
        total_amount: total,
        arrival_time: String(body.arrival_time || '2:00 PM'),
        special_requests: String(body.special_requests || '').trim(),
        status: pathname === '/api/admin/bookings' ? body.status || 'confirmed' : 'pending',
        payment_status: pathname === '/api/admin/bookings' ? body.payment_status || 'paid' : 'unpaid',
        admin_notes: String(body.admin_notes || ''),
        utm: body.utm || {},
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };

      const msgBody = buildBookingMessage(booking);
      const waLink = `https://wa.me/${adminE164}?text=${encodeURIComponent(msgBody)}`;
      booking.whatsapp_link = waLink;
      booking.guest_whatsapp_reply_link = buildGuestReplyLink(booking);

      store.bookings.unshift(booking);
      const waLog = {
        id: store.nextId++,
        booking_id: booking.id,
        booking_ref: booking.booking_ref,
        recipient: `+${adminE164}`,
        provider: store.settings.whatsapp_provider || 'wa_link',
        status: 'ready_for_whatsapp',
        message_body: msgBody,
        wa_link: waLink,
        provider_response: 'Formatted WhatsApp link ready',
        created_at: booking.created_at,
      };
      store.whatsappLogs.unshift(waLog);
      saveStore(store);

      return jsonRes({ booking, whatsapp: waLog }, 201);
    }

    // Lookup Booking
    if (pathname === '/api/bookings/lookup' && method === 'GET') {
      const ref = String(urlObj.searchParams.get('ref') || '').trim().toUpperCase();
      const b = store.bookings.find((x) => x.booking_ref.toUpperCase() === ref);
      if (!b) return jsonRes({ error: `No reservation found with reference "${ref}".` }, 404);
      return jsonRes({ booking: b });
    }

    // Admin Auth
    if (pathname === '/api/admin/session' && method === 'GET') {
      return jsonRes({ authenticated: isAuthed() });
    }
    if (pathname === '/api/admin/login' && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      const pw = String(body.password || '');
      if (email === store.settings.admin_email.toLowerCase() && pw === store.settings.admin_password) {
        try {
          sessionStorage.setItem(AUTH_KEY, '1');
        } catch {}
        return jsonRes({ ok: true });
      }
      return jsonRes({ error: 'Invalid desk email or password.' }, 401);
    }
    if (pathname === '/api/admin/logout' && method === 'POST') {
      try {
        sessionStorage.removeItem(AUTH_KEY);
      } catch {}
      return jsonRes({ ok: true });
    }

    if (pathname.startsWith('/api/admin/') && !isAuthed()) {
      return jsonRes({ error: 'Unauthorized' }, 401);
    }

    // Admin Overview
    if (pathname === '/api/admin/overview' && method === 'GET') {
      const stats = {
        total_bookings: store.bookings.length,
        pending: store.bookings.filter((b) => b.status === 'pending').length,
        confirmed: store.bookings.filter((b) => b.status === 'confirmed').length,
        checked_in: store.bookings.filter((b) => b.status === 'checked_in').length,
        completed: store.bookings.filter((b) => b.status === 'completed').length,
        cancelled: store.bookings.filter((b) => b.status === 'cancelled').length,
        total_revenue: store.bookings
          .filter((b) => b.status !== 'cancelled')
          .reduce((sum, b) => sum + Number(b.total_amount || 0), 0),
      };
      const safeSettings = { ...store.settings };
      delete safeSettings.admin_password;
      return jsonRes({
        stats,
        bookings: store.bookings,
        apartments: store.apartments,
        blockedDates: store.blockedDates.map((bl) => ({
          ...bl,
          apartment_name: store.apartments.find((a) => a.id === bl.apartment_id)?.name || bl.apartment_id,
        })),
        whatsappLogs: store.whatsappLogs,
        settings: safeSettings,
        updated_at: store.updated_at,
      });
    }

    // Update / Delete Booking
    const bookingMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)$/);
    if (bookingMatch) {
      const id = Number(bookingMatch[1]);
      const idx = store.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return jsonRes({ error: 'Booking not found' }, 404);
      if (method === 'PATCH') {
        Object.assign(store.bookings[idx], {
          status: body.status ?? store.bookings[idx].status,
          payment_status: body.payment_status ?? store.bookings[idx].payment_status,
          admin_notes: body.admin_notes ?? store.bookings[idx].admin_notes,
        });
        saveStore(store);
        return jsonRes({ booking: store.bookings[idx] });
      }
      if (method === 'DELETE') {
        store.bookings.splice(idx, 1);
        saveStore(store);
        return jsonRes({ ok: true });
      }
    }

    // Resend Booking WhatsApp Alert
    const resendMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)\/resend-whatsapp$/);
    if (resendMatch && method === 'POST') {
      const id = Number(resendMatch[1]);
      const b = store.bookings.find((x) => x.id === id);
      if (!b) return jsonRes({ error: 'Booking not found' }, 404);
      const adminE164 = normalizePhoneE164(store.settings.admin_whatsapp_display || store.settings.admin_whatsapp_e164);
      const msg = buildBookingMessage(b);
      const waLog = {
        id: store.nextId++,
        booking_id: b.id,
        booking_ref: b.booking_ref,
        recipient: `+${adminE164}`,
        provider: store.settings.whatsapp_provider || 'wa_link',
        status: 'ready_for_whatsapp',
        message_body: msg,
        wa_link: `https://wa.me/${adminE164}?text=${encodeURIComponent(msg)}`,
        provider_response: 'Re-dispatched WhatsApp link',
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };
      store.whatsappLogs.unshift(waLog);
      saveStore(store);
      return jsonRes({ whatsapp: waLog });
    }

    // Test WhatsApp Alert
    if (pathname === '/api/admin/whatsapp/test' && method === 'POST') {
      const adminE164 = normalizePhoneE164(store.settings.admin_whatsapp_display || store.settings.admin_whatsapp_e164);
      const msg = 'HAMSTONE APARTMENT TEST ALERT\nReception WhatsApp dispatch is active for Surulere Housing Estate, Zone B, Ede.';
      const waLog = {
        id: store.nextId++,
        booking_id: null,
        booking_ref: 'TEST',
        recipient: `+${adminE164}`,
        provider: store.settings.whatsapp_provider || 'wa_link',
        status: 'ready_for_whatsapp',
        message_body: msg,
        wa_link: `https://wa.me/${adminE164}?text=${encodeURIComponent(msg)}`,
        provider_response: 'Test WhatsApp link ready',
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };
      store.whatsappLogs.unshift(waLog);
      saveStore(store);
      return jsonRes({ whatsapp: waLog });
    }

    // Image Upload (stores data URL locally for preview)
    if (pathname === '/api/admin/upload-image' && method === 'POST') {
      return jsonRes({ url: body.data_url || './images/living-room.jpg?v=6' });
    }

    // Apartments CRUD
    if (pathname === '/api/admin/apartments' && method === 'POST') {
      const apt = {
        id: `suite-${Date.now()}`,
        name: String(body.name || 'New Suite').trim(),
        subtitle: String(body.subtitle || 'Furnished Suite').trim(),
        description: String(body.description || '').trim(),
        nightly_rate: Number(body.nightly_rate || 45000),
        caution_fee: Number(body.caution_fee || 10000),
        max_guests: Number(body.max_guests || 2),
        size_label: String(body.size_label || '1 Bed, Spacious Lounge'),
        image_url: body.image_url || './images/living-room.jpg?v=6',
        is_active: 1,
        sort_order: store.apartments.length + 1,
      };
      store.apartments.push(apt);
      saveStore(store);
      return jsonRes({ apartment: apt }, 201);
    }

    const aptMatch = pathname.match(/^\/api\/admin\/apartments\/([^/]+)$/);
    if (aptMatch) {
      const id = decodeURIComponent(aptMatch[1]);
      const idx = store.apartments.findIndex((a) => a.id === id);
      if (idx === -1) return jsonRes({ error: 'Suite not found' }, 404);
      if (method === 'PATCH') {
        Object.assign(store.apartments[idx], {
          name: body.name ?? store.apartments[idx].name,
          nightly_rate: body.nightly_rate ?? store.apartments[idx].nightly_rate,
          caution_fee: body.caution_fee ?? store.apartments[idx].caution_fee,
          max_guests: body.max_guests ?? store.apartments[idx].max_guests,
          is_active: body.is_active === undefined ? store.apartments[idx].is_active : body.is_active ? 1 : 0,
          image_url: body.image_url ?? store.apartments[idx].image_url,
        });
        saveStore(store);
        return jsonRes({ apartment: store.apartments[idx] });
      }
      if (method === 'DELETE') {
        store.apartments.splice(idx, 1);
        saveStore(store);
        return jsonRes({ ok: true });
      }
    }

    // Blocked Dates
    if (pathname === '/api/admin/blocked-dates' && method === 'POST') {
      const item = {
        id: store.nextId++,
        apartment_id: body.apartment_id,
        start_date: body.start_date,
        end_date: body.end_date,
        reason: body.reason || 'Offline hold',
      };
      store.blockedDates.unshift(item);
      saveStore(store);
      return jsonRes({ blocked: item }, 201);
    }

    const blockMatch = pathname.match(/^\/api\/admin\/blocked-dates\/(\d+)$/);
    if (blockMatch && method === 'DELETE') {
      const id = Number(blockMatch[1]);
      store.blockedDates = store.blockedDates.filter((x) => x.id !== id);
      saveStore(store);
      return jsonRes({ ok: true });
    }

    // Settings Update
    if (pathname === '/api/admin/settings' && method === 'PATCH') {
      if (body.new_password) {
        if (body.current_password !== store.settings.admin_password) {
          return jsonRes({ error: 'Current password is incorrect.' }, 400);
        }
        if (String(body.new_password).length < 8) {
          return jsonRes({ error: 'New password must be at least 8 characters.' }, 400);
        }
        store.settings.admin_password = String(body.new_password);
      }
      const allowed = [
        'admin_email',
        'admin_whatsapp_display',
        'call_phone',
        'check_in_time',
        'check_out_time',
        'whatsapp_provider',
        'callmebot_apikey',
        'meta_phone_number_id',
        'meta_access_token',
        'twilio_account_sid',
        'twilio_auth_token',
        'twilio_from_number',
      ];
      for (const k of allowed) {
        if (body[k] !== undefined) store.settings[k] = String(body[k]);
      }
      store.settings.admin_whatsapp_e164 = normalizePhoneE164(store.settings.admin_whatsapp_display);
      saveStore(store);
      return jsonRes({ ok: true });
    }

    return jsonRes({ error: 'Endpoint not found' }, 404);
  };
})();
