const { db, getAllSettings, normalizePhoneToE164 } = require('./db');

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

function formatBookingWhatsAppMessage(booking, settings) {
  const lines = [
    `*NEW RESERVATION — ${settings.property_name || 'HAMSTONE APARTMENT'}*`,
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
    (() => {
      try {
        const utm = JSON.parse(booking.utm_json || '{}');
        if (utm.utm_source || utm.utm_campaign) {
          return `*Campaign Source:* ${[utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ')}`;
        }
      } catch {}
      return null;
    })(),
    `--------------------------------`,
    `Location: ${settings.location_line1}, ${settings.location_line2} ${settings.location_line3}`,
    `Status: *${String(booking.status || 'pending').toUpperCase()}*`,
  ].filter(Boolean);

  return lines.join('\n');
}

function buildWhatsAppLink(e164Number, message) {
  const clean = normalizePhoneToE164(e164Number);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

async function dispatchWhatsAppAlert(booking, options = {}) {
  const settings = getAllSettings();
  const recipientE164 = normalizePhoneToE164(settings.admin_whatsapp_e164 || settings.admin_whatsapp_display || '08060023341');
  const message = options.customMessage || formatBookingWhatsAppMessage(booking, settings);
  const waLink = buildWhatsAppLink(recipientE164, message);
  const provider = settings.whatsapp_provider || 'wa_link';

  let status = 'ready_for_whatsapp';
  let providerResponse = `WhatsApp link ready for +${recipientE164} (${settings.admin_whatsapp_display || '08060023341'})`;

  if (provider === 'callmebot' && settings.callmebot_apikey) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + recipientE164)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(settings.callmebot_apikey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const text = await res.text();
      if (res.ok) {
        status = 'sent';
        providerResponse = `CallMeBot delivered (${res.status}): ${text.slice(0, 140)}`;
      } else {
        status = 'failed';
        providerResponse = `CallMeBot error (${res.status}): ${text.slice(0, 140)}`;
      }
    } catch (err) {
      status = 'failed';
      providerResponse = `CallMeBot request failed: ${err.message}`;
    }
  } else if (provider === 'meta_cloud' && settings.meta_phone_number_id && settings.meta_access_token) {
    try {
      const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(settings.meta_phone_number_id)}/messages`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${settings.meta_access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipientE164,
          type: 'text',
          text: { body: message },
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.text();
      if (res.ok) {
        status = 'sent';
        providerResponse = `Meta Cloud API delivered (${res.status})`;
      } else {
        status = 'failed';
        providerResponse = `Meta Cloud API error (${res.status}): ${data.slice(0, 160)}`;
      }
    } catch (err) {
      status = 'failed';
      providerResponse = `Meta Cloud API request failed: ${err.message}`;
    }
  } else if (provider === 'twilio' && settings.twilio_account_sid && settings.twilio_auth_token) {
    try {
      const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(settings.twilio_account_sid)}/Messages.json`;
      const auth = Buffer.from(`${settings.twilio_account_sid}:${settings.twilio_auth_token}`).toString('base64');
      const form = new URLSearchParams({
        From: settings.twilio_from_number || 'whatsapp:+14155238886',
        To: `whatsapp:+${recipientE164}`,
        Body: message,
      });
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.text();
      if (res.ok) {
        status = 'sent';
        providerResponse = `Twilio WhatsApp delivered (${res.status})`;
      } else {
        status = 'failed';
        providerResponse = `Twilio error (${res.status}): ${data.slice(0, 160)}`;
      }
    } catch (err) {
      status = 'failed';
      providerResponse = `Twilio request failed: ${err.message}`;
    }
  }

  db.prepare(`
    INSERT INTO whatsapp_logs (booking_id, booking_ref, recipient, provider, status, message_body, wa_link, provider_response)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    booking.id || null,
    booking.booking_ref || 'TEST',
    `+${recipientE164}`,
    provider,
    status,
    message,
    waLink,
    providerResponse
  );

  if (booking.id) {
    db.prepare('UPDATE bookings SET whatsapp_status = ?, whatsapp_link = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(status, waLink, booking.id);
  }

  return {
    status,
    provider,
    recipient: `+${recipientE164}`,
    wa_link: waLink,
    message_body: message,
    provider_response: providerResponse,
  };
}

function buildGuestConfirmationWhatsAppLink(booking, settings) {
  const guestE164 = normalizePhoneToE164(booking.guest_whatsapp || booking.guest_phone);
  const msg = [
    `Hello *${booking.guest_name}*,`,
    ``,
    `Thank you for reserving *${booking.apartment_name}* at *${settings.property_name || 'HAMSTONE APARTMENT'}*.`,
    ``,
    `*Booking Ref:* ${booking.booking_ref}`,
    `*Check-in:* ${booking.check_in} (from ${settings.check_in_time || '2:00 PM'})`,
    `*Check-out:* ${booking.check_out} (by ${settings.check_out_time || '12:00 PM'})`,
    `*Total:* ${formatNaira(booking.total_amount)}`,
    `*Address:* ${settings.location_line1}, ${settings.location_line2} ${settings.location_line3}`,
    ``,
    `Status: *${String(booking.status).toUpperCase()}*. We look forward to hosting you — Comfort. Style. You.`,
  ].join('\n');

  return buildWhatsAppLink(guestE164, msg);
}

module.exports = {
  formatNaira,
  formatBookingWhatsAppMessage,
  buildWhatsAppLink,
  dispatchWhatsAppAlert,
  buildGuestConfirmationWhatsAppLink,
};
