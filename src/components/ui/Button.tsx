import type { ButtonHTMLAttributes } from "react";

type Variant = "gold" | "ghost" | "outline";

const styles: Record<Variant, string> = {
  gold: "bg-gold text-coal hover:bg-gold-2 font-semibold",
  ghost: "text-fog-2 hover:text-paper hover:bg-graphite-2",
  outline: "border border-line-strong text-paper hover:border-gold/60 hover:bg-graphite-2",
};

export function Button({ variant = "outline", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`}
    />
  );
}
