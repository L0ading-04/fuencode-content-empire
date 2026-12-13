import type { ButtonHTMLAttributes } from "react";

type Variant = "gold" | "ghost" | "outline";

const styles: Record<Variant, string> = {
  gold: "bg-gradient-to-b from-gold-2 to-gold text-coal font-semibold shadow-[0_8px_24px_-10px_rgb(201_164_92/0.7)] hover:brightness-110",
  ghost: "text-fog-2 hover:text-paper hover:bg-white/[0.06]",
  outline: "border border-white/12 bg-white/[0.04] text-paper backdrop-blur-md hover:border-gold/60 hover:bg-white/[0.08]",
};

export function Button({ variant = "outline", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`}
    />
  );
}
