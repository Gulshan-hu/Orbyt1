export function SelectChevron({ className = "" }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#8f8f8f"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`select-chevron-icon absolute top-1/2 right-4 -translate-y-1/2 pointer-events-none transition-transform duration-150 ${className}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
