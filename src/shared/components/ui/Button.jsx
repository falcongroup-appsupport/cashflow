import { forwardRef } from "react";
import { cn } from "../../utils/cn";

const variants = {
  primary: "bg-[#1E1C1A] text-white hover:bg-[#2C2825] active:bg-[#151312] border border-[#1E1C1A] shadow-xs",
  bronze: "bg-[#C88A35] text-white hover:bg-[#B37929] active:bg-[#9E6920] border border-[#C88A35] shadow-xs",
  secondary: "bg-white text-stone-700 border border-[#E6E4DD] hover:bg-stone-50 active:bg-stone-100 shadow-xs",
  ghost: "text-stone-600 hover:text-stone-900 hover:bg-stone-100/70 border border-transparent",
  danger: "bg-white text-[#DC2626] border border-red-200 hover:bg-red-50 active:bg-red-100 shadow-xs",
};

const sizes = {
  sm: "h-8 px-2.5 text-xs gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
  lg: "h-10 px-4 text-sm gap-2",
  icon: "h-8 w-8 p-0",
};

export const Button = forwardRef(function Button(
  {
    className,
    variant = "primary",
    size = "md",
    type = "button",
    loading = false,
    disabled = false,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
});
