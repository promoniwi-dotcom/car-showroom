export function CarCardSkeleton() {
  return (
    <div className="rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] overflow-hidden animate-pulse">
      <div className="aspect-[16/10] bg-[#141416]" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-24 bg-[#2A2A2E] rounded" />
        <div className="h-5 w-3/4 bg-[#2A2A2E] rounded" />
        <div className="h-6 w-1/2 bg-[#2A2A2E] rounded" />
        <div className="h-3 w-full bg-[#2A2A2E] rounded" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 6 }: { cols?: number }) {
  return (
    <tr className="border-b border-[#2A2A2E] animate-pulse">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="px-4 py-4">
          <div className="h-4 bg-[#2A2A2E] rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}
