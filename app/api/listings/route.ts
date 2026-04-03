import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

const createSchema = z.object({
  flightNumber: z.string().min(2).max(10).transform((v) => v.toUpperCase().trim()),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  origin: z.string().min(2).max(5).transform((v) => v.toUpperCase().trim()),
  destination: z.string().min(2).max(5).transform((v) => v.toUpperCase().trim()),
  seatNumber: z.string().min(1).max(6).transform((v) => v.toUpperCase().trim()),
  seatClass: z.enum(["ECONOMY", "BUSINESS", "FIRST"]),
  notes: z.string().max(500).optional(),
});

// GET /api/listings — returns the current user's listings
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listings = await prisma.seatListing.findMany({
    where: { userId: session.user.id },
    include: {
      flight: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(listings);
}

// POST /api/listings — create a new seat listing
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const result = createSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten().fieldErrors }, { status: 400 });
  }

  const { flightNumber, departureDate, origin, destination, seatNumber, seatClass, notes } =
    result.data;

  const depDate = new Date(departureDate + "T00:00:00.000Z");

  // Upsert flight record
  const flight = await prisma.flight.upsert({
    where: { flightNumber_departureDate: { flightNumber, departureDate: depDate } },
    create: { flightNumber, departureDate: depDate, origin, destination },
    update: {},
  });

  const listing = await prisma.seatListing.create({
    data: {
      userId: session.user.id,
      flightId: flight.id,
      seatNumber,
      seatClass,
      notes,
    },
    include: { flight: true },
  });

  return NextResponse.json(listing, { status: 201 });
}
