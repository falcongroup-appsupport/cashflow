import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/Button";

export function Pagination({
  currentPage = 0,
  totalPages = 1,
  totalElements = 0,
  pageSize = 20,
  onPageChange,
}) {
  if (totalElements <= 0 && totalPages <= 1) return null;

  const startRecord = currentPage * pageSize + 1;
  const endRecord = Math.min((currentPage + 1) * pageSize, totalElements || (currentPage + 1) * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E6E4DD] bg-white text-xs text-stone-600">
      <div>
        {totalElements > 0 ? (
          <span>
            Showing <strong className="font-semibold text-stone-900 tabular-nums">{startRecord}</strong> to{" "}
            <strong className="font-semibold text-stone-900 tabular-nums">{endRecord}</strong> of{" "}
            <strong className="font-semibold text-stone-900 tabular-nums">{totalElements}</strong> records
          </span>
        ) : (
          <span>
            Page <strong className="font-semibold text-stone-900 tabular-nums">{currentPage + 1}</strong> of{" "}
            <strong className="font-semibold text-stone-900 tabular-nums">{totalPages}</strong>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage <= 0}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-7 px-2"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-1" />
          Previous
        </Button>
        <span className="px-2 text-stone-500 font-medium tabular-nums">
          {currentPage + 1} / {Math.max(1, totalPages)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage >= totalPages - 1}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-7 px-2"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
}
