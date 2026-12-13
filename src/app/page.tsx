export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-8">
      <main className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-10 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-900">
          Phase 2 scaffold
        </p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">SponsorHub</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sponsorship Management &amp; Fulfillment Analytics
        </p>
        <div className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-900">Environment status</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Next.js + TypeScript + Tailwind CSS scaffolded (App Router,{" "}
              <code className="rounded bg-slate-200 px-1">src/</code>)
            </li>
            <li>Prisma 6 + PostgreSQL 17 connected via Docker Compose</li>
            <li>Initial migration applied with CHECK constraints</li>
            <li>Non-destructive synthetic seed data loaded (fictional)</li>
          </ul>
        </div>
        <p className="mt-6 text-sm">
          Health check:{" "}
          <a
            className="font-medium text-blue-700 underline underline-offset-4"
            href="/api/health"
          >
            /api/health
          </a>
        </p>
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Demo data notice:</strong> this application and its database
          contain entirely synthetic, fictional sample data created for
          demonstration purposes. Any resemblance to real organizations is
          coincidental.
        </p>
      </main>
    </div>
  );
}
