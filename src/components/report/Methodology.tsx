import { LATEST_PRICE_CHECK } from "@/data/models";
import { COMMITTED_DISCOUNT, ROUTING_SHARE } from "@/lib/engine";
import { TASK_LABELS, TASK_TYPES } from "@/lib/domain";
import { formatPercent } from "@/lib/format";
import { docUrl } from "@/lib/site";

/** Every assumption behind the numbers, so a reader can disagree with one of them instead of the whole report. */
export function Methodology() {
  return (
    <section aria-labelledby="method-heading" className="rounded-xl border border-line bg-surface p-5 text-sm">
      <h2 id="method-heading" className="text-lg font-semibold">
        How we calculated this
      </h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-2">
        <li>
          <span className="text-ink">Today&apos;s cost</span> is requests × tokens × the model&apos;s list price, including
          the caching your provider already applies automatically (OpenAI, Gemini, DeepSeek and others cache repeated
          prefixes without you asking).
        </li>
        <li>
          <span className="text-ink">Model downgrade</span> considers only current models rated at or above your quality
          level for the task (<a href={docUrl("MODEL_TIERS.md")}>tiers and their benchmark sources</a>). Previous-generation
          models are never recommended.
        </li>
        <li>
          <span className="text-ink">Routing</span> sends a share of easy requests to the provider&apos;s smallest suitable
          model:{" "}
          {TASK_TYPES.map((t) => `${TASK_LABELS[t].toLowerCase()} ${formatPercent(ROUTING_SHARE[t])}`).join(", ")}. That is
          about half of what a trained router achieved in published research (RouteLLM, 2024), because most teams
          start without one.
        </li>
        <li>
          <span className="text-ink">Prompt caching</span> is priced on the model you&apos;d use after the steps above, with
          its provider&apos;s cache prices, minimum prefix size and cache lifetime. The hit rate is estimated from how
          often requests arrive within the cache lifetime, so sparse traffic gets little credit.
        </li>
        <li>
          <span className="text-ink">Batch / off-peak</span> applies the provider&apos;s deferred price to the share of
          requests that can wait up to 24 hours.
        </li>
        <li>
          <span className="text-ink">Meterline</span> is a flat {COMMITTED_DISCOUNT * 100}% committed-capacity discount on
          the final list price, shown separately from the savings you can make yourself.
        </li>
      </ol>
      <p className="mt-3 text-ink-2">
        Each lever is kept only if it lowers the bill, and each is priced on what&apos;s left after the one before, so the
        savings add up exactly. Prices last checked {LATEST_PRICE_CHECK}:{" "}
        <a href={docUrl("PRICING_SOURCES.md")}>every price and its official source</a>.
      </p>
    </section>
  );
}
