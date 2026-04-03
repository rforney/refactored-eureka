// In-memory SSE fan-out for real-time message delivery.
// Maps threadId -> Set of ReadableStreamDefaultController instances.
// When a message is posted, we look up all open SSE connections for that thread and push the event.

type SSEController = ReadableStreamDefaultController<Uint8Array>;

const clients = new Map<string, Set<SSEController>>();

export function addClient(threadId: string, controller: SSEController) {
  if (!clients.has(threadId)) {
    clients.set(threadId, new Set());
  }
  clients.get(threadId)!.add(controller);
}

export function removeClient(threadId: string, controller: SSEController) {
  clients.get(threadId)?.delete(controller);
  if (clients.get(threadId)?.size === 0) {
    clients.delete(threadId);
  }
}

export function broadcast(threadId: string, data: object) {
  const threadClients = clients.get(threadId);
  if (!threadClients) return;

  const payload = `data: ${JSON.stringify(data)}\n\n`;
  const encoded = new TextEncoder().encode(payload);

  for (const controller of threadClients) {
    try {
      controller.enqueue(encoded);
    } catch {
      // Client disconnected; clean up
      threadClients.delete(controller);
    }
  }
}
