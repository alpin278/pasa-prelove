export default function KosListLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-5 md:py-8 space-y-5 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded bg-line" />
          <div className="h-4 w-44 rounded bg-line/70" />
        </div>
        <div className="h-10 w-40 rounded-[12px] bg-line/80" />
      </div>

      <div className="rounded-[20px] bg-surface border border-line p-4 md:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-line/70" />
              <div className="h-10 w-full rounded-[12px] bg-line/60" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-2 border-t border-line/70">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-7 w-24 rounded-full bg-line/60" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[16px] bg-surface border border-line overflow-hidden"
          >
            <div className="aspect-[4/3] bg-line/60" />
            <div className="p-3 space-y-2">
              <div className="h-5 w-28 rounded bg-line" />
              <div className="h-4 w-full rounded bg-line/70" />
              <div className="h-3 w-2/3 rounded bg-line/60" />
              <div className="flex gap-1.5 pt-1">
                <div className="h-5 w-14 rounded-full bg-line/60" />
                <div className="h-5 w-14 rounded-full bg-line/60" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
