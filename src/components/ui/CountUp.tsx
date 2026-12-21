// A number that counts up from 0 when it first appears, in pure CSS
// (an animated custom property shown through a CSS counter). Screen readers
// get the real number; browsers without support just show the number.

export function CountUp({
  value,
  duration = 900,
  delay = 250,
  className = "",
}: {
  value: number;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span
        aria-hidden="true"
        className="ms-count"
        style={{ "--to": Math.max(0, Math.round(value)), "--dur": `${duration}ms`, "--delay": `${delay}ms` } as React.CSSProperties}
      />
    </span>
  );
}
