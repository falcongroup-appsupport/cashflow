import { forwardRef } from "react";
import { cn } from "../../utils/cn";
import { FieldLabel } from "./FieldLabel";
import { FieldError } from "./FieldError";

export const CurrencyInput = forwardRef(function CurrencyInput(
  {
    label,
    error,
    required,
    id,
    currency = "AED",
    className,
    containerClassName,
    ...props
  },
  ref
) {
  const inputId = id || props.name;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
      )}
      <div className="relative flex items-center">
        <span className="absolute left-3 text-xs font-semibold text-stone-500 pointer-events-none select-none">
          {currency}
        </span>
        <input
          ref={ref}
          id={inputId}
          type="number"
          step="0.01"
          className={cn(
            "w-full h-9 rounded-md border border-[#E6E4DD] bg-white pl-12 pr-3 text-sm text-right tabular-nums text-stone-800 placeholder-stone-400 shadow-2xs transition-colors",
            "focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35]",
            "disabled:bg-stone-100 disabled:text-stone-400 disabled:cursor-not-allowed",
            error && "border-red-300 focus:border-[#DC2626] focus:ring-[#DC2626]",
            className
          )}
          {...props}
        />
      </div>
      <FieldError error={error} />
    </div>
  );
});
