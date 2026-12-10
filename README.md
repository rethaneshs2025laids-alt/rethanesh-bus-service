# RETHANESH BUS SERVICE — Bus Ticket Booking Platform

*Tagline:* **"Travel with Comfort. Reach with Confidence."**  
*Motto:* **Safe • Comfortable • On Time**

A full-stack Next.js 14 (App Router) + TypeScript + Prisma + Tailwind CSS bus reservation, fleet showcase, customer self-service, and admin operations platform built exclusively using the provided Rethanesh Bus Service assets (`/assets/buses.png`, `/assets/logo.png`, `/assets/home-reference.png`).

---

## Key Features
- **Home Page**: Sticky navigation, two-column hero with the 4 parked Rethanesh buses & brand typography on the LEFT and the floating "Book Your Journey" widget on the RIGHT, curved navy/red wave divider, Popular Routes, Our Fleet, Services, Testimonials, Gallery, FAQ, Contact & Charter Enquiry Form, and Floating WhatsApp button.
- **5-Step Booking Flow**:
  1. **Search Results** (`/booking/search`): Bus type, departure window, price slider, amenities filters, and sorting.
  2. **Seat Selection** (`/booking/seats/[tripId]`): Interactive `2x2` Seater and `2+1` Lower/Upper Sleeper layouts, driver position, Available/Selected/Booked/Ladies-only states, max 6 seats, boarding & dropping points, and atomic **10-minute seat locking** (`prisma.$transaction` + unique `[tripId, seatId]` constraint).
  3. **Passenger Details** (`/booking/details`): Live lock countdown timer, per-seat passenger form, inline mobile OTP verification, coupon validation, optional GST details, and travel insurance.
  4. **Payment** (`/booking/payment`): Razorpay TEST mode integration (UPI, Cards, Net Banking, Wallets) with server-side HMAC-SHA256 signature verification, webhook endpoint (`/api/payments/webhook`), retry on failure, plus optional "Pay at Counter".
  5. **Confirmation & PDFs** (`/booking/confirmation/[ref]`): Animated confirmation, QR code, downloadable **PDF E-Ticket** and **PDF Tax Invoice**, Share, `.ics` Calendar export, and Return Trip quick booking.
- **Customer Dashboard** (`/my-bookings`): Email/Phone OTP login + Guest ticket lookup, upcoming/completed/cancelled tabs, automatic Razorpay refund calculation, reschedule requests, saved passengers, and support tickets.
- **Admin Dashboard** (`/admin`): Role-based login, Recharts revenue & top-routes analytics, schedule & fare management, coupon manager, offline counter booking, enquiry inbox, and CSV/GST report export.

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   Copy `.env.example` to `.env` (already pre-configured for local SQLite dev + Razorpay test simulator).

3. **Initialize database & seed sample data**:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Start development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run unit tests**:
   ```bash
   npm test
   ```

---

## Demo Accounts (from `prisma/seed.ts`)
- **Customer OTP Login (`/my-bookings`)**: Email `karthik@example.com` (or any email/phone) — dev OTP `123456` (or the OTP printed in console/response).
- **Guest Lookup (`/my-bookings`)**: Booking Ref `RBS-2026-000101` + Phone `9842211223`.
- **Admin Portal (`/admin`)**: `admin@rethaneshbus.com` / `RethaneshAdmin@2026`.
- **Coupons**: `RETHANESH10`, `FIRSTTRIP`, `FAMILY200`.

---

## Deploying to Production (Vercel + Managed PostgreSQL)
1. Provision a managed PostgreSQL database (Neon, Supabase, or Vercel Postgres).
2. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
3. Configure environment variables in Vercel (`DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SMTP_*`).
4. Run `npx prisma migrate deploy && npm run db:seed` against your production DB.
5. Configure Razorpay Dashboard webhook pointing to `https://yourdomain.com/api/payments/webhook`.
