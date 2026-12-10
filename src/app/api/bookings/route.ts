import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const bookingRef = searchParams.get("bookingRef")?.trim();
    const phone = searchParams.get("phone")?.trim();

    if (bookingRef && phone) {
      const booking = await prisma.booking.findFirst({
        where: { bookingRef, contactPhone: phone },
        include: {
          trip: { include: { bus: true, route: true } },
          passengers: true,
          payment: true,
          invoice: true,
          refund: true,
        },
      });
      return NextResponse.json({ bookings: booking ? [booking] : [] });
    }

    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string; email?: string; role?: string } | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          { userId: user.id },
          ...(user.email?.includes("@")
            ? [{ contactEmail: user.email.toLowerCase() }]
            : user.email
            ? [{ contactPhone: user.email }]
            : []),
        ],
      },
      include: {
        trip: { include: { bus: true, route: true } },
        passengers: true,
        payment: true,
        invoice: true,
        refund: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ bookings });
  } catch (err) {
    console.error("Get bookings error:", err);
    return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}
