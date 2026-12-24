"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SyncChannelButton({ channelId }: { channelId: string }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"ok" | "error" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  async function handleSync() {
    setLoading(true);
    setMessage(null);
    setStatus(null);
    try {
      const res = await fetch("/api/youtube/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "تعذرت المزامنة");
      } else {
        setStatus("ok");
        setMessage("تمت المزامنة (آخر 7 أيام)");
        router.refresh();
      }
    } catch {
      setStatus("error");
      setMessage("خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleSync}
        disabled={loading}
        className="min-h-[42px] px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 disabled:opacity-50 text-sm font-medium transition"
      >
        {loading ? "جارٍ المزامنة..." : "مزامنة الآن"}
      </button>
      {message && (
        <span
          className={`text-[11px] ${
            status === "error" ? "text-red-400" : "text-emerald-400"
          }`}
        >
          {message}
        </span>
      )}
    </div>
  );
}
