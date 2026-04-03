"use client";

import { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";

interface Message {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; username: string };
}

interface MessageThreadProps {
  threadId: string;
  listingId: string;
  initialMessages: Message[];
  currentUserId: string;
}

export default function MessageThread({
  threadId,
  listingId,
  initialMessages,
  currentUserId,
}: MessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // SSE for live messages
  useEffect(() => {
    const es = new EventSource(`/api/sse/${threadId}`);

    es.onmessage = (e) => {
      const event = JSON.parse(e.data);
      if (event.type === "message") {
        setMessages((prev) => {
          // Avoid duplicates (in case the sender already appended optimistically)
          if (prev.find((m) => m.id === event.data.id)) return prev;
          return [...prev, event.data];
        });
      }
    };

    return () => es.close();
  }, [threadId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setError(null);
    setSending(true);

    const res = await fetch(
      `/api/listings/${listingId}/threads/${threadId}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim() }),
      }
    );

    setSending(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to send message.");
      return;
    }

    const msg: Message = await res.json();
    setMessages((prev) => (prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]));
    setBody("");
  }

  return (
    <div className="flex flex-col h-[60vh] min-h-[400px]">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-8">
            No messages yet. Say hello!
          </p>
        )}
        {messages.map((msg) => {
          const isOwn = msg.sender.id === currentUserId;
          return (
            <div
              key={msg.id}
              className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[75%] ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
                <span className="text-xs text-gray-400 mb-1 px-1">
                  {isOwn ? "You" : `@${msg.sender.username}`} &middot;{" "}
                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                </span>
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm ${
                    isOwn
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {error && (
        <p className="text-xs text-red-600 mt-2 mb-1">{error}</p>
      )}
      <form onSubmit={sendMessage} className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
        <input
          type="text"
          className="input flex-1"
          placeholder="Type a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={sending}
        />
        <button type="submit" disabled={sending || !body.trim()} className="btn-primary">
          Send
        </button>
      </form>
    </div>
  );
}
