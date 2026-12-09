/** Squelette affiché instantanément pendant le chargement d'une page de l'Admin. */
export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Chargement…</span>
      <div className="space-y-2">
        <div className="skeleton h-8 w-64 max-w-full rounded-lg" />
        <div className="skeleton h-4 w-96 max-w-full rounded" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28 rounded-xl" />
        ))}
      </div>
      <div className="skeleton h-72 rounded-xl" />
    </div>
  )
}
