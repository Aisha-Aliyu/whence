/** Our own icons, from design/icons.svg. Decorative: the label sits next to it. */
export function Icon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true" focusable="false">
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}

/** The mark: two brackets around a dot, a citation around its source. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M12 7H8v18h4M20 7h4v18h-4" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle className="logo-dot" cx="16" cy="16" r="3" />
    </svg>
  );
}
