export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
    >
      <rect x="3" y="3" width="58" height="58" stroke="#141414" strokeWidth="3" />
      <path
        d="M18 46V18h10.5c7.4 0 12 3.8 12 9.6 0 4.2-2.4 7.2-6.4 8.5L46 46h-9.2l-9.3-9.2H26V46H18Zm8-16.2h4.2c2.8 0 4.4-1.3 4.4-3.4s-1.6-3.3-4.4-3.3H26v6.7Z"
        fill="#141414"
      />
      <circle cx="50" cy="14" r="3.2" fill="#e23b2f" />
      <circle cx="14" cy="50" r="2.4" fill="#1f5c57" />
    </svg>
  );
}
