import { useRef, useState } from "react";

export function ShowAllList<T>({
  items,
  visibleCount,
  expandedMaxHeight = 330,
  listClassName,
  itemLabel,
  renderItem,
  getKey,
}: {
  items: T[];
  visibleCount: number;
  expandedMaxHeight?: number;
  listClassName?: string;
  itemLabel?: string;
  renderItem: (item: T) => React.ReactNode;
  getKey: (item: T) => string | number;
}) {
  const [expanded, setExpanded] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const hasMore = items.length > visibleCount;
  const visibleItems = expanded ? items : items.slice(0, visibleCount);

  const collapse = () => {
    setExpanded(false);
    anchorRef.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div ref={anchorRef}>
      <div
        className={`${listClassName ?? ""} ${expanded ? "overflow-y-auto pr-1" : ""}`}
        style={expanded ? { maxHeight: expandedMaxHeight } : undefined}
      >
        {visibleItems.map((item) => (
          <div key={getKey(item)}>{renderItem(item)}</div>
        ))}
      </div>
      {hasMore && (
        <button
          type="button"
          onClick={() => (expanded ? collapse() : setExpanded(true))}
          className="mt-3 inline-flex items-center justify-center rounded-[999px] border border-[#2A2A2A] text-[#A1A1A1] text-[13px] font-[Proza_Libre] px-4 py-2 hover:border-[#E2E2E2] hover:text-white transition"
        >
          {expanded ? "Show less" : `Show all ${items.length}${itemLabel ? ` ${itemLabel}` : ""}`}
        </button>
      )}
    </div>
  );
}
