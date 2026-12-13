export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-all ${active ? "bg-white/[0.1] text-paper shadow-[inset_0_-2px_0_var(--color-teal),0_4px_12px_-6px_rgb(0_0_0/0.6)]" : "text-fog hover:text-paper"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
