import nodemailer from 'nodemailer';

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);

const getDashboardUrl = () => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  return `${clientUrl}/student/bookings`;
};

const formatDate = (date, includeTime = false) => {
  if (!date || Number.isNaN(new Date(date).getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(new Date(date));
};

const redactResetUrl = (resetUrl) => {
  try {
    const url = new URL(resetUrl);
    if (url.searchParams.has('token')) url.searchParams.set('token', '[REDACTED]');
    return url.toString();
  } catch {
    return '[REDACTED]';
  }
};

const sendEmail = async ({ to, subject, text, html, sensitiveResetUrl }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  const port = Number(SMTP_PORT);
  const smtpConfigured =
    Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS && EMAIL_FROM) &&
    Number.isInteger(port) &&
    port > 0;

  if (!smtpConfigured) {
    const safeText = sensitiveResetUrl
      ? text.replace(sensitiveResetUrl, redactResetUrl(sensitiveResetUrl))
      : text;
    console.info('[email fallback]', { to, subject, text: safeText });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({ from: EMAIL_FROM, to, subject, text, html });
  } catch {
    console.error(`Email delivery failed for "${subject}"`);
  }
};

export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  try {
    const safeUrl = escapeHtml(resetUrl);
    const text = `Reset your HostelHub password using this link: ${resetUrl}\nThis link expires in 30 minutes.`;
    const html = `
      <!doctype html>
      <html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
      <body style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#334155">
        <h1 style="font-size:22px;color:#0f172a">Reset your HostelHub password</h1>
        <p>Use the button below to choose a new password. This link expires in 30 minutes.</p>
        <p style="margin:28px 0">
          <a href="${safeUrl}" style="background:#4f46e5;border-radius:10px;color:#fff;padding:12px 18px;text-decoration:none;font-weight:bold">
            Reset password
          </a>
        </p>
        <p style="font-size:13px;color:#64748b">If you did not request this, you can ignore this email.</p>
      </body></html>`;
    await sendEmail({
      to,
      subject: 'Reset your HostelHub password',
      text,
      html,
      sensitiveResetUrl: resetUrl,
    });
  } catch {
    console.error('Password reset email could not be prepared');
  }
};

const bookingEmailContent = ({ event, booking, reason }) => {
  const messages = {
    'booking-approved': {
      subject: `Booking #${booking.bookingId} approved`,
      intro: 'Your hostel booking has been approved. Complete payment before the deadline to confirm your stay.',
    },
    'booking-rejected': {
      subject: `Booking #${booking.bookingId} was not approved`,
      intro: 'Your hostel booking was rejected.',
    },
    'payment-confirmed': {
      subject: `Payment confirmed for booking #${booking.bookingId}`,
      intro: 'Your payment has been confirmed and your stay is booked.',
    },
    'booking-expired': {
      subject: `Booking #${booking.bookingId} expired`,
      intro: 'Your booking expired because payment was not completed before the deadline.',
    },
    'booking-no-show': {
      subject: `Booking #${booking.bookingId} marked no-show`,
      intro: 'Your booking was marked as a no-show because check-in was not completed within the grace period.',
    },
    'reschedule-approved': {
      subject: `New dates approved for booking #${booking.bookingId}`,
      intro: 'Your requested stay dates have been approved.',
    },
    'reschedule-rejected': {
      subject: `Reschedule request rejected for booking #${booking.bookingId}`,
      intro: 'Your requested stay dates could not be approved.',
    },
    'payment-deadline-reminder': {
      subject: `Payment due soon for booking #${booking.bookingId}`,
      intro: 'Your payment deadline is within the next six hours. Complete payment to keep your booking.',
    },
  };
  const content = messages[event];
  if (!content) throw new Error('Unsupported booking email event');

  const checkInDate = formatDate(booking.checkInDate);
  const checkOutDate = formatDate(booking.checkOutDate);
  const dashboardUrl = getDashboardUrl();
  const paymentDeadline =
    booking.paymentDeadline && ['booking-approved', 'payment-deadline-reminder'].includes(event)
      ? `Payment deadline: ${formatDate(booking.paymentDeadline, true)}`
      : '';
  const reasonLine = reason ? `Reason: ${reason}` : '';
  const lines = [
    content.intro,
    `Booking ID: #${booking.bookingId}`,
    `Stay dates: ${checkInDate} – ${checkOutDate}`,
    paymentDeadline,
    reasonLine,
    `View your dashboard: ${dashboardUrl}`,
  ].filter(Boolean);

  const html = `
    <!doctype html>
    <html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
    <body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;color:#334155">
      <main style="box-sizing:border-box;max-width:560px;margin:0 auto;padding:24px 16px">
        <section style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px">
          <h1 style="margin:0 0 16px;font-size:21px;color:#0f172a">HostelHub</h1>
          <h2 style="margin:0 0 12px;font-size:18px;color:#312e81">${escapeHtml(content.subject)}</h2>
          <p style="line-height:1.55">${escapeHtml(content.intro)}</p>
          <div style="background:#f8fafc;border-radius:12px;padding:14px;font-size:14px;line-height:1.6">
            <strong>Booking ID:</strong> #${escapeHtml(booking.bookingId)}<br>
            <strong>Stay dates:</strong> ${escapeHtml(checkInDate)} – ${escapeHtml(checkOutDate)}
            ${paymentDeadline ? `<br><strong>${escapeHtml(paymentDeadline)}</strong>` : ''}
            ${reasonLine ? `<br><strong>${escapeHtml(reasonLine)}</strong>` : ''}
          </div>
          <p style="margin:24px 0 8px">
            <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#4f46e5;border-radius:10px;color:#fff;padding:12px 18px;text-decoration:none;font-weight:bold">
              Open dashboard
            </a>
          </p>
        </section>
      </main>
    </body></html>`;

  return { ...content, text: lines.join('\n'), html };
};

export const sendBookingEmail = async ({ to, event, booking, reason = '' }) => {
  if (!to) return;
  try {
    const content = bookingEmailContent({ event, booking, reason });
    await sendEmail({ to, ...content });
  } catch {
    console.error('Booking email could not be prepared');
  }
};
