import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// GET /api/listings/[listingId]
export async function GET(
  _req: Request,
  { params }: { params: { listingId: string } }
) {
  const listing = await prisma.seatListing.findUnique({
    where: { id: params.listingId },
    include: {
      flight: true,
      user: { select: { id: true, username: true } },
    },
  });

  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(listing);
}

const patchSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "EXCHANGED", "CANCELLED"]).optional(),
  notes: z.string().max(500).optional(),
});

// PATCH /api/listings/[listingId]
export async function PATCH(
  req: Request,
  { params }: { params: { listingId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.seatListing.findUnique({ where: { id: params.listingId } });
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (listing.userId !== session.user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const result = patchSchema.safeParse(body);
  if (!result.success)
    return NextResponse.json({ error: result.error.flatten().fieldErrors }, { status: 400 });

  const updated = await prisma.seatListing.update({
    where: { id: params.listingId },
    data: result.data,
    include: { flight: true },
  });

  return NextResponse.json(updated);
}

// DELETE /api/listings/[listingId]
export async function DELETE(
  _req: Request,
  { params }: { params: { listingId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listing = await prisma.seatListing.findUnique({ where: { id: params.listingId } });
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (listing.userId !== session.user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.seatListing.update({
    where: { id: params.listingId },
    data: { status: "CANCELLED" },
  });

  return NextResponse.json({ success: true });
}
