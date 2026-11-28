import { AlertCircle } from "lucide-react";
import { cn } from "../../utils/cn";

export function FieldError({ error, className }) {
  if (!error) return null;
  return (
    <p className={cn("mt-1.5 flex items-center gap-1 text-xs text-[#DC2626] font-medium", className)}>
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{error}</span>
    </p>
  );
}
