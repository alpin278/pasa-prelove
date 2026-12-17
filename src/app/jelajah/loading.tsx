export default function JelajahLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse">
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Sidebar Filter Skeleton */}
        <aside className="w-full md:w-72 shrink-0 md:sticky md:top-20 md:self-start md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto bg-surface border border-line rounded-[20px] p-5 space-y-4">
          <div className="h-6 w-36 rounded bg-line" />
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="h-3 w-24 rounded bg-line" />
              <div className="h-10 w-full rounded-[12px] bg-line/70" />
            </div>
          ))}
          <div className="h-10 w-full rounded-[12px] bg-line" />
        </aside>

        {/* Grid Hasil Skeleton */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="h-4 w-48 rounded bg-line" />
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-surface border border-line rounded-[16px] overflow-hidden"
              >
                <div className="aspect-[4/3] bg-line/70" />
                <div className="p-3.5 space-y-2">
                  <div className="h-5 w-28 rounded bg-line" />
                  <div className="h-4 w-full rounded bg-line" />
                  <div className="h-4 w-3/4 rounded bg-line" />
                  <div className="flex justify-between pt-1">
                    <div className="h-3 w-20 rounded bg-line" />
                    <div className="h-3 w-14 rounded bg-line" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
