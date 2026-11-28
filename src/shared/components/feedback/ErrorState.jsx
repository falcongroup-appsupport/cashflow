import { useState } from "react";
import { AlertTriangle, RefreshCw, ChevronDown, ChevronUp, WifiOff } from "lucide-react";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

export function ErrorState({
  title = "Unable to sync with the banking server right now",
  message = "Check your network connection or try refreshing.",
  technicalDetails,
  onRetry,
  className,
}) {
  const [showTechnical, setShowTechnical] = useState(false);

  // Clean raw IP/technical jargon from user-facing message if passed directly
  let displayMessage = message;
  let rawDetails = technicalDetails;

  if (
    typeof message === "string" &&
    (message.includes("http://") ||
      message.includes("https://") ||
      message.includes("ECONNABORTED") ||
      message.includes("timed out") ||
      message.includes("Network error") ||
      message.includes("Request failed"))
  ) {
    if (!rawDetails) {
      rawDetails = message;
    }
    displayMessage = "Check your network connection or try refreshing.";
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-xl border border-amber-200/70 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 my-4 max-w-2xl mx-auto shadow-2xs transition-colors",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40 text-[#C88A35] dark:text-[#E4BA7C] mb-3.5 ring-8 ring-amber-50 dark:ring-amber-950/30">
        <WifiOff className="h-6 w-6" />
      </div>

      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 tracking-tight">
        {title}
      </h3>

      <p className="mt-1.5 text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-md leading-relaxed">
        {displayMessage}
      </p>

      {/* Actionable Recovery Controls */}
      {onRetry && (
        <div className="mt-4.5 flex items-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={onRetry}
            className="gap-2 bg-[#1E1C1A] hover:bg-[#2C2825] dark:bg-[#C88A35] dark:hover:bg-[#B37929] dark:text-stone-950 font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Try Refreshing</span>
          </Button>
        </div>
      )}

      {/* Collapsible Technical Details for Diagnostics */}
      {rawDetails && (
        <div className="mt-5 w-full text-left pt-4 border-t border-amber-200/50 dark:border-amber-900/30">
          <button
            type="button"
            onClick={() => setShowTechnical((prev) => !prev)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200 transition-colors mx-auto cursor-pointer"
          >
            <span>View technical details</span>
            {showTechnical ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showTechnical && (
            <div className="mt-2.5 p-3 rounded-md bg-stone-900 text-stone-200 text-[11px] font-mono overflow-x-auto max-h-32 border border-stone-800">
              <p className="text-amber-400 font-semibold mb-1">Diagnostic Log:</p>
              <pre className="whitespace-pre-wrap break-all">{String(rawDetails)}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
