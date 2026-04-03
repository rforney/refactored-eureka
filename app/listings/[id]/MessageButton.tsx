"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MessageButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setLoading(true);

    const res = await fetch(`/api/listings/${listingId}/threads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to start conversation.");
      return;
    }

    const thread = await res.json();
    router.push(`/messages/${thread.id}`);
  }

  return (
    <div className="card">
      <p className="text-gray-600 mb-3 text-sm">
        Ready to swap? Send a message to start the conversation.
      </p>
      {error && (
        <p className="text-sm text-red-600 mb-3">{error}</p>
      )}
      <button onClick={handleClick} disabled={loading} className="btn-primary">
        {loading ? "Starting conversation…" : "Message this passenger"}
      </button>
    </div>
  );
}
