import { forwardRef } from "react";
import { cn } from "../lib/utils";

// Champ de saisie réutilisable (repris des maquettes Figma)
// prop `error` (booléen) : bordure rouge si true
export const Input = forwardRef(({ className, error, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full px-4 py-2 bg-[#1F2937] text-[#F5F5F5] rounded-lg border transition-colors",
        "focus:outline-none focus:ring-2 focus:ring-[#F5A623]",
        error ? "border-[#E50914]" : "border-[#374151]",
        "placeholder:text-[#9CA3AF]",
        className
      )}
      {...props}
    />
  );
});

Input.displayName = "Input";
