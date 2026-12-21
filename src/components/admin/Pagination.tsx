export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="flex items-center justify-between gap-3 pt-5 text-[13px] font-[Proza_Libre] text-[#8f8f8f]">
      <span>
        {start}-{end} of {total}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-[999px] border border-[#2A2A2A] px-4 py-1.5 hover:border-[#E2E2E2] hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#2A2A2A] disabled:hover:text-[#8f8f8f]"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-[999px] border border-[#2A2A2A] px-4 py-1.5 hover:border-[#E2E2E2] hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#2A2A2A] disabled:hover:text-[#8f8f8f]"
        >
          Next
        </button>
      </div>
    </div>
  );
}
