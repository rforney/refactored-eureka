import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

// GET /api/listings/[listingId]/threads/[threadId]
export async function GET(
  _req: Request,
  { params }: { params: { listingId: string; threadId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const thread = await prisma.messageThread.findUnique({
    where: { id: params.threadId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { sender: { select: { id: true, username: true } } },
      },
      listing: {
        include: {
          flight: true,
          user: { select: { id: true, username: true } },
        },
      },
    },
  });

  if (!thread || thread.listingId !== params.listingId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Only the listing owner or the thread initiator can view
  const isParticipant =
    thread.initiatorId === session.user.id ||
    thread.listing.userId === session.user.id;

  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(thread);
}
