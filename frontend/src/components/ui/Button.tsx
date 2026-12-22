import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  const styles = {
    primary: "bg-white text-black hover:bg-neutral-200 font-medium",
    secondary:
      "bg-[#0A0A0A] text-neutral-200 border border-neutral-800 hover:border-neutral-600",
    danger:
      "bg-red-950/50 text-red-400 border border-red-900 hover:bg-red-950",
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm transition cursor-pointer disabled:opacity-50 ${styles[variant]} ${className}`}
    />
  );
}