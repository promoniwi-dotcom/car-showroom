interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2 mt-10">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="px-3.5 py-2 rounded-xl border border-[#2A2A2E] bg-[#141416] text-sm text-[#F5F2EA] hover:border-[#C9A24B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
      >
        Previous
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`w-10 h-10 rounded-xl text-sm font-semibold tabular-nums transition-colors ${
            p === page
              ? 'bg-[#C9A24B] text-[#0B0B0C]'
              : 'bg-[#141416] border border-[#2A2A2E] text-[#F5F2EA] hover:border-[#C9A24B]'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="px-3.5 py-2 rounded-xl border border-[#2A2A2E] bg-[#141416] text-sm text-[#F5F2EA] hover:border-[#C9A24B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
      >
        Next
      </button>
    </nav>
  );
}
