import nodemailer from "nodemailer";

interface BookingNotificationPayload {
  bookingRef: string;
  pnr: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  origin: string;
  destination: string;
  travelDate: string;
  departureTime: string;
  seats: string[];
  totalAmount: number;
  boardingPoint: string;
}

export async function sendBookingConfirmationNotifications(
  payload: BookingNotificationPayload
) {
  const ticketUrl = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/booking/confirmation/${payload.bookingRef}`;

  // 1. Email via Nodemailer
  let emailResult: { sent: boolean; mode: string } = { sent: false, mode: "skipped" };
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || "Rethanesh Bus Service <bookings@rethaneshbus.com>",
        to: payload.contactEmail,
        subject: `Ticket Confirmed: ${payload.origin} to ${payload.destination} | ${payload.bookingRef}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <div style="background:#0B1F4B;color:#fff;padding:24px;">
              <h2 style="margin:0;">RETHANESH BUS SERVICE</h2>
              <p style="margin:4px 0 0;color:#19A7E8;">Safe • Comfortable • On Time</p>
            </div>
            <div style="padding:24px;color:#0B1F4B;">
              <p>Dear <strong>${payload.contactName}</strong>,</p>
              <p>Your bus ticket booking is confirmed! Details below:</p>
              <ul>
                <li><strong>Booking ID:</strong> ${payload.bookingRef}</li>
                <li><strong>PNR:</strong> ${payload.pnr}</li>
                <li><strong>Route:</strong> ${payload.origin} → ${payload.destination}</li>
                <li><strong>Date & Time:</strong> ${payload.travelDate} at ${payload.departureTime}</li>
                <li><strong>Seats:</strong> ${payload.seats.join(", ")}</li>
                <li><strong>Boarding:</strong> ${payload.boardingPoint}</li>
                <li><strong>Total Paid:</strong> ₹${payload.totalAmount.toFixed(2)}</li>
              </ul>
              <p style="margin-top:20px;">
                <a href="${ticketUrl}" style="background:#E50914;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">View Ticket & Tax Invoice</a>
              </p>
            </div>
          </div>
        `,
      });
      emailResult = { sent: true, mode: "smtp" };
    } catch (err) {
      console.error("[Nodemailer] Failed to send email:", err);
    }
  } else {
    console.info(
      `[Email Hook - Dev Console] Confirmation for ${payload.contactEmail} | Ref: ${payload.bookingRef} | Ticket: ${ticketUrl}`
    );
    emailResult = { sent: true, mode: "console" };
  }

  // 2. WhatsApp & SMS Placeholder Hooks
  await sendWhatsAppNotification(payload.contactPhone, {
    template: "booking_confirmed",
    bookingRef: payload.bookingRef,
    pnr: payload.pnr,
    route: `${payload.origin} → ${payload.destination}`,
    date: payload.travelDate,
    seats: payload.seats.join(", "),
    ticketUrl,
  });

  await sendSmsNotification(
    payload.contactPhone,
    `Rethanesh Bus: Booking ${payload.bookingRef} (PNR ${payload.pnr}) CONFIRMED for ${payload.origin}-${payload.destination} on ${payload.travelDate} ${payload.departureTime}. Seats: ${payload.seats.join(",")}. Ticket: ${ticketUrl}`
  );

  return { emailResult, whatsappQueued: true, smsQueued: true };
}

export async function sendWhatsAppNotification(
  phone: string,
  data: Record<string, string>
) {
  if (process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN) {
    try {
      await fetch(process.env.WHATSAPP_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
        },
        body: JSON.stringify({ to: phone, ...data }),
      });
    } catch (err) {
      console.error("[WhatsApp Hook] Error:", err);
    }
    return;
  }
  console.info(`[WhatsApp Hook - Placeholder] To: ${phone}`, data);
}

export async function sendSmsNotification(phone: string, message: string) {
  if (process.env.SMS_API_URL && process.env.SMS_API_KEY) {
    try {
      await fetch(process.env.SMS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.SMS_API_KEY,
        },
        body: JSON.stringify({ to: phone, message }),
      });
    } catch (err) {
      console.error("[SMS Hook] Error:", err);
    }
    return;
  }
  console.info(`[SMS Hook - Placeholder] To: ${phone} | ${message}`);
}

export async function sendOtpNotification(recipient: string, otp: string) {
  console.info(`[OTP Auth - Dev Console] OTP for ${recipient}: ${otp}`);
  if (recipient.includes("@") && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || "Rethanesh Bus Service <bookings@rethaneshbus.com>",
        to: recipient,
        subject: "Your Rethanesh Bus Service Login OTP",
        html: `<p>Your one-time verification code is <strong style="font-size:20px;">${otp}</strong>. Valid for 10 minutes.</p>`,
      });
    } catch (err) {
      console.error("[OTP Email] Error:", err);
    }
  }
}
