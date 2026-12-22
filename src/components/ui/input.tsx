import * as React from "react";

import { cn } from "@/lib/utils";
import { installNumberInputScrollGuard } from "@/utils/numberInputScroll";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const setRef = React.useCallback((node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }, [ref]);

    React.useEffect(() => {
      if (inputRef.current) return installNumberInputScrollGuard(inputRef.current);
    }, []);

    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full max-w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm box-border",
          className,
        )}
        ref={setRef}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
