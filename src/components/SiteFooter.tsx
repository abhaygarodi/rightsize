import { LATEST_PRICE_CHECK } from "@/data/models";
import { docUrl, REPO_URL } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-ink-2 sm:grid-cols-2 sm:px-6">
        <div className="space-y-2">
          <p>
            Prices from each provider&apos;s official pricing page, checked {LATEST_PRICE_CHECK}. Every number is
            calculated by open-source code, not by an AI.
          </p>
          <p>
            Rightsize is a free tool by Meterline. Meterline is a fictional company created for a hiring assignment.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 sm:justify-end">
          <li><a href={docUrl("PRICING_SOURCES.md")}>Pricing sources</a></li>
          <li><a href={docUrl("MODEL_TIERS.md")}>Model tiers</a></li>
          <li><a href={docUrl("PROMPTS.md")}>AI prompts</a></li>
          <li><a href={REPO_URL}>Source code</a></li>
        </ul>
      </div>
    </footer>
  );
}
