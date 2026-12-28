import { InputHTMLAttributes } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
}

/** Campo de formulário com rótulo. */
export function Field({ id, label, className = "", ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-neutral-300">
        {label}
      </label>
      <input
        id={id}
        {...props}
        className={`w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500 ${className}`}
      />
    </div>
  );
}
