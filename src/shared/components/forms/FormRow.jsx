import { cn } from "../../utils/cn";

export function FormRow({ children, cols = 2, className }) {
  const colClass =
    cols === 1
      ? "grid-cols-1"
      : cols === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : cols === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-1 sm:grid-cols-2";

  return <div className={cn("grid gap-4", colClass, className)}>{children}</div>;
}
