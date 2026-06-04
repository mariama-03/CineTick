import { forwardRef } from "react";
import { cn } from "../lib/utils";

// Bouton réutilisable (repris des maquettes Figma)
// variants : primary | secondary | destructive | ghost — tailles : sm | md | lg
export const Button = forwardRef(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed",
          {
            "bg-[#F5A623] text-[#0D0D0D] hover:bg-[#F5A623]/90": variant === "primary",
            "bg-[#374151] text-[#F5F5F5] hover:bg-[#4B5563]": variant === "secondary",
            "bg-[#E50914] text-[#F5F5F5] hover:bg-[#E50914]/90": variant === "destructive",
            "bg-transparent hover:bg-[#1F2937]": variant === "ghost",
            "px-3 py-1.5 text-sm": size === "sm",
            "px-4 py-2": size === "md",
            "px-6 py-3 text-lg": size === "lg",
          },
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
