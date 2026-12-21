import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="no-underline" aria-label="Rightsize home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm">
          <Link href="/#how-it-works" className="hidden text-ink-2 no-underline hover:text-ink sm:inline">
            How it works
          </Link>
          <Link href="/#faq" className="hidden text-ink-2 no-underline hover:text-ink sm:inline">
            FAQ
          </Link>
          <Link
            href="/#calculator"
            className="rounded-md bg-accent px-3 py-1.5 font-medium text-white no-underline hover:bg-accent-hover"
          >
            Check my bill
          </Link>
        </nav>
      </div>
    </header>
  );
}
