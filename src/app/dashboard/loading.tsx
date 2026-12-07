export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded bg-line" />
          <div className="h-4 w-80 max-w-full rounded bg-line/70" />
        </div>
        <div className="h-10 w-36 rounded-[12px] bg-line" />
      </div>

      {/* Kartu Statistik Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[20px] bg-surface border border-line p-4 space-y-2"
          >
            <div className="h-3 w-24 rounded bg-line" />
            <div className="h-8 w-14 rounded bg-line" />
          </div>
        ))}
      </div>

      {/* Daftar Listing Skeleton */}
      <div className="bg-surface border border-line rounded-[20px] p-5 space-y-4">
        <div className="h-6 w-36 rounded bg-line" />
        <div className="divide-y divide-line">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="py-4 flex flex-col sm:flex-row gap-4">
              <div className="w-full sm:w-28 aspect-[4/3] rounded-[12px] bg-line/70 shrink-0" />
              <div className="flex-1 space-y-2.5 w-full">
                <div className="flex gap-2">
                  <div className="h-5 w-16 rounded-full bg-line" />
                  <div className="h-5 w-32 rounded bg-line/70" />
                </div>
                <div className="h-5 w-2/3 rounded bg-line" />
                <div className="h-5 w-32 rounded bg-line" />
                <div className="flex gap-2 pt-1">
                  <div className="h-7 w-16 rounded-[10px] bg-line/70" />
                  <div className="h-7 w-16 rounded-[10px] bg-line/70" />
                  <div className="h-7 w-28 rounded-[10px] bg-line/70" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
