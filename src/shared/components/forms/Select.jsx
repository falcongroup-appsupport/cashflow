import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";
import { FieldLabel } from "./FieldLabel";
import { FieldError } from "./FieldError";

export const Select = forwardRef(function Select(
  {
    label,
    error,
    required,
    id,
    options = [],
    placeholder = "Select an option...",
    disabledPlaceholder = "Disabled",
    className,
    containerClassName,
    disabled,
    ...props
  },
  ref
) {
  const selectId = id || props.name;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <FieldLabel htmlFor={selectId} required={required}>
          {label}
        </FieldLabel>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          className={cn(
            "w-full h-9 appearance-none rounded-md border border-[#E6E4DD] bg-white pl-3 pr-8 text-sm text-stone-800 shadow-2xs transition-colors cursor-pointer",
            "focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35]",
            "disabled:bg-stone-100 disabled:text-stone-400 disabled:cursor-not-allowed disabled:border-stone-200",
            error && "border-red-300 focus:border-[#DC2626] focus:ring-[#DC2626]",
            className
          )}
          {...props}
        >
          <option value="" disabled className="text-stone-400">
            {disabled ? disabledPlaceholder : placeholder}
          </option>
          {options.map((opt) => {
            const value = typeof opt === "object" ? opt.value : opt;
            const labelText = typeof opt === "object" ? opt.label : opt;
            return (
              <option key={value} value={value}>
                {labelText}
              </option>
            );
          })}
        </select>
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>
      <FieldError error={error} />
    </div>
  );
});
