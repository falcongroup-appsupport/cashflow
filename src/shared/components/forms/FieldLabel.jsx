import { cn } from "../../utils/cn";

export function FieldLabel({ children, required, htmlFor, className }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5", className)}
    >
      {children}
      {required && <span className="text-[#DC2626] ml-1">*</span>}
    </label>
  );
}
