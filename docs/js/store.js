/* ==========================================================================
   HAMSTONE APARTMENT — STATIC HOSTING BRIDGE (GitHub Pages Ready)
   Provides full real-time local persistence, WhatsApp dispatch, CSV export,
   and cross-tab Admin Desk live updates when hosted on static GitHub Pages.
   ========================================================================== */
(() => {
  const DB_KEY = 'hamstone_gh_store_v1';
  const AUTH_KEY = 'hamstone_gh_admin_session_v1';

  const DEFAULT_DATA = () => ({
    nextBookingId: 1,
    nextBlockId: 1,
    nextLogId: 1,
    settings: {
      property_name: 'HAMSTONE APARTMENT',
      tagline: 'Smart spaces, stylish living',
      sub_tagline: 'Comfort. Style. You.',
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
      auto_open_whatsapp_on_book: 'true',
    },
    apartments: [
      {
        id: 'hamstone-signature',
        name: 'Hamstone Signature 1-Bedroom',
        subtitle: 'Flagship Smart Luxury Suite',
        description:
          'Our flagship apartment as featured — boasting a spacious marble-tiled living room with recessed LED POP ceiling, plush dark velvet seating, a serene upholstered king bedroom with bronze drapes, a modern walk-in glass shower bathroom, and a fully equipped kitchen.',
        nightly_rate: 45000,
        caution_fee: 10000,
        max_guests: 2,
        bedrooms: 1,
        bathrooms: 1,
        size_label: '1 Bed · Spacious Lounge',
        image_url: 'images/living-room.jpg',
        gallery: ['images/living-room.jpg', 'images/bedroom.jpg', 'images/bathroom.jpg'],
        amenities: [
          'Comfy Bedroom',
          'Spacious Living Room',
          'Modern Bathroom',
          'Fully Equipped Kitchen',
          'Fast WiFi',
          'Air Conditioned',
        ],
        is_active: true,
        sort_order: 1,
      },
      {
        id: 'hamstone-executive',
        name: 'Hamstone Executive 2-Bedroom',
        subtitle: 'Extended Family & Business Residence',
        description:
          'Designed for business delegations, couples traveling together, or longer retreats in Ede. Enjoy expansive tiled living spaces, two cozy air-conditioned bedrooms, en-suite modern glass-enclosed bathrooms, high-speed WiFi, and complete kitchen independence.',
        nightly_rate: 75000,
        caution_fee: 15000,
        max_guests: 4,
        bedrooms: 2,
        bathrooms: 2,
        size_label: '2 Beds · Executive Lounge',
        image_url: 'images/bedroom.jpg',
        gallery: ['images/bedroom.jpg', 'images/living-room.jpg', 'images/bathroom.jpg'],
        amenities: [
          'Comfy Bedroom',
          'Spacious Living Room',
          'Modern Bathroom',
          'Fully Equipped Kitchen',
          'Fast WiFi',
          'Air Conditioned',
        ],
        is_active: true,
        sort_order: 2,
      },
      {
        id: 'hamstone-weekend-escape',
        name: 'Hamstone Studio Retreat',
        subtitle: 'Stylish Comfort for Solo & Short Stays',
        description:
          'A sleek, private sanctuary combining boutique hotel polish with home-like warmth. Perfect for weekend visits to Osun State, executive stopovers, and restful getaways with uninterrupted comfort and modern finishes.',
        nightly_rate: 35000,
        caution_fee: 10000,
        max_guests: 2,
        bedrooms: 1,
        bathrooms: 1,
        size_label: 'Studio · Modern Bath',
        image_url: 'images/bathroom.jpg',
        gallery: ['images/bathroom.jpg', 'images/bedroom.jpg', 'images/living-room.jpg'],
        amenities: [
          'Comfy Bedroom',
          'Spacious Living Room',
          'Modern Bathroom',
          'Fully Equipped Kitchen',
          'Fast WiFi',
          'Air Conditioned',
        ],
        is_active: true,
        sort_order: 3,
      },
    ],
    bookings: [],
    blockedDates: [],
    whatsappLogs: [],
  });

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) {
        const fresh = DEFAULT_DATA();
        saveDb(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_DATA(), ...parsed };
    } catch {
      return DEFAULT_DATA();
    }
  }

  function saveDb(data) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch {}
  }

  function normalizePhoneToE164(phone) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    if (digits.startsWith('234')) return digits;
    if (digits.startsWith('0') && digits.length === 11) return '234' + digits.slice(1);
    return digits;
  }

  function formatNaira(n) {
    return `₦${Number(n || 0).toLocaleString('en-NG')}`;
  }

  function calcNights(ci, co) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ci || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(co || ''))) return 0;
    const a = new Date(`${ci}T00:00:00Z`);
    const b = new Date(`${co}T00:00:00Z`);
    return Math.round((b.getTime() - a.getTime()) / 86400_000);
  }

  function formatWhatsAppMsg(booking, s) {
    const utm = booking.utm || {};
    const utmStr = [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ');
    return [
      `*NEW RESERVATION — ${s.property_name || 'HAMSTONE APARTMENT'}*`,
      `--------------------------------`,
      `*Booking Ref:* ${booking.booking_ref}`,
      `*Suite:* ${booking.apartment_name}`,
      `*Guest:* ${booking.guest_name}`,
      `*Phone:* ${booking.guest_phone}`,
      `*WhatsApp:* ${booking.guest_whatsapp}`,
      `*Email:* ${booking.guest_email}`,
      `--------------------------------`,
      `*Check-in:* ${booking.check_in}${booking.arrival_time ? ` (${booking.arrival_time})` : ''}`,
      `*Check-out:* ${booking.check_out}`,
      `*Duration:* ${booking.nights} night${booking.nights > 1 ? 's' : ''}`,
      `*Guests:* ${booking.guests}`,
      `*Rate:* ${formatNaira(booking.nightly_rate)}/night`,
      booking.caution_fee ? `*Refundable Caution:* ${formatNaira(booking.caution_fee)}` : null,
      `*Total Due:* ${formatNaira(booking.total_amount)}`,
      booking.special_requests ? `*Notes:* ${booking.special_requests}` : null,
      utmStr ? `*Campaign Source:* ${utmStr}` : null,
      `--------------------------------`,
      `Location: ${s.location_line1}, ${s.location_line2} ${s.location_line3}`,
      `Status: *${String(booking.status || 'pending').toUpperCase()}*`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  function buildGuestWaLink(booking, s) {
    const e164 = normalizePhoneToE164(booking.guest_whatsapp || booking.guest_phone);
    const msg = [
      `Hello *${booking.guest_name}*,`,
      ``,
      `Thank you for reserving *${booking.apartment_name}* at *${s.property_name || 'HAMSTONE APARTMENT'}*.`,
      ``,
      `*Booking Ref:* ${booking.booking_ref}`,
      `*Check-in:* ${booking.check_in} (from ${s.check_in_time || '2:00 PM'})`,
      `*Check-out:* ${booking.check_out} (by ${s.check_out_time || '12:00 PM'})`,
      `*Total:* ${formatNaira(booking.total_amount)}`,
      `*Address:* ${s.location_line1}, ${s.location_line2} ${s.location_line3}`,
      ``,
      `Status: *${String(booking.status).toUpperCase()}*. We look forward to hosting you — Comfort. Style. You.`,
    ].join('\n');
    return `https://wa.me/${e164}?text=${encodeURIComponent(msg)}`;
  }

  function logWhatsApp(db, booking, customMsg = null) {
    const s = db.settings;
    const recipient = normalizePhoneToE164(s.admin_whatsapp_e164 || s.admin_whatsapp_display || '08060023341');
    const message = customMsg || formatWhatsAppMsg(booking, s);
    const waLink = `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
    const status = 'ready_for_whatsapp';
    const providerResponse = `WhatsApp link ready for +${recipient} (${s.admin_whatsapp_display || '08060023341'})`;

    const logEntry = {
      id: db.nextLogId++,
      booking_id: booking?.id || null,
      booking_ref: booking?.booking_ref || 'TEST-ALERT',
      recipient: `+${recipient}`,
      provider: s.whatsapp_provider || 'wa_link',
      status,
      message_body: message,
      wa_link: waLink,
      provider_response: providerResponse,
      created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    db.whatsappLogs.unshift(logEntry);
    if (booking) {
      booking.whatsapp_status = status;
      booking.whatsapp_link = waLink;
    }
    return {
      status,
      provider: logEntry.provider,
      recipient: logEntry.recipient,
      wa_link: waLink,
      message_body: message,
      provider_response: providerResponse,
    };
  }

  function hasConflict(db, apartmentId, ci, co) {
    const b = db.bookings.find(
      (x) => x.apartment_id === apartmentId && x.status !== 'cancelled' && x.check_in < co && x.check_out > ci
    );
    if (b) return { type: 'booking', ...b };
    const bl = db.blockedDates.find((x) => x.apartment_id === apartmentId && x.start_date < co && x.end_date > ci);
    if (bl) return { type: 'blocked', ...bl };
    return null;
  }

  function genRef(db) {
    const yy = String(new Date().getFullYear()).slice(-2);
    let ref;
    do {
      ref = `HAM-${yy}${Math.floor(1000 + Math.random() * 9000)}`;
    } while (db.bookings.some((b) => b.booking_ref === ref));
    return ref;
  }

  function isAuthenticated() {
    try {
      const s = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      return Boolean(s && s.exp > Date.now());
    } catch {
      return false;
    }
  }

  function jsonResponse(status, obj) {
    return Promise.resolve(
      new Response(JSON.stringify(obj), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      })
    );
  }

  function csvCell(val) {
    const s = String(val ?? '').replace(/\r?\n/g, ' ');
    return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportBookingsCsv() {
    const db = loadDb();
    const headers = [
      'Booking Ref', 'Status', 'Payment Status', 'Suite', 'Guest Name', 'Email', 'Phone', 'WhatsApp',
      'Check-in', 'Check-out', 'Nights', 'Guests', 'Nightly Rate (NGN)', 'Caution Fee (NGN)', 'Total Amount (NGN)',
      'Arrival Time', 'Special Requests', 'Admin Notes', 'Created At',
    ];
    const lines = [headers.map(csvCell).join(',')];
    for (const b of db.bookings) {
      lines.push(
        [
          b.booking_ref, b.status, b.payment_status, b.apartment_name, b.guest_name, b.guest_email,
          b.guest_phone, b.guest_whatsapp, b.check_in, b.check_out, b.nights, b.guests,
          b.nightly_rate, b.caution_fee, b.total_amount, b.arrival_time, b.special_requests,
          b.admin_notes, b.created_at,
        ]
          .map(csvCell)
          .join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hamstone-reservations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Wire client-side Export CSV button cleanly on static hosts
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#exportCsvBtn');
    if (btn) {
      e.preventDefault();
      exportBookingsCsv();
    }
  });

  // Intercept EventSource for /api/admin/events so cross-tab storage events power live updates cleanly with zero 404s
  const NativeEventSource = window.EventSource;
  window.EventSource = function (url, opts) {
    if (String(url).includes('/api/admin/events')) {
      const listeners = {};
      const onStorage = (ev) => {
        if (ev.key === DB_KEY && listeners.new_booking) {
          const db = loadDb();
          const latest = db.bookings[0];
          if (latest) {
            listeners.new_booking.forEach((fn) => fn({ data: JSON.stringify({ booking: latest }) }));
          }
        }
      };
      window.addEventListener('storage', onStorage);
      return {
        addEventListener(type, fn) {
          listeners[type] = listeners[type] || [];
          listeners[type].push(fn);
        },
        close() {
          window.removeEventListener('storage', onStorage);
        },
      };
    }
    return new NativeEventSource(url, opts);
  };

  // Intercept /api/* fetch calls seamlessly
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input?.url || '';
    if (!rawUrl.startsWith('/api/')) {
      return nativeFetch(input, init);
    }

    const url = new URL(rawUrl, window.location.origin);
    const { pathname, searchParams } = url;
    const method = String(init.method || 'GET').toUpperCase();
    let body = {};
    if (init.body && typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {}
    }

    const db = loadDb();

    // PUBLIC
    if (method === 'GET' && pathname === '/api/property') {
      const { admin_password, ...safeSettings } = db.settings;
      return jsonResponse(200, {
        settings: safeSettings,
        apartments: db.apartments.filter((a) => a.is_active).sort((a, b) => a.sort_order - b.sort_order),
        updated_at: new Date().toISOString(),
      });
    }

    if (method === 'GET' && pathname === '/api/availability') {
      const aptId = searchParams.get('apartmentId');
      const booked = db.bookings
        .filter((b) => b.status !== 'cancelled' && (!aptId || b.apartment_id === aptId))
        .map(({ apartment_id, check_in, check_out, status }) => ({ apartment_id, check_in, check_out, status }));
      const blocked = db.blockedDates.filter((bl) => !aptId || bl.apartment_id === aptId);
      return jsonResponse(200, { booked, blocked });
    }

    if (method === 'GET' && pathname === '/api/bookings/lookup') {
      const ref = String(searchParams.get('ref') || '').trim().toUpperCase();
      const b = db.bookings.find((x) => x.booking_ref.toUpperCase() === ref);
      if (!b) return jsonResponse(404, { error: 'Reservation not found. Please verify your booking reference.' });
      return jsonResponse(200, { booking: b });
    }

    if (method === 'POST' && pathname === '/api/bookings') {
      const apt = db.apartments.find((a) => a.id === body.apartment_id && a.is_active);
      if (!apt) return jsonResponse(404, { error: 'Selected apartment is currently unavailable.' });
      const nights = calcNights(body.check_in, body.check_out);
      if (nights < 1 || nights > 90) return jsonResponse(400, { error: 'Check-out must be at least 1 night after check-in.' });
      const conflict = hasConflict(db, apt.id, body.check_in, body.check_out);
      if (conflict) {
        return jsonResponse(409, {
          error:
            conflict.type === 'blocked'
              ? `Sorry, those dates are unavailable (${conflict.start_date} to ${conflict.end_date}).`
              : `Sorry, this apartment is already reserved from ${conflict.check_in} to ${conflict.check_out}.`,
        });
      }
      const booking = {
        id: db.nextBookingId++,
        booking_ref: genRef(db),
        apartment_id: apt.id,
        apartment_name: apt.name,
        guest_name: String(body.guest_name || '').trim(),
        guest_email: String(body.guest_email || '').trim(),
        guest_phone: String(body.guest_phone || '').trim(),
        guest_whatsapp: String(body.guest_whatsapp || body.guest_phone || '').trim(),
        check_in: body.check_in,
        check_out: body.check_out,
        nights,
        guests: Math.max(1, Number(body.guests || 1)),
        nightly_rate: Number(apt.nightly_rate),
        caution_fee: Number(apt.caution_fee || 0),
        total_amount: Number(apt.nightly_rate) * nights + Number(apt.caution_fee || 0),
        arrival_time: String(body.arrival_time || '2:00 PM'),
        special_requests: String(body.special_requests || ''),
        status: 'pending',
        payment_status: 'unpaid',
        admin_notes: '',
        utm: body.utm || {},
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };
      const wa = logWhatsApp(db, booking);
      db.bookings.unshift(booking);
      saveDb(db);
      const { admin_password, ...safeSettings } = db.settings;
      return jsonResponse(201, { booking, whatsapp: wa, settings: safeSettings });
    }

    // ADMIN AUTH
    if (method === 'POST' && pathname === '/api/admin/login') {
      const email = String(body.email || '').trim().toLowerCase();
      const pw = String(body.password || '');
      if (email !== String(db.settings.admin_email).toLowerCase() || pw !== String(db.settings.admin_password)) {
        return jsonResponse(401, { error: 'Invalid desk email or password.' });
      }
      localStorage.setItem(AUTH_KEY, JSON.stringify({ email, exp: Date.now() + 7 * 86400_000 }));
      return jsonResponse(200, { ok: true, email });
    }

    if (method === 'POST' && pathname === '/api/admin/logout') {
      localStorage.removeItem(AUTH_KEY);
      return jsonResponse(200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/admin/session') {
      const authed = isAuthenticated();
      return jsonResponse(200, { authenticated: authed, email: authed ? db.settings.admin_email : null });
    }

    // PROTECTED ADMIN ROUTES
    if (pathname.startsWith('/api/admin/')) {
      if (!isAuthenticated()) return jsonResponse(401, { error: 'Admin authentication required' });

      if (method === 'GET' && pathname === '/api/admin/overview') {
        const { admin_password, ...safeSettings } = db.settings;
        const stats = {
          total_bookings: db.bookings.length,
          pending: db.bookings.filter((b) => b.status === 'pending').length,
          confirmed: db.bookings.filter((b) => b.status === 'confirmed').length,
          checked_in: db.bookings.filter((b) => b.status === 'checked_in').length,
          completed: db.bookings.filter((b) => b.status === 'completed').length,
          cancelled: db.bookings.filter((b) => b.status === 'cancelled').length,
          total_revenue: db.bookings.filter((b) => b.status !== 'cancelled').reduce((a, b) => a + Number(b.total_amount || 0), 0),
        };
        const enriched = db.bookings.map((b) => ({ ...b, guest_whatsapp_reply_link: buildGuestWaLink(b, safeSettings) }));
        const blocked = db.blockedDates.map((bl) => ({
          ...bl,
          apartment_name: db.apartments.find((a) => a.id === bl.apartment_id)?.name || bl.apartment_id,
        }));
        return jsonResponse(200, {
          stats,
          bookings: enriched,
          apartments: db.apartments,
          blockedDates: blocked,
          whatsappLogs: db.whatsappLogs,
          settings: safeSettings,
          updated_at: new Date().toISOString(),
        });
      }

      if (method === 'POST' && pathname === '/api/admin/bookings') {
        const apt = db.apartments.find((a) => a.id === body.apartment_id);
        if (!apt) return jsonResponse(404, { error: 'Selected suite not found.' });
        const nights = calcNights(body.check_in, body.check_out);
        if (nights < 1) return jsonResponse(400, { error: 'Check-out must be at least 1 night after check-in.' });
        const conflict = hasConflict(db, apt.id, body.check_in, body.check_out);
        if (conflict) return jsonResponse(409, { error: 'Selected dates conflict with an existing reservation or hold.' });

        const booking = {
          id: db.nextBookingId++,
          booking_ref: genRef(db),
          apartment_id: apt.id,
          apartment_name: apt.name,
          guest_name: String(body.guest_name || '').trim(),
          guest_email: String(body.guest_email || 'walkin@hamstoneapartment.com').trim(),
          guest_phone: String(body.guest_phone || '').trim(),
          guest_whatsapp: String(body.guest_whatsapp || body.guest_phone || '').trim(),
          check_in: body.check_in,
          check_out: body.check_out,
          nights,
          guests: Math.max(1, Number(body.guests || 1)),
          nightly_rate: Number(apt.nightly_rate),
          caution_fee: Number(apt.caution_fee || 0),
          total_amount: Number(apt.nightly_rate) * nights + Number(apt.caution_fee || 0),
          arrival_time: String(body.arrival_time || '2:00 PM'),
          special_requests: '',
          status: body.status || 'confirmed',
          payment_status: body.payment_status || 'paid',
          admin_notes: String(body.admin_notes || 'Recorded at Reception Desk'),
          utm: { utm_source: 'reception_desk', utm_medium: 'direct' },
          created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
        };
        const wa = logWhatsApp(db, booking);
        db.bookings.unshift(booking);
        saveDb(db);
        return jsonResponse(201, { booking, whatsapp: wa });
      }

      const bMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)$/);
      if (bMatch && method === 'PATCH') {
        const b = db.bookings.find((x) => x.id === Number(bMatch[1]));
        if (!b) return jsonResponse(404, { error: 'Booking not found' });
        if (body.status) b.status = body.status;
        if (body.payment_status) b.payment_status = body.payment_status;
        if (body.admin_notes !== undefined) b.admin_notes = String(body.admin_notes);
        saveDb(db);
        return jsonResponse(200, { booking: b });
      }
      if (bMatch && method === 'DELETE') {
        db.bookings = db.bookings.filter((x) => x.id !== Number(bMatch[1]));
        saveDb(db);
        return jsonResponse(200, { ok: true });
      }

      const resendMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)\/resend-whatsapp$/);
      if (resendMatch && method === 'POST') {
        const b = db.bookings.find((x) => x.id === Number(resendMatch[1]));
        if (!b) return jsonResponse(404, { error: 'Booking not found' });
        const wa = logWhatsApp(db, b);
        saveDb(db);
        return jsonResponse(200, { whatsapp: wa });
      }

      if (method === 'POST' && pathname === '/api/admin/upload-image') {
        return jsonResponse(201, { url: body.data_url });
      }

      if (method === 'POST' && pathname === '/api/admin/apartments') {
        const slug = String(body.name || 'suite').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28);
        const apt = {
          id: `hamstone-${slug}-${Math.floor(10 + Math.random() * 89)}`,
          name: String(body.name || '').trim(),
          subtitle: String(body.subtitle || 'Luxury Residence').trim(),
          description: String(body.description || '').trim(),
          nightly_rate: Math.max(1000, Number(body.nightly_rate || 45000)),
          caution_fee: Math.max(0, Number(body.caution_fee || 10000)),
          max_guests: Math.max(1, Number(body.max_guests || 2)),
          size_label: String(body.size_label || '1 Bed · Lounge'),
          image_url: body.image_url || 'images/living-room.jpg',
          is_active: true,
          sort_order: db.apartments.length + 1,
        };
        db.apartments.push(apt);
        saveDb(db);
        return jsonResponse(201, { apartment: apt });
      }

      const aptMatch = pathname.match(/^\/api\/admin\/apartments\/([a-z0-9-]+)$/i);
      if (aptMatch && method === 'PATCH') {
        const apt = db.apartments.find((a) => a.id === aptMatch[1]);
        if (!apt) return jsonResponse(404, { error: 'Suite not found' });
        if (body.name !== undefined) apt.name = String(body.name).trim();
        if (body.nightly_rate !== undefined) apt.nightly_rate = Number(body.nightly_rate);
        if (body.caution_fee !== undefined) apt.caution_fee = Number(body.caution_fee);
        if (body.max_guests !== undefined) apt.max_guests = Number(body.max_guests);
        if (body.image_url) apt.image_url = body.image_url;
        if (body.is_active !== undefined) apt.is_active = Boolean(body.is_active);
        saveDb(db);
        return jsonResponse(200, { apartment: apt });
      }
      if (aptMatch && method === 'DELETE') {
        if (db.bookings.some((b) => b.apartment_id === aptMatch[1])) {
          return jsonResponse(409, { error: 'This suite has existing reservations. Set Visibility to Hidden instead.' });
        }
        db.apartments = db.apartments.filter((a) => a.id !== aptMatch[1]);
        saveDb(db);
        return jsonResponse(200, { ok: true });
      }

      if (method === 'POST' && pathname === '/api/admin/blocked-dates') {
        const bl = {
          id: db.nextBlockId++,
          apartment_id: body.apartment_id,
          start_date: body.start_date,
          end_date: body.end_date,
          reason: body.reason || 'Offline Hold',
        };
        db.blockedDates.push(bl);
        saveDb(db);
        return jsonResponse(201, { blockedDate: bl });
      }

      const blMatch = pathname.match(/^\/api\/admin\/blocked-dates\/(\d+)$/);
      if (blMatch && method === 'DELETE') {
        db.blockedDates = db.blockedDates.filter((x) => x.id !== Number(blMatch[1]));
        saveDb(db);
        return jsonResponse(200, { ok: true });
      }

      if (method === 'PATCH' && pathname === '/api/admin/settings') {
        if (body.new_password && String(body.new_password).trim()) {
          if (String(body.new_password).length < 8) {
            return jsonResponse(400, { error: 'New password must be at least 8 characters long.' });
          }
          if (String(body.current_password || '') !== String(db.settings.admin_password)) {
            return jsonResponse(400, { error: 'Please enter your current password to set a new password.' });
          }
          db.settings.admin_password = String(body.new_password);
        }
        for (const k of ['admin_email', 'call_phone', 'admin_whatsapp_display', 'check_in_time', 'check_out_time', 'whatsapp_provider', 'callmebot_apikey', 'meta_phone_number_id', 'meta_access_token', 'twilio_account_sid', 'twilio_auth_token', 'twilio_from_number']) {
          if (body[k] !== undefined && String(body[k]).trim() !== '') db.settings[k] = String(body[k]).trim();
        }
        if (body.admin_whatsapp_display) {
          db.settings.admin_whatsapp_e164 = normalizePhoneToE164(body.admin_whatsapp_display);
        }
        saveDb(db);
        const { admin_password, ...safeSettings } = db.settings;
        return jsonResponse(200, { settings: safeSettings });
      }

      if (method === 'POST' && pathname === '/api/admin/whatsapp/test') {
        const s = db.settings;
        const msg = [
          `*HAMSTONE APARTMENT — WHATSAPP ALERT TEST*`,
          `Your Desk is ready to send booking alerts to *${s.admin_whatsapp_display || '08060023341'}*.`,
          `Location: ${s.location_line1}, ${s.location_line3}`,
        ].join('\n');
        const wa = logWhatsApp(db, null, msg);
        saveDb(db);
        return jsonResponse(200, { whatsapp: wa });
      }
    }

    return jsonResponse(404, { error: 'Route not found' });
  };
})();
