const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const {
  db,
  hashPassword,
  verifyPassword,
  getAllSettings,
  setSetting,
  getPublicSettings,
  getAdminSafeSettings,
  normalizePhoneToE164,
} = require('./lib/db');

const {
  dispatchWhatsAppAlert,
  buildGuestConfirmationWhatsAppLink,
} = require('./lib/whatsapp');

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'images', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
const SESSION_SECRET = process.env.HAMSTONE_SESSION_SECRET || crypto.createHash('sha256').update(__dirname + ':hamstone-secret-v1').digest('hex');

const sseClients = new Set();
const loginAttempts = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(body);
}

function readBody(req, maxBytes = 1_000_000) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function getRequestOrigin(req) {
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `${HOST}:${PORT}`).split(',')[0].trim();
  return `${proto}://${host}`;
}

function isSecureRequest(req) {
  return String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https';
}

function csvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return map;
}

function createSessionToken(email) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 7 * 86400_000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function getAdminSession(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies.hamstone_admin);
}

function requireAdmin(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Admin authentication required' });
    return null;
  }
  return session;
}

function broadcastAdminEvent(eventName, payload) {
  const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(chunk);
    } catch {
      sseClients.delete(client);
    }
  }
}

function parseIsoDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(str || ''))) return null;
  const d = new Date(`${str}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function calcNights(checkIn, checkOut) {
  const a = parseIsoDate(checkIn);
  const b = parseIsoDate(checkOut);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400_000);
}

function hasDateConflict(apartmentId, checkIn, checkOut, ignoreBookingId = null) {
  const bookingQuery = ignoreBookingId
    ? `SELECT booking_ref, check_in, check_out FROM bookings
       WHERE apartment_id = ? AND id != ? AND status NOT IN ('cancelled')
       AND check_in < ? AND check_out > ? LIMIT 1`
    : `SELECT booking_ref, check_in, check_out FROM bookings
       WHERE apartment_id = ? AND status NOT IN ('cancelled')
       AND check_in < ? AND check_out > ? LIMIT 1`;

  const conflictBooking = ignoreBookingId
    ? db.prepare(bookingQuery).get(apartmentId, ignoreBookingId, checkOut, checkIn)
    : db.prepare(bookingQuery).get(apartmentId, checkOut, checkIn);

  if (conflictBooking) {
    return { type: 'booking', ...conflictBooking };
  }

  const conflictBlock = db.prepare(`
    SELECT id, start_date, end_date, reason FROM blocked_dates
    WHERE apartment_id = ? AND start_date < ? AND end_date > ? LIMIT 1
  `).get(apartmentId, checkOut, checkIn);

  if (conflictBlock) {
    return { type: 'blocked', ...conflictBlock };
  }

  return null;
}

function generateBookingRef() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const rand = crypto.randomInt(100000, 999999);
  return `HAM-${yy}${String(rand).slice(0, 4)}`;
}

function hydrateApartment(row) {
  const ver = '?v=6';
  const rawImg = row.image_url || '';
  const image_url = rawImg && !rawImg.includes('?') ? `${rawImg}${ver}` : rawImg;
  const gallery = JSON.parse(row.gallery_json || '[]').map((u) => (u && !u.includes('?') ? `${u}${ver}` : u));
  return {
    ...row,
    image_url,
    is_active: Boolean(row.is_active),
    gallery,
    amenities: JSON.parse(row.amenities_json || '[]'),
  };
}

function serveNotFoundPage(res) {
  const notFoundPath = path.join(PUBLIC_DIR, '404.html');
  fs.readFile(notFoundPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      return res.end('404 Not Found');
    }
    res.writeHead(404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      ...SECURITY_HEADERS,
    });
    res.end(content);
  });
}

function serveStaticFile(req, res, filePath, statusCode = 200) {
  const safePath = path.normalize(filePath);
  if (!safePath.startsWith(PUBLIC_DIR)) {
    return serveNotFoundPage(res);
  }
  const relSegments = path.relative(PUBLIC_DIR, safePath).split(path.sep);
  if (relSegments.some((seg) => seg.startsWith('.'))) {
    return serveNotFoundPage(res);
  }
  fs.stat(safePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      const ext = path.extname(safePath).toLowerCase();
      if (!ext || ext === '.html') {
        return serveNotFoundPage(res);
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      return res.end('Not found');
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Support HTTP Range streaming for smooth MP4/WebM playback & scrubbing
    if (req.headers.range && (ext === '.mp4' || ext === '.webm')) {
      const total = stats.size;
      const match = String(req.headers.range).match(/bytes=(\d*)-(\d*)/);
      const start = match && match[1] ? Number(match[1]) : 0;
      const end = match && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}`, ...SECURITY_HEADERS });
        return res.end();
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
        ...SECURITY_HEADERS,
      });
      return fs.createReadStream(safePath, { start, end }).pipe(res);
    }

    if (ext === '.mp4' || ext === '.webm') {
      res.writeHead(statusCode, {
        'Content-Type': contentType,
        'Content-Length': stats.size,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
        ...SECURITY_HEADERS,
      });
      return fs.createReadStream(safePath).pipe(res);
    }

    fs.readFile(safePath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
        return res.end('Not found');
      }
      res.writeHead(statusCode, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        ...SECURITY_HEADERS,
      });
      res.end(content);
    });
  });
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method;

  // --- PUBLIC ENDPOINTS ---
  if (method === 'GET' && pathname === '/api/property') {
    const settings = getPublicSettings();
    const apartments = db
      .prepare('SELECT * FROM apartments WHERE is_active = 1 ORDER BY sort_order ASC')
      .all()
      .map(hydrateApartment);
    return sendJson(res, 200, {
      settings,
      apartments,
      updated_at: new Date().toISOString(),
    });
  }

  if (method === 'GET' && pathname === '/api/availability') {
    const apartmentId = searchParams.get('apartmentId');
    const booked = apartmentId
      ? db
          .prepare(`SELECT check_in, check_out, status FROM bookings WHERE apartment_id = ? AND status NOT IN ('cancelled') ORDER BY check_in ASC`)
          .all(apartmentId)
      : db
          .prepare(`SELECT apartment_id, check_in, check_out, status FROM bookings WHERE status NOT IN ('cancelled') ORDER BY check_in ASC`)
          .all();

    const blocked = apartmentId
      ? db.prepare('SELECT start_date, end_date, reason FROM blocked_dates WHERE apartment_id = ? ORDER BY start_date ASC').all(apartmentId)
      : db.prepare('SELECT apartment_id, start_date, end_date, reason FROM blocked_dates ORDER BY start_date ASC').all();

    return sendJson(res, 200, { booked, blocked });
  }

  if (method === 'GET' && pathname === '/api/bookings/lookup') {
    const ref = String(searchParams.get('ref') || '').trim().toUpperCase();
    if (!ref) return sendJson(res, 400, { error: 'Booking reference is required' });
    const booking = db
      .prepare(`
        SELECT booking_ref, apartment_name, guest_name, check_in, check_out, nights, guests,
               total_amount, status, payment_status, created_at
        FROM bookings WHERE UPPER(booking_ref) = ?
      `)
      .get(ref);
    if (!booking) return sendJson(res, 404, { error: 'Reservation not found. Please verify your booking reference.' });
    return sendJson(res, 200, { booking });
  }

  if (method === 'POST' && pathname === '/api/bookings') {
    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const apartmentId = String(body.apartment_id || '').trim();
    const guestName = String(body.guest_name || '').trim();
    const guestEmail = String(body.guest_email || '').trim();
    const guestPhone = String(body.guest_phone || '').trim();
    const guestWhatsapp = String(body.guest_whatsapp || guestPhone).trim();
    const checkIn = String(body.check_in || '').trim();
    const checkOut = String(body.check_out || '').trim();
    const guests = Math.max(1, Number(body.guests || 1));
    const arrivalTime = String(body.arrival_time || '').trim();
    const specialRequests = String(body.special_requests || '').trim();
    const utmPayload = body.utm && typeof body.utm === 'object' ? body.utm : {};
    const safeUtm = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'landing_path']) {
      if (utmPayload[k]) safeUtm[k] = String(utmPayload[k]).slice(0, 140);
    }
    const utmJson = JSON.stringify(safeUtm);

    if (!apartmentId || !guestName || !guestEmail || !guestPhone || !checkIn || !checkOut) {
      return sendJson(res, 400, { error: 'Please complete all required reservation fields.' });
    }

    const apartment = db.prepare('SELECT * FROM apartments WHERE id = ? AND is_active = 1').get(apartmentId);
    if (!apartment) {
      return sendJson(res, 404, { error: 'Selected apartment is currently unavailable.' });
    }

    const nights = calcNights(checkIn, checkOut);
    if (nights < 1 || nights > 90) {
      return sendJson(res, 400, { error: 'Check-out date must be at least 1 night after check-in (max 90 nights).' });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (checkIn < todayStr) {
      return sendJson(res, 400, { error: 'Check-in date cannot be in the past.' });
    }

    if (guests > apartment.max_guests) {
      return sendJson(res, 400, { error: `This suite accommodates up to ${apartment.max_guests} guests.` });
    }

    const conflict = hasDateConflict(apartmentId, checkIn, checkOut);
    if (conflict) {
      return sendJson(res, 409, {
        error:
          conflict.type === 'blocked'
            ? `Sorry, those dates are unavailable (${conflict.start_date} to ${conflict.end_date}). Please choose another date range.`
            : `Sorry, this apartment is already reserved from ${conflict.check_in} to ${conflict.check_out}. Please choose other dates.`,
      });
    }

    const nightlyRate = Number(apartment.nightly_rate);
    const cautionFee = Number(apartment.caution_fee || 0);
    const totalAmount = nightlyRate * nights + cautionFee;

    let bookingRef = generateBookingRef();
    while (db.prepare('SELECT 1 FROM bookings WHERE booking_ref = ?').get(bookingRef)) {
      bookingRef = generateBookingRef();
    }

    const insertResult = db
      .prepare(`
        INSERT INTO bookings (
          booking_ref, apartment_id, apartment_name, guest_name, guest_email,
          guest_phone, guest_whatsapp, check_in, check_out, nights, guests,
          nightly_rate, caution_fee, total_amount, arrival_time, special_requests, utm_json, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `)
      .run(
        bookingRef,
        apartment.id,
        apartment.name,
        guestName,
        guestEmail,
        guestPhone,
        guestWhatsapp,
        checkIn,
        checkOut,
        nights,
        guests,
        nightlyRate,
        cautionFee,
        totalAmount,
        arrivalTime,
        specialRequests,
        utmJson
      );

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(insertResult.lastInsertRowid);
    const whatsappResult = await dispatchWhatsAppAlert(booking);
    const refreshedBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);

    broadcastAdminEvent('new_booking', {
      booking: refreshedBooking,
      whatsapp: whatsappResult,
    });

    return sendJson(res, 201, {
      booking: refreshedBooking,
      whatsapp: whatsappResult,
      settings: getPublicSettings(),
    });
  }

  // --- ADMIN AUTH (With Brute-Force Rate Limiting) ---
  if (method === 'POST' && pathname === '/api/admin/login') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
    const record = loginAttempts.get(ip) || { count: 0, resetAt: 0 };
    if (record.count >= 5 && Date.now() < record.resetAt) {
      const waitSec = Math.ceil((record.resetAt - Date.now()) / 1000);
      return sendJson(res, 429, { error: `Too many failed sign-in attempts. Please wait ${waitSec}s and try again.` });
    }

    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
    const settings = getAllSettings();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const validEmail = email === String(settings.admin_email || '').toLowerCase();
    const validPass = verifyPassword(password, settings.admin_password_hash);
    if (!validEmail || !validPass) {
      const nextCount = Date.now() > record.resetAt ? 1 : record.count + 1;
      loginAttempts.set(ip, { count: nextCount, resetAt: Date.now() + 60_000 });
      return sendJson(res, 401, { error: 'Invalid desk email or password.' });
    }

    loginAttempts.delete(ip);
    const token = createSessionToken(email);
    const secureFlag = isSecureRequest(req) ? '; Secure' : '';
    return sendJson(
      res,
      200,
      { ok: true, email },
      {
        'Set-Cookie': `hamstone_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 86400}${secureFlag}`,
      }
    );
  }

  if (method === 'POST' && pathname === '/api/admin/logout') {
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'hamstone_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }
    );
  }

  if (method === 'GET' && pathname === '/api/admin/session') {
    const session = getAdminSession(req);
    return sendJson(res, 200, { authenticated: Boolean(session), email: session?.email || null });
  }

  // --- ADMIN SSE LIVE STREAM ---
  if (method === 'GET' && pathname === '/api/admin/events') {
    const session = getAdminSession(req);
    if (!session) {
      res.writeHead(401);
      return res.end('Unauthorized');
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);
    sseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);
    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
    return;
  }

  // --- PROTECTED ADMIN ENDPOINTS ---
  if (pathname.startsWith('/api/admin/')) {
    const session = requireAdmin(req, res);
    if (!session) return;

    if (method === 'GET' && pathname === '/api/admin/overview') {
      const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC').all();
      const apartments = db.prepare('SELECT * FROM apartments ORDER BY sort_order ASC').all().map(hydrateApartment);
      const blockedDates = db
        .prepare(`
          SELECT b.*, a.name as apartment_name
          FROM blocked_dates b
          LEFT JOIN apartments a ON a.id = b.apartment_id
          ORDER BY b.start_date ASC
        `)
        .all();
      const whatsappLogs = db.prepare('SELECT * FROM whatsapp_logs ORDER BY id DESC LIMIT 50').all();
      const settings = getAdminSafeSettings();

      const stats = {
        total_bookings: bookings.length,
        pending: bookings.filter((b) => b.status === 'pending').length,
        confirmed: bookings.filter((b) => b.status === 'confirmed').length,
        checked_in: bookings.filter((b) => b.status === 'checked_in').length,
        completed: bookings.filter((b) => b.status === 'completed').length,
        cancelled: bookings.filter((b) => b.status === 'cancelled').length,
        total_revenue: bookings
          .filter((b) => b.status !== 'cancelled')
          .reduce((acc, b) => acc + Number(b.total_amount || 0), 0),
        confirmed_revenue: bookings
          .filter((b) => ['confirmed', 'checked_in', 'completed'].includes(b.status))
          .reduce((acc, b) => acc + Number(b.total_amount || 0), 0),
      };

      const enrichedBookings = bookings.map((b) => {
        let utm = {};
        try {
          utm = JSON.parse(b.utm_json || '{}');
        } catch {}
        return {
          ...b,
          utm,
          guest_whatsapp_reply_link: buildGuestConfirmationWhatsAppLink(b, settings),
        };
      });

      return sendJson(res, 200, {
        stats,
        bookings: enrichedBookings,
        apartments,
        blockedDates,
        whatsappLogs,
        settings,
        updated_at: new Date().toISOString(),
      });
    }

    const bookingMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)$/);
    if (bookingMatch && method === 'PATCH') {
      const id = Number(bookingMatch[1]);
      const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Booking not found' });

      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }

      const validStatuses = ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'];
      const validPayments = ['unpaid', 'deposit_paid', 'paid', 'refunded'];

      const status = body.status && validStatuses.includes(body.status) ? body.status : existing.status;
      const paymentStatus = body.payment_status && validPayments.includes(body.payment_status) ? body.payment_status : existing.payment_status;
      const adminNotes = body.admin_notes !== undefined ? String(body.admin_notes) : existing.admin_notes;

      db.prepare(`
        UPDATE bookings
        SET status = ?, payment_status = ?, admin_notes = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(status, paymentStatus, adminNotes, id);

      const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
      const settings = getAdminSafeSettings();
      broadcastAdminEvent('booking_updated', { booking: updated });
      return sendJson(res, 200, {
        booking: {
          ...updated,
          guest_whatsapp_reply_link: buildGuestConfirmationWhatsAppLink(updated, settings),
        },
      });
    }

    if (bookingMatch && method === 'DELETE') {
      const id = Number(bookingMatch[1]);
      db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
      broadcastAdminEvent('booking_deleted', { id });
      return sendJson(res, 200, { ok: true });
    }

    const resendMatch = pathname.match(/^\/api\/admin\/bookings\/(\d+)\/resend-whatsapp$/);
    if (resendMatch && method === 'POST') {
      const id = Number(resendMatch[1]);
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
      if (!booking) return sendJson(res, 404, { error: 'Booking not found' });
      const result = await dispatchWhatsAppAlert(booking);
      return sendJson(res, 200, { whatsapp: result });
    }

    if (method === 'GET' && pathname === '/api/admin/export.csv') {
      const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC').all();
      const headers = [
        'Booking Ref', 'Status', 'Payment Status', 'Suite', 'Guest Name', 'Email', 'Phone', 'WhatsApp',
        'Check-in', 'Check-out', 'Nights', 'Guests', 'Nightly Rate (NGN)', 'Caution Fee (NGN)', 'Total Amount (NGN)',
        'Arrival Time', 'Special Requests', 'Admin Notes', 'Campaign Source', 'Created At'
      ];
      const csvLines = [headers.map(csvCell).join(',')];
      for (const b of rows) {
        let utmStr = '';
        try {
          const u = JSON.parse(b.utm_json || '{}');
          utmStr = [u.utm_source, u.utm_medium, u.utm_campaign].filter(Boolean).join(' / ');
        } catch {}
        csvLines.push(
          [
            b.booking_ref, b.status, b.payment_status, b.apartment_name, b.guest_name, b.guest_email,
            b.guest_phone, b.guest_whatsapp, b.check_in, b.check_out, b.nights, b.guests,
            b.nightly_rate, b.caution_fee, b.total_amount, b.arrival_time, b.special_requests,
            b.admin_notes, utmStr, b.created_at
          ].map(csvCell).join(',')
        );
      }
      const stamp = new Date().toISOString().slice(0, 10);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="hamstone-reservations-${stamp}.csv"`,
        'Cache-Control': 'no-store',
        ...SECURITY_HEADERS,
      });
      return res.end(csvLines.join('\n'));
    }

    if (method === 'POST' && pathname === '/api/admin/bookings') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
      const apartmentId = String(body.apartment_id || '').trim();
      const guestName = String(body.guest_name || '').trim();
      const guestEmail = String(body.guest_email || '').trim() || 'walkin@hamstoneapartment.com';
      const guestPhone = String(body.guest_phone || '').trim();
      const guestWhatsapp = String(body.guest_whatsapp || guestPhone).trim();
      const checkIn = String(body.check_in || '').trim();
      const checkOut = String(body.check_out || '').trim();
      const guests = Math.max(1, Number(body.guests || 1));
      const status = ['pending', 'confirmed', 'checked_in'].includes(body.status) ? body.status : 'confirmed';
      const paymentStatus = ['unpaid', 'deposit_paid', 'paid'].includes(body.payment_status) ? body.payment_status : 'unpaid';
      const arrivalTime = String(body.arrival_time || '2:00 PM').trim();
      const specialRequests = String(body.special_requests || '').trim();
      const adminNotes = String(body.admin_notes || 'Recorded directly at Reception Desk').trim();

      if (!apartmentId || !guestName || !guestPhone || !checkIn || !checkOut) {
        return sendJson(res, 400, { error: 'Suite, guest name, phone, check-in, and check-out are required.' });
      }
      const apartment = db.prepare('SELECT * FROM apartments WHERE id = ?').get(apartmentId);
      if (!apartment) return sendJson(res, 404, { error: 'Selected suite not found.' });

      const nights = calcNights(checkIn, checkOut);
      if (nights < 1 || nights > 90) {
        return sendJson(res, 400, { error: 'Check-out must be at least 1 night after check-in.' });
      }
      const conflict = hasDateConflict(apartmentId, checkIn, checkOut);
      if (conflict) {
        return sendJson(res, 409, {
          error:
            conflict.type === 'blocked'
              ? `Dates conflict with a blocked hold (${conflict.start_date} to ${conflict.end_date}).`
              : `Dates conflict with reservation ${conflict.booking_ref} (${conflict.check_in} to ${conflict.check_out}).`,
        });
      }

      const nightlyRate = Number(apartment.nightly_rate);
      const cautionFee = Number(apartment.caution_fee || 0);
      const totalAmount = nightlyRate * nights + cautionFee;
      let bookingRef = generateBookingRef();
      while (db.prepare('SELECT 1 FROM bookings WHERE booking_ref = ?').get(bookingRef)) {
        bookingRef = generateBookingRef();
      }
      const utmJson = JSON.stringify({ utm_source: 'reception_desk', utm_medium: 'direct' });
      const insertResult = db
        .prepare(`
          INSERT INTO bookings (
            booking_ref, apartment_id, apartment_name, guest_name, guest_email,
            guest_phone, guest_whatsapp, check_in, check_out, nights, guests,
            nightly_rate, caution_fee, total_amount, arrival_time, special_requests,
            status, payment_status, admin_notes, utm_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          bookingRef, apartment.id, apartment.name, guestName, guestEmail,
          guestPhone, guestWhatsapp, checkIn, checkOut, nights, guests,
          nightlyRate, cautionFee, totalAmount, arrivalTime, specialRequests,
          status, paymentStatus, adminNotes, utmJson
        );
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(insertResult.lastInsertRowid);
      const whatsappResult = await dispatchWhatsAppAlert(booking);
      const refreshed = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
      broadcastAdminEvent('new_booking', { booking: refreshed, whatsapp: whatsappResult });
      return sendJson(res, 201, { booking: refreshed, whatsapp: whatsappResult });
    }

    if (method === 'POST' && pathname === '/api/admin/upload-image') {
      let body;
      try {
        body = await readBody(req, 6_000_000);
      } catch (err) {
        return sendJson(res, 400, { error: 'Image must be under 4 MB.' });
      }
      const dataUrl = String(body.data_url || '');
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return sendJson(res, 400, { error: 'Please upload a valid JPG, PNG, or WebP photo.' });
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4_500_000) {
        return sendJson(res, 400, { error: 'Image file size exceeds 4 MB limit.' });
      }
      const filename = `suite-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      return sendJson(res, 201, { url: `/images/uploads/${filename}` });
    }

    if (method === 'POST' && pathname === '/api/admin/apartments') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
      const name = String(body.name || '').trim();
      const subtitle = String(body.subtitle || 'Luxury Residence').trim();
      const description = String(body.description || 'Thoughtfully appointed suite at Hamstone Apartment, Ede.').trim();
      const nightlyRate = Math.max(1000, Number(body.nightly_rate || 45000));
      const cautionFee = Math.max(0, Number(body.caution_fee || 10000));
      const maxGuests = Math.max(1, Math.min(16, Number(body.max_guests || 2)));
      const bedrooms = Math.max(1, Number(body.bedrooms || 1));
      const bathrooms = Math.max(1, Number(body.bathrooms || 1));
      const sizeLabel = String(body.size_label || `${bedrooms} Bed · ${bathrooms} Bath`).trim();
      const imageUrl = String(body.image_url || '/images/living-room.jpg').trim();

      if (!name) return sendJson(res, 400, { error: 'Suite name is required.' });
      const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'suite';
      let id = `hamstone-${baseSlug}`;
      while (db.prepare('SELECT 1 FROM apartments WHERE id = ?').get(id)) {
        id = `hamstone-${baseSlug}-${crypto.randomInt(10, 99)}`;
      }
      const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM apartments').get().m;
      db.prepare(`
        INSERT INTO apartments (
          id, name, subtitle, description, nightly_rate, caution_fee,
          max_guests, bedrooms, bathrooms, size_label, image_url, gallery_json, amenities_json, is_active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id, name, subtitle, description, nightlyRate, cautionFee, maxGuests, bedrooms, bathrooms,
        sizeLabel, imageUrl, JSON.stringify([imageUrl]),
        JSON.stringify(['Comfy Bedroom', 'Spacious Living Room', 'Modern Bathroom', 'Fully Equipped Kitchen', 'Fast WiFi', 'Air Conditioned']),
        maxSort + 1
      );
      const created = hydrateApartment(db.prepare('SELECT * FROM apartments WHERE id = ?').get(id));
      return sendJson(res, 201, { apartment: created });
    }

    const aptMatch = pathname.match(/^\/api\/admin\/apartments\/([a-z0-9-]+)$/i);
    if (aptMatch && method === 'PATCH') {
      const id = aptMatch[1];
      const existing = db.prepare('SELECT * FROM apartments WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Apartment not found' });

      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }

      db.prepare(`
        UPDATE apartments
        SET name = ?, subtitle = ?, description = ?, nightly_rate = ?, caution_fee = ?, max_guests = ?, image_url = ?, is_active = ?
        WHERE id = ?
      `).run(
        body.name !== undefined ? String(body.name).trim() : existing.name,
        body.subtitle !== undefined ? String(body.subtitle).trim() : existing.subtitle,
        body.description !== undefined ? String(body.description).trim() : existing.description,
        body.nightly_rate !== undefined ? Math.max(0, Number(body.nightly_rate)) : existing.nightly_rate,
        body.caution_fee !== undefined ? Math.max(0, Number(body.caution_fee)) : existing.caution_fee,
        body.max_guests !== undefined ? Math.max(1, Number(body.max_guests)) : existing.max_guests,
        body.image_url !== undefined && String(body.image_url).trim() ? String(body.image_url).trim() : existing.image_url,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
        id
      );

      const updated = hydrateApartment(db.prepare('SELECT * FROM apartments WHERE id = ?').get(id));
      return sendJson(res, 200, { apartment: updated });
    }

    if (aptMatch && method === 'DELETE') {
      const id = aptMatch[1];
      const bookingCount = db.prepare('SELECT COUNT(*) as c FROM bookings WHERE apartment_id = ?').get(id).c;
      if (bookingCount > 0) {
        return sendJson(res, 409, { error: 'This suite has existing reservations in the ledger. Set Visibility to Hidden instead of deleting.' });
      }
      db.prepare('DELETE FROM blocked_dates WHERE apartment_id = ?').run(id);
      db.prepare('DELETE FROM apartments WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/admin/blocked-dates' && method === 'POST') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
      const { apartment_id, start_date, end_date, reason } = body;
      if (!apartment_id || !start_date || !end_date || calcNights(start_date, end_date) < 1) {
        return sendJson(res, 400, { error: 'Valid apartment and date range are required.' });
      }
      const resInsert = db
        .prepare('INSERT INTO blocked_dates (apartment_id, start_date, end_date, reason) VALUES (?, ?, ?, ?)')
        .run(apartment_id, start_date, end_date, String(reason || 'Blocked by Admin').trim());
      const created = db.prepare('SELECT * FROM blocked_dates WHERE id = ?').get(resInsert.lastInsertRowid);
      return sendJson(res, 201, { blockedDate: created });
    }

    const blockMatch = pathname.match(/^\/api\/admin\/blocked-dates\/(\d+)$/);
    if (blockMatch && method === 'DELETE') {
      db.prepare('DELETE FROM blocked_dates WHERE id = ?').run(Number(blockMatch[1]));
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/admin/settings' && method === 'PATCH') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }

      const allowedKeys = [
        'admin_email',
        'call_phone',
        'admin_whatsapp_display',
        'check_in_time',
        'check_out_time',
        'whatsapp_provider',
        'callmebot_apikey',
        'meta_phone_number_id',
        'meta_access_token',
        'twilio_account_sid',
        'twilio_auth_token',
        'twilio_from_number',
        'auto_open_whatsapp_on_book',
      ];

      if (body.new_password && String(body.new_password).trim()) {
        const nextPw = String(body.new_password);
        if (nextPw.length < 8) {
          return sendJson(res, 400, { error: 'New password must be at least 8 characters long.' });
        }
        const currentSettings = getAllSettings();
        if (!body.current_password || !verifyPassword(String(body.current_password), currentSettings.admin_password_hash)) {
          return sendJson(res, 400, { error: 'Please enter your current password to set a new password.' });
        }
        setSetting('admin_password_hash', hashPassword(nextPw));
      }

      for (const k of allowedKeys) {
        if (body[k] !== undefined && String(body[k]).trim() !== '' || ['callmebot_apikey', 'meta_phone_number_id', 'meta_access_token', 'twilio_account_sid', 'twilio_auth_token'].includes(k) && body[k] !== undefined) {
          setSetting(k, String(body[k]).trim());
        }
      }

      if (body.admin_whatsapp_display !== undefined) {
        setSetting('admin_whatsapp_e164', normalizePhoneToE164(body.admin_whatsapp_display));
      }

      return sendJson(res, 200, { settings: getAdminSafeSettings() });
    }

    if (pathname === '/api/admin/whatsapp/test' && method === 'POST') {
      const settings = getAllSettings();
      const testMessage = [
        `*HAMSTONE APARTMENT — WHATSAPP ALERT TEST*`,
        `Your Admin Dashboard is connected to receive booking notifications on *${settings.admin_whatsapp_display || '08060023341'}*.`,
        `Location: ${settings.location_line1}, ${settings.location_line3}`,
        `Sent: ${new Date().toLocaleString('en-NG')}`,
      ].join('\n');

      const result = await dispatchWhatsAppAlert({ id: null, booking_ref: 'TEST-ALERT' }, { customMessage: testMessage });
      return sendJson(res, 200, { whatsapp: result });
    }
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  if (pathname === '/healthz') {
    return sendJson(res, 200, { ok: true, service: 'hamstone-apartment' });
  }

  if (pathname.startsWith('/api/')) {
    try {
      return await handleApi(req, res, url);
    } catch (err) {
      console.error('API Error:', err);
      return sendJson(res, 500, { error: 'Internal server error' });
    }
  }

  if (pathname === '/' || pathname === '/index.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
  }

  if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'admin.html'));
  }

  if (pathname === '/policies' || pathname === '/policies/' || pathname === '/privacy' || pathname === '/terms') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'policies.html'));
  }

  if (pathname === '/sitemap.xml') {
    const origin = getRequestOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/policies</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>`;
    res.writeHead(200, {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-cache',
      ...SECURITY_HEADERS,
    });
    return res.end(xml);
  }

  if (pathname === '/404' || pathname === '/404.html') {
    return serveNotFoundPage(res);
  }

  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return serveNotFoundPage(res);
  }
  const assetPath = path.join(PUBLIC_DIR, decoded.replace(/^\/+/, ''));
  return serveStaticFile(req, res, assetPath);
});

server.listen(PORT, HOST, () => {
  console.log(`Hamstone Apartment Server running at http://${HOST}:${PORT}`);
  console.log(`Client Site: http://${HOST}:${PORT}/`);
  console.log(`Admin Portal: http://${HOST}:${PORT}/admin`);
});
