export default function Loading() {
  return <main aria-label="Loading document" aria-busy="true" className="animate-pulse p-6"><div className="mb-8 h-12 rounded bg-stone-200" /><div className="mx-auto h-[75vh] max-w-3xl rounded bg-white p-12"><div className="mb-8 h-8 w-2/3 rounded bg-stone-100" />{[1, 2, 3, 4, 5].map((item) => <div key={item} className="my-4 h-4 rounded bg-stone-100" />)}</div><span className="sr-only">Loading document…</span></main>;
}
