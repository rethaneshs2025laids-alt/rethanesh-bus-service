import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";

export async function GET() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    include: { savedPassengers: { orderBy: { createdAt: "desc" } }, enquiries: { orderBy: { createdAt: "desc" } } },
  });

  return NextResponse.json({ profile });
}

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(10).max(15).optional(),
  email: z.string().email().optional(),
});

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: sanitizeText(parsed.data.name),
      ...(parsed.data.phone ? { phone: parsed.data.phone.trim() } : {}),
      ...(parsed.data.email ? { email: parsed.data.email.trim().toLowerCase() } : {}),
    },
  });

  return NextResponse.json({ ok: true, profile: updated });
}

const passengerSchema = z.object({
  name: z.string().min(2).max(80),
  age: z.number().int().min(1).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = passengerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid passenger details" }, { status: 400 });
  }

  const saved = await prisma.savedPassenger.create({
    data: {
      userId: user.id,
      name: sanitizeText(parsed.data.name),
      age: parsed.data.age,
      gender: parsed.data.gender,
    },
  });

  return NextResponse.json({ ok: true, savedPassenger: saved });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

  await prisma.savedPassenger.deleteMany({
    where: { id, userId: user.id },
  });
  return NextResponse.json({ ok: true });
}
