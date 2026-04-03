import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { broadcast } from "@/app/lib/sseClients";

const messageSchema = z.object({
  body: z.string().min(1).max(2000),
});

// POST /api/listings/[listingId]/threads/[threadId]/messages
export async function POST(
  req: Request,
  { params }: { params: { listingId: string; threadId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const thread = await prisma.messageThread.findUnique({
    where: { id: params.threadId },
    include: { listing: true },
  });

  if (!thread || thread.listingId !== params.listingId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Only participants can send messages
  const isParticipant =
    thread.initiatorId === session.user.id ||
    thread.listing.userId === session.user.id;

  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const result = messageSchema.safeParse(body);
  if (!result.success)
    return NextResponse.json({ error: result.error.flatten().fieldErrors }, { status: 400 });

  const message = await prisma.message.create({
    data: {
      threadId: params.threadId,
      senderId: session.user.id,
      body: result.data.body,
    },
    include: { sender: { select: { id: true, username: true } } },
  });

  // Fan out to SSE listeners
  broadcast(params.threadId, { type: "message", data: message });

  return NextResponse.json(message, { status: 201 });
}
