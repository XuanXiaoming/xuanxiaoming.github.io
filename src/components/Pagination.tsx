"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "./Icons";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  label?: string;
}

export default function Pagination({ page, totalPages, onChange, label = "文章分页" }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label={label}>
      <button
        type="button"
        className="page-btn page-arrow"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        <ArrowLeftIcon />
        <span>上一页</span>
      </button>
      <div className="page-numbers">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="page-btn page-num"
            aria-current={n === page ? "page" : undefined}
            aria-label={`第 ${n} 页`}
            onClick={() => onChange(n)}
          >
            {String(n).padStart(2, "0")}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="page-btn page-arrow"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
      >
        <span>下一页</span>
        <ArrowRightIcon />
      </button>
    </nav>
  );
}
