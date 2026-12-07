export default function AdminLoading() {
  return (
    <div className="space-y-5 md:space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-60 rounded bg-line" />
          <div className="h-4 w-80 max-w-full rounded bg-line/70" />
        </div>
        <div className="h-9 w-40 rounded-[12px] bg-line" />
      </div>

      {/* 6 Stat Cards Skeleton: 2 cols mobile, 3 tablet, 6 desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[18px] bg-surface border border-line p-3.5 space-y-2"
          >
            <div className="h-3 w-20 rounded bg-line" />
            <div className="h-7 w-12 rounded bg-line" />
          </div>
        ))}
      </div>

      {/* Tab Bar Skeleton */}
      <div className="bg-surface border border-line rounded-[18px] p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-[42px] rounded-[13px] bg-line/60" />
        ))}
      </div>

      {/* Active Tab Panel Skeleton */}
      <section className="bg-surface border border-line rounded-[20px] p-4 sm:p-5 space-y-4">
        <div className="h-6 w-44 rounded bg-line" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-[12px] bg-line/60" />
          ))}
        </div>
        <div className="space-y-3 pt-2 border-t border-line">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 w-full rounded-[14px] bg-line/50"
            />
          ))}
        </div>
      </section>
    </div>
  );
}
