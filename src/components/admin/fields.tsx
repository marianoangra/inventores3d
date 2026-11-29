// Campos dos formulários da sala de vendas (sem estado: valem dentro de qualquer ActionForm).
const box = "h-11 w-full rounded-xl border border-lab-line bg-lab-card px-3 text-[15px] text-lab-text outline-none focus:border-brand placeholder:text-lab-muted/60";
const lbl = "mb-1.5 block text-[13px] font-medium text-lab-muted";

type Base = { label: string; name: string; hint?: string; className?: string };

export function Field({ label, name, hint, className = "", defaultValue, placeholder, required, inputMode, type = "text", list }: Base & { defaultValue?: string | number | null; placeholder?: string; required?: boolean; inputMode?: "decimal" | "numeric" | "text"; type?: "text" | "date"; list?: string }) {
  const v = defaultValue === null || defaultValue === undefined ? "" : typeof defaultValue === "number" ? String(defaultValue).replace(".", ",") : defaultValue;
  return (
    <label className={`block ${className}`}>
      <span className={lbl}>{label}</span>
      <input name={name} type={type} defaultValue={v} placeholder={placeholder} required={required} inputMode={inputMode} list={list} autoComplete="off" className={box} />
      {hint && <span className="mt-1 block text-xs text-lab-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, hint, className = "", defaultValue, options }: Base & { defaultValue?: string; options: [value: string, label: string][] }) {
  return (
    <label className={`block ${className}`}>
      <span className={lbl}>{label}</span>
      <select name={name} defaultValue={defaultValue} className={box}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      {hint && <span className="mt-1 block text-xs text-lab-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, name, hint, className = "", defaultValue, placeholder, rows = 2 }: Base & { defaultValue?: string | null; placeholder?: string; rows?: number }) {
  return (
    <label className={`block ${className}`}>
      <span className={lbl}>{label}</span>
      <textarea name={name} defaultValue={defaultValue ?? ""} placeholder={placeholder} rows={rows} className={`${box} h-auto py-2.5`} />
      {hint && <span className="mt-1 block text-xs text-lab-muted">{hint}</span>}
    </label>
  );
}

export const card = "rounded-3xl border border-lab-line bg-lab-card p-5 sm:p-6";
export const int = (n: number) => n.toLocaleString("pt-BR");
export const dec = (n: number, digits = 1) => n.toLocaleString("pt-BR", { maximumFractionDigits: digits });
