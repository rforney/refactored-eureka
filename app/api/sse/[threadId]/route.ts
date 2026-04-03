import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { addClient, removeClient } from "@/app/lib/sseClients";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { threadId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const thread = await prisma.messageThread.findUnique({
    where: { id: params.threadId },
    include: { listing: true },
  });

  if (!thread) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isParticipant =
    thread.initiatorId === session.user.id ||
    thread.listing.userId === session.user.id;

  if (!isParticipant) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { threadId } = params;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      // Send a comment to keep the connection alive immediately
      const keepalive = new TextEncoder().encode(": connected\n\n");
      controller.enqueue(keepalive);

      addClient(threadId, controller);

      // Keepalive ping every 25 seconds
      const timer = setInterval(() => {
        try {
          controller.enqueue(new TextEncoder().encode(": ping\n\n"));
        } catch {
          clearInterval(timer);
        }
      }, 25000);

      // Cleanup when client disconnects
      _req.signal.addEventListener("abort", () => {
        clearInterval(timer);
        removeClient(threadId, controller);
        try { controller.close(); } catch { /* already closed */ }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
