import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// GET /api/listings/[listingId]/threads
export async function GET(
  _req: Request,
  { params }: { params: { listingId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.seatListing.findUnique({ where: { id: params.listingId } });
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Only listing owner or thread participants can see threads
  const threads = await prisma.messageThread.findMany({
    where: {
      listingId: params.listingId,
      OR: [
        { listing: { userId: session.user.id } },
        { initiatorId: session.user.id },
      ],
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { sender: { select: { username: true } } },
      },
      listing: {
        include: {
          flight: true,
          user: { select: { id: true, username: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(threads);
}

// POST /api/listings/[listingId]/threads — start a new thread (same-flight check)
export async function POST(
  _req: Request,
  { params }: { params: { listingId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.seatListing.findUnique({
    where: { id: params.listingId },
    include: { user: { select: { id: true, username: true } } },
  });

  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  if (listing.userId === session.user.id) {
    return NextResponse.json({ error: "You cannot message your own listing." }, { status: 400 });
  }

  if (listing.status !== "OPEN") {
    return NextResponse.json({ error: "This listing is no longer open." }, { status: 400 });
  }

  // Same-flight check: requester must have an OPEN listing on the same flight
  const requesterListing = await prisma.seatListing.findFirst({
    where: {
      userId: session.user.id,
      flightId: listing.flightId,
      status: "OPEN",
    },
  });

  if (!requesterListing) {
    return NextResponse.json(
      { error: "You must have a seat listed on this flight to contact this user." },
      { status: 403 }
    );
  }

  // Upsert thread (one thread per listing+initiator pair)
  const thread = await prisma.messageThread.upsert({
    where: {
      listingId_initiatorId: {
        listingId: params.listingId,
        initiatorId: session.user.id,
      },
    },
    create: {
      listingId: params.listingId,
      initiatorId: session.user.id,
    },
    update: {},
  });

  return NextResponse.json(thread, { status: 201 });
}
