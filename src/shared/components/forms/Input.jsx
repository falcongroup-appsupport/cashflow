import { forwardRef } from "react";
import { cn } from "../../utils/cn";
import { FieldLabel } from "./FieldLabel";
import { FieldError } from "./FieldError";

export const Input = forwardRef(function Input(
  {
    label,
    error,
    required,
    id,
    type = "text",
    className,
    containerClassName,
    prefix,
    suffix,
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
        {prefix && (
          <div className="absolute left-3 flex items-center pointer-events-none text-stone-400 text-xs font-semibold">
            {prefix}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={cn(
            "w-full h-9 rounded-md border border-[#E6E4DD] bg-white px-3 text-sm text-stone-800 placeholder-stone-400 shadow-2xs transition-colors",
            "focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35]",
            "disabled:bg-stone-100 disabled:text-stone-400 disabled:cursor-not-allowed",
            error && "border-red-300 focus:border-[#DC2626] focus:ring-[#DC2626]",
            prefix && "pl-11",
            suffix && "pr-9",
            className
          )}
          {...props}
        />
        {suffix && (
          <div className="absolute right-3 flex items-center pointer-events-none text-stone-400 text-xs">
            {suffix}
          </div>
        )}
      </div>
      <FieldError error={error} />
    </div>
  );
});
