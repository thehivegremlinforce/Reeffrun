/** Line icons for the four growth forms. Original shapes, not Apple artwork. */
export function FormIcon({ id }: { id: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (id === "branching") {
    return (
      <svg className="form-icon" viewBox="0 0 48 48" aria-hidden="true">
        <path {...common} d="M24 44 V22" />
        <path {...common} d="M24 32 L12 18" />
        <path {...common} d="M24 28 L36 16" />
        <path {...common} d="M12 18 L8 10 M12 18 L16 8" />
        <path {...common} d="M36 16 L32 8 M36 16 L42 10" />
        <path {...common} d="M24 22 L20 12 M24 22 L28 10" />
      </svg>
    );
  }
  if (id === "plating") {
    return (
      <svg className="form-icon" viewBox="0 0 48 48" aria-hidden="true">
        <path {...common} d="M8 16 H40" />
        <path {...common} d="M12 26 H36" />
        <path {...common} d="M16 36 H32" />
        <path {...common} d="M24 16 V36" />
      </svg>
    );
  }
  if (id === "mounding") {
    return (
      <svg className="form-icon" viewBox="0 0 48 48" aria-hidden="true">
        <path {...common} d="M6 34 C10 16 38 16 42 34" />
        <path {...common} d="M10 34 H38" />
      </svg>
    );
  }
  return (
    <svg className="form-icon" viewBox="0 0 48 48" aria-hidden="true">
      <path {...common} d="M10 34 C14 20 20 18 24 24 C28 18 34 20 38 34" />
      <path {...common} d="M24 24 V14 L30 10" />
      <circle {...common} cx="16" cy="30" r="3" />
    </svg>
  );
}
