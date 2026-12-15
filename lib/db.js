const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.HAMSTONE_DATA_DIR
  ? path.resolve(process.env.HAMSTONE_DATA_DIR)
  : path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'hamstone.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS apartments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      nightly_rate INTEGER NOT NULL,
      caution_fee INTEGER NOT NULL DEFAULT 0,
      max_guests INTEGER NOT NULL DEFAULT 2,
      bedrooms INTEGER NOT NULL DEFAULT 1,
      bathrooms INTEGER NOT NULL DEFAULT 1,
      size_label TEXT NOT NULL DEFAULT 'Spacious Suite',
      image_url TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      amenities_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref TEXT UNIQUE NOT NULL,
      apartment_id TEXT NOT NULL,
      apartment_name TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_whatsapp TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL,
      guests INTEGER NOT NULL DEFAULT 1,
      nightly_rate INTEGER NOT NULL,
      caution_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      arrival_time TEXT DEFAULT '',
      special_requests TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      admin_notes TEXT DEFAULT '',
      whatsapp_status TEXT NOT NULL DEFAULT 'ready_for_whatsapp',
      whatsapp_link TEXT DEFAULT '',
      utm_json TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (apartment_id) REFERENCES apartments(id)
    );

    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      apartment_id TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT 'Maintenance / Offline Booking',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (apartment_id) REFERENCES apartments(id)
    );

    CREATE TABLE IF NOT EXISTS whatsapp_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER,
      booking_ref TEXT,
      recipient TEXT NOT NULL,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      message_body TEXT NOT NULL,
      wa_link TEXT NOT NULL,
      provider_response TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const defaultSettings = {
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
    admin_email: process.env.HAMSTONE_ADMIN_EMAIL || 'admin@hamstoneapartment.com',
    admin_password_hash: hashPassword(process.env.HAMSTONE_ADMIN_PASSWORD || 'hamstone2026'),
    whatsapp_provider: 'wa_link',
    callmebot_apikey: '',
    meta_phone_number_id: '',
    meta_access_token: '',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_from_number: 'whatsapp:+14155238886',
    auto_open_whatsapp_on_book: 'true',
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, String(v));
  }

  // Safely migrate existing databases to include utm_json column
  const bookingCols = db.prepare('PRAGMA table_info(bookings)').all().map((c) => c.name);
  if (!bookingCols.includes('utm_json')) {
    db.exec("ALTER TABLE bookings ADD COLUMN utm_json TEXT DEFAULT '{}';");
  }

  const aptCount = db.prepare('SELECT COUNT(*) as count FROM apartments').get().count;
  if (aptCount === 0) {
    const insertApt = db.prepare(`
      INSERT INTO apartments (
        id, name, subtitle, description, nightly_rate, caution_fee,
        max_guests, bedrooms, bathrooms, size_label, image_url, gallery_json, amenities_json, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    insertApt.run(
      'hamstone-signature',
      'Hamstone Signature 1-Bedroom',
      'Flagship Smart Luxury Suite',
      'Our flagship apartment as featured — boasting a spacious marble-tiled living room with recessed LED POP ceiling, plush dark velvet seating, a serene upholstered king bedroom with bronze drapes, a modern walk-in glass shower bathroom, and a fully equipped kitchen.',
      45000,
      10000,
      2,
      1,
      1,
      '1 Bed · Spacious Lounge',
      '/images/living-room.jpg',
      JSON.stringify(['/images/living-room.jpg', '/images/bedroom.jpg', '/images/bathroom.jpg']),
      JSON.stringify([
        'Comfy Bedroom',
        'Spacious Living Room',
        'Modern Bathroom',
        'Fully Equipped Kitchen',
        'Fast WiFi',
        'Air Conditioned',
      ]),
      1
    );

    insertApt.run(
      'hamstone-executive',
      'Hamstone Executive 2-Bedroom',
      'Extended Family & Business Residence',
      'Designed for business delegations, couples traveling together, or longer retreats in Ede. Enjoy expansive tiled living spaces, two cozy air-conditioned bedrooms, en-suite modern glass-enclosed bathrooms, high-speed WiFi, and complete kitchen independence.',
      75000,
      15000,
      4,
      2,
      2,
      '2 Beds · Executive Lounge',
      '/images/bedroom.jpg',
      JSON.stringify(['/images/bedroom.jpg', '/images/living-room.jpg', '/images/bathroom.jpg']),
      JSON.stringify([
        'Comfy Bedroom',
        'Spacious Living Room',
        'Modern Bathroom',
        'Fully Equipped Kitchen',
        'Fast WiFi',
        'Air Conditioned',
      ]),
      2
    );

    insertApt.run(
      'hamstone-weekend-escape',
      'Hamstone Studio Retreat',
      'Stylish Comfort for Solo & Short Stays',
      'A sleek, private sanctuary combining boutique hotel polish with home-like warmth. Perfect for weekend visits to Osun State, executive stopovers, and restful getaways with uninterrupted comfort and modern finishes.',
      35000,
      10000,
      2,
      1,
      1,
      'Studio · Modern Bath',
      '/images/bathroom.jpg',
      JSON.stringify(['/images/bathroom.jpg', '/images/bedroom.jpg', '/images/living-room.jpg']),
      JSON.stringify([
        'Comfy Bedroom',
        'Spacious Living Room',
        'Modern Bathroom',
        'Fully Equipped Kitchen',
        'Fast WiFi',
        'Air Conditioned',
      ]),
      3
    );
  }
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function getPublicSettings() {
  const s = getAllSettings();
  return {
    property_name: s.property_name,
    tagline: s.tagline,
    sub_tagline: s.sub_tagline,
    location_line1: s.location_line1,
    location_line2: s.location_line2,
    location_line3: s.location_line3,
    call_phone: s.call_phone,
    admin_whatsapp_display: s.admin_whatsapp_display,
    admin_whatsapp_e164: s.admin_whatsapp_e164,
    currency_symbol: s.currency_symbol,
    check_in_time: s.check_in_time,
    check_out_time: s.check_out_time,
    whatsapp_provider: s.whatsapp_provider,
    auto_open_whatsapp_on_book: s.auto_open_whatsapp_on_book === 'true',
  };
}

function getAdminSafeSettings() {
  const s = getAllSettings();
  const safe = { ...s };
  delete safe.admin_password_hash;
  return safe;
}

function normalizePhoneToE164(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('234')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return '234' + digits.slice(1);
  return digits;
}

initDatabase();

module.exports = {
  db,
  hashPassword,
  verifyPassword,
  getAllSettings,
  setSetting,
  getPublicSettings,
  getAdminSafeSettings,
  normalizePhoneToE164,
};
