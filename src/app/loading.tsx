export default function BerandaLoading() {
  return (
    <div className="animate-pulse">
      {/* Hero Skeleton */}
      <section className="max-w-6xl mx-auto px-4 pt-8 pb-6">
        <div className="rounded-[24px] bg-line/70 p-6 sm:p-10 space-y-5">
          <div className="space-y-3 max-w-2xl">
            <div className="h-3 w-48 rounded bg-surface/60" />
            <div className="h-9 w-3/4 rounded-[10px] bg-surface/60" />
            <div className="h-4 w-full rounded bg-surface/60" />
          </div>
          <div className="h-14 max-w-3xl rounded-[16px] bg-surface" />
        </div>
      </section>

      {/* Kategori Skeleton */}
      <section className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="h-6 w-28 rounded bg-line" />
          <div className="h-4 w-20 rounded bg-line" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 p-3.5 rounded-[16px] bg-surface border border-line"
            >
              <div className="w-10 h-10 rounded-[12px] bg-line shrink-0" />
              <div className="h-4 w-24 rounded bg-line" />
            </div>
          ))}
        </div>
      </section>

      {/* Listing Grid Skeleton */}
      <section className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="h-6 w-56 rounded bg-line" />
          <div className="h-4 w-24 rounded bg-line" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-surface border border-line rounded-[16px] overflow-hidden"
            >
              <div className="aspect-[4/3] bg-line/70" />
              <div className="p-3.5 space-y-2">
                <div className="h-5 w-28 rounded bg-line" />
                <div className="h-4 w-full rounded bg-line" />
                <div className="h-4 w-2/3 rounded bg-line" />
                <div className="flex justify-between pt-1">
                  <div className="h-3 w-20 rounded bg-line" />
                  <div className="h-3 w-12 rounded bg-line" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
