import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="text-3xl font-semibold">Report not found</h1>
      <p className="mt-3 text-ink-2">The link may be mistyped, or the report used a model we no longer list.</p>
      <Link href="/#calculator" className="mt-6 inline-block rounded-md bg-accent px-5 py-2.5 font-semibold text-white no-underline hover:bg-accent-hover">
        Create a new report
      </Link>
    </div>
  );
}
