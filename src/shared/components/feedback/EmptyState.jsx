import { Inbox } from "lucide-react";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

export function EmptyState({
  title = "No records found",
  description = "No data is currently registered under this view.",
  actionLabel,
  onAction,
  icon: Icon = Inbox,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-10 text-center rounded-lg border border-dashed border-[#E6E4DD] bg-[#FAF9F5]/60 my-4",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-400 mb-3 border border-[#E6E4DD]">
        <Icon className="h-6 w-6 stroke-[1.5]" />
      </div>
      <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
      <p className="mt-1 text-xs text-stone-500 max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button variant="bronze" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
