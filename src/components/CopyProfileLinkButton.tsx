"use client";

import { useState } from "react";

export function CopyProfileLinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin tautan profil publik:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
    >
      <i className={`bi ${copied ? "bi-check-lg" : "bi-link-45deg"}`} aria-hidden="true" />
      {copied ? "Tautan Tersalin" : "Salin Tautan Profil"}
    </button>
  );
}
