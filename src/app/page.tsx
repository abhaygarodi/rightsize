import { LATEST_PRICE_CHECK, MODELS } from "@/data/models";
import { Calculator } from "@/components/calculator/Calculator";
import { COMMITTED_DISCOUNT } from "@/lib/engine";
import { PROVIDERS } from "@/lib/domain";
import { docUrl } from "@/lib/site";

const STEPS = [
  {
    title: "Describe your workload",
    body: "In plain English, or line by line: the model, requests per month, prompt and response sizes, the task, and how good the answers must be.",
  },
  {
    title: "We price it, lever by lever",
    body: "Published per-token prices, quality tiers per task from public benchmarks, and each provider's real cache and batch rates.",
  },
  {
    title: "Get a report you can share",
    body: "What you spend today, what you could spend, and exactly which change saves what. One link, no signup.",
  },
];

const LEVERS = [
  ["Downgrade", "First, because the model sets the price every other lever is applied to. Only models rated at your quality level for the task are considered."],
  ["Routing", "Send a share of easy requests to the provider's small model and keep the rest on the main one. Shares are deliberately conservative."],
  ["Caching", "Priced on the model you'd actually use after the steps above, with each provider's real cache rates and minimums. Providers that cache automatically get no extra credit."],
  ["Batch", "Requests that can wait up to 24 hours move to batch or off-peak pricing, on whatever is left."],
  ["Meterline", `Shown separately, never mixed into your own savings: a flat ${COMMITTED_DISCOUNT * 100}% committed-capacity discount on the final list price.`],
] as const;

const FAQ = [
  {
    q: "Is my data stored?",
    a: "The workload you calculate (models, volumes, token sizes, and the line names you type) is saved so your report has a link. Your email is stored only if you give it, in a separate table that the public report never reads. Text you type in the plain-English box is sent to Google Gemini to be read and is not stored by us; on Gemini's free tier Google may use it to improve its products, so don't paste anything confidential. IP addresses are hashed before they are used for rate limiting.",
  },
  {
    q: "How accurate is this?",
    a: `Prices are list prices copied from each provider's official pricing page, last checked ${LATEST_PRICE_CHECK}, and every cost is plain arithmetic on your numbers, so the result is as accurate as your request counts and token sizes. Quality tiers come from public benchmarks and are a shortlist, not a guarantee: test a recommended model on your own prompts before switching. Caching savings depend on a hit rate we estimate from your request volume.`,
  },
  {
    q: "Why trust a calculator made by a company that sells LLM capacity?",
    a: "Because you can check it. The code and every price source are public, Meterline's discount is shown as a separate line and never counted in the savings you can make yourself, and if your setup is already efficient the report says so instead of inventing savings.",
  },
  {
    q: "Which models are covered?",
    a: `${MODELS.length} models from ${PROVIDERS.length} providers: OpenAI, Anthropic, Google Gemini, Mistral and DeepSeek, plus open-weight models (gpt-oss, Kimi, DeepSeek, Qwen) on Groq and Together AI. For each provider: its flagship, mid-tier and smallest current model, and recent previous models you might still be running.`,
  },
  {
    q: "Do I need an account?",
    a: "No. The tool is free and works without signing up. You can leave your email after you've seen your report if you want a copy, a call with Meterline, or a note when prices drop for your models.",
  },
];

export default function Home() {
  return (
    <>
      <section className="bg-gradient-to-br from-[var(--hero-from)] to-[var(--hero-to)] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">Find out what your LLM bill should be</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">
            Describe your LLM workload in plain English. See which cheaper models meet your quality bar, which pricing
            levers you&apos;re missing, and what you&apos;d save.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#calculator"
              className="rounded-md bg-white px-5 py-3 font-semibold text-[#0f2847] no-underline hover:bg-white/90"
            >
              Check my LLM bill
            </a>
            <p className="text-sm text-white/80">Free, no signup, about two minutes.</p>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/85">
            <li>{MODELS.length} models from {PROVIDERS.length} providers</li>
            <li>Every price linked to its official page</li>
            <li>Open-source math, no AI in the numbers</li>
          </ul>
        </div>
      </section>

      <section id="calculator" aria-label="Calculator" className="mx-auto max-w-4xl scroll-mt-4 px-4 py-10 sm:px-6">
        <Calculator />
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-line bg-surface p-5">
              <p className="text-sm font-medium text-ink-2">Step {i + 1}</p>
              <h3 className="mt-1 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-10 text-lg font-semibold">The order we apply savings in, and why</h3>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Savings interact, so each lever is priced on what&apos;s left after the one before. That way nothing is counted
          twice: caching a model we just told you to replace would be a fake saving.
        </p>
        <ol className="mt-4 space-y-3">
          {LEVERS.map(([name, why], i) => (
            <li key={name} className="flex gap-4 rounded-lg border border-line bg-surface p-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-link">
                {i + 1}
              </span>
              <p className="text-sm">
                <span className="font-semibold">{name}.</span> <span className="text-ink-2">{why}</span>
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-2">
          Sources: <a href={docUrl("PRICING_SOURCES.md")}>every price and its official page</a> ·{" "}
          <a href={docUrl("MODEL_TIERS.md")}>quality tiers and the benchmarks behind them</a>
        </p>
      </section>

      <section id="faq" className="mx-auto max-w-4xl scroll-mt-4 px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
        <div className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span aria-hidden="true" className="text-ink-2 transition-transform group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
