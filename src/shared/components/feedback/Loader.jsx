import { ScaleLoader } from "react-spinners";
import { cn } from "../../utils/cn";

export function Loader({
  label = "Loading data...",
  className,
  minHeight = "min-h-[220px]",
  color = "#C88A35",
  height = 32,
  width = 4,
  radius = 2,
  margin = 2,
  ...props
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8", minHeight, className)}>
      <div className="relative flex items-center justify-center">
        <ScaleLoader
          color={color}
          height={height}
          width={width}
          radius={radius}
          margin={margin}
          aria-label="Loading Spinner"
          {...props}
        />
      </div>
      {label && (
        <p className="mt-3 text-xs font-medium text-stone-500 dark:text-stone-400 tracking-wide uppercase">
          {label}
        </p>
      )}
    </div>
  );
}

export { ScaleLoader };
