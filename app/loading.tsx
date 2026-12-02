export default function Loading() {
  return <main aria-label="Loading workspace" aria-busy="true" className="mx-auto max-w-6xl animate-pulse px-6 py-20"><div className="mb-4 h-10 w-64 rounded bg-stone-200" /><div className="mb-12 h-4 w-80 max-w-full rounded bg-stone-200" /><div className="grid gap-5 sm:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-56 rounded-xl bg-stone-200/70" />)}</div><span className="sr-only">Loading your documents…</span></main>;
}
