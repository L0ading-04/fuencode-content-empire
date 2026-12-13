export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-lg border border-line bg-coal-2 p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${active ? "bg-graphite-3 text-paper shadow-[inset_0_-2px_0_var(--color-teal)]" : "text-fog hover:text-paper"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
