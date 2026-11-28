import { forwardRef } from "react";
import { Calendar } from "lucide-react";
import { cn } from "../../utils/cn";
import { FieldLabel } from "./FieldLabel";
import { FieldError } from "./FieldError";
import { formatDate, toInputDate, toIsoDateTime } from "../../utils/formatDate";

export const DateInput = forwardRef(function DateInput(
  {
    label,
    error,
    required,
    id,
    value,
    onChange,
    className,
    containerClassName,
    ...props
  },
  ref
) {
  const inputId = id || props.name;

  // Convert input value (which might be dd.MM.yyyy or ISO) to YYYY-MM-DD for native input
  const nativeValue = toInputDate(value);

  const handleNativeChange = (e) => {
    const newVal = e.target.value; // YYYY-MM-DD
    if (!newVal) {
      onChange?.("");
      return;
    }
    // Convert to ISO datetime or dd.MM.yyyy as needed
    onChange?.(toIsoDateTime(newVal));
  };

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
      )}
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          type="date"
          value={nativeValue}
          onChange={handleNativeChange}
          className={cn(
            "w-full h-9 rounded-md border border-[#E6E4DD] bg-white px-3 pr-8 text-sm text-stone-800 shadow-2xs transition-colors",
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
