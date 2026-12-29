import { forwardRef, type CSSProperties, type ReactNode } from "react";

export const Card = forwardRef<
  HTMLDivElement,
  { children: ReactNode; className?: string; style?: CSSProperties }
>(function Card({ children, className = "", style }, ref) {
  return (
    <div
      ref={ref}
      style={style}
      className={`rounded-[1.25rem] border border-ink-100 bg-surface p-6  shadow-ink-900/5 ${className}`}
    >
      {children}
    </div>
  );
});
