import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId") || "";
    const now = new Date();

    // Clean expired locks opportunistically
    await prisma.seatLock.deleteMany({
      where: { tripId: params.id, expiresAt: { lte: now } },
    });

    const trip = await prisma.trip.findUnique({
      where: { id: params.id },
      include: {
        bus: {
          include: {
            seats: { orderBy: [{ deck: "asc" }, { row: "asc" }, { col: "asc" }] },
          },
        },
        route: true,
        bookings: {
          where: { status: { in: ["CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"] } },
          select: {
            passengers: { select: { seatId: true, gender: true } },
          },
        },
        seatLocks: {
          where: { expiresAt: { gt: now } },
        },
      },
    });

    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const bookedMap = new Map<string, string>();
    for (const b of trip.bookings) {
      for (const p of b.passengers) {
        bookedMap.set(p.seatId, p.gender);
      }
    }

    const lockMap = new Map<string, { sessionId: string; expiresAt: Date }>();
    for (const l of trip.seatLocks) {
      lockMap.set(l.seatId, { sessionId: l.sessionId, expiresAt: l.expiresAt });
    }

    const seats = trip.bus.seats.map((seat) => {
      const isBooked = bookedMap.has(seat.id);
      const lock = lockMap.get(seat.id);
      let status: "AVAILABLE" | "BOOKED" | "LOCKED_OTHER" | "LOCKED_SELF" = "AVAILABLE";
      if (isBooked) {
        status = "BOOKED";
      } else if (lock) {
        status = lock.sessionId === sessionId ? "LOCKED_SELF" : "LOCKED_OTHER";
      }

      return {
        id: seat.id,
        seatNumber: seat.seatNumber,
        deck: seat.deck,
        row: seat.row,
        col: seat.col,
        seatType: seat.seatType,
        isLadies: seat.isLadies,
        isWindow: seat.isWindow,
        fare: trip.baseFare + seat.priceDelta,
        status,
        lockExpiresAt: lock?.sessionId === sessionId ? lock.expiresAt : null,
      };
    });

    return NextResponse.json({
      trip: {
        id: trip.id,
        travelDate: trip.travelDate,
        departureTime: trip.departureTime,
        arrivalTime: trip.arrivalTime,
        arrivalNextDay: trip.arrivalNextDay,
        baseFare: trip.baseFare,
        bus: {
          id: trip.bus.id,
          name: trip.bus.name,
          busNumber: trip.bus.busNumber,
          busType: trip.bus.busType,
          layoutType: trip.bus.layoutType,
          imageUrl: trip.bus.imageUrl,
          imageFocus: trip.bus.imageFocus,
          amenities: JSON.parse(trip.bus.amenities || "[]"),
        },
        route: {
          origin: trip.route.origin,
          destination: trip.route.destination,
          durationMins: trip.route.durationMins,
          boardingPoints: JSON.parse(trip.route.boardingPoints || "[]"),
          droppingPoints: JSON.parse(trip.route.droppingPoints || "[]"),
        },
      },
      seats,
    });
  } catch (err) {
    console.error("Get seats error:", err);
    return NextResponse.json({ error: "Failed to load seat layout" }, { status: 500 });
  }
}
