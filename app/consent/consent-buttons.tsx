"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConsentButtons({ code }: { code: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function answer(accept: boolean) {
    setBusy(true);
    const response = await fetch("/api/auth/oauth2/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accept, consent_code: code }),
    });
    if (!accept) return window.location.assign("/");

    const data = await response.json().catch(() => ({}));
    if (response.ok && data.redirectURI) return window.location.assign(data.redirectURI);

    setError("Could not approve. Start again from the app you were connecting.");
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <Button disabled={busy} onClick={() => answer(true)} className="flex-1">Allow</Button>
        <Button disabled={busy} onClick={() => answer(false)} variant="outline" className="flex-1">Cancel</Button>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
