"use client";

import { useState, useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** The growth loop: one tap to copy or post the report, with the savings in the text and the preview image. */
export function ShareBar({ path, text }: { path: string; text: string }) {
  const [copied, setCopied] = useState(false);
  // The origin is only known in the browser; the server renders the relative path and React swaps it after hydration.
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const url = `${origin}${path}`;
  const enc = encodeURIComponent;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  const button = "rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink no-underline hover:bg-surface-2";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} className={button}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a className={button} href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        Post on X
      </a>
      <a className={button} href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        Share on LinkedIn
      </a>
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </span>
    </div>
  );
}
