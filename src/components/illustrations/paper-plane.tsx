/** Máy bay gấp từ giấy nháp, kéo theo một vệt đứt nét. */
export function PaperPlane({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 176 56" fill="none" className={className}>
      <path
        d="M4 40C30 52 58 50 78 38S108 24 122 28"
        stroke="var(--vnudocs-iris)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 8"
      />
      <path d="M172 8 118 22l18 10z" fill="var(--color-background-card)" />
      <path d="M172 8 136 32l2 16z" fill="var(--vnudocs-iris)" />
      <path d="m172 8-34 40 10-11z" fill="var(--vnudocs-iris-soft)" />
      <path d="M172 8 146 34l14 8z" fill="var(--vnudocs-lilac)" />
    </svg>
  );
}
