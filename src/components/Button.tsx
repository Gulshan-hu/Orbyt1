import { forwardRef, ButtonHTMLAttributes } from "react";
import buttonPattern from "@/assets/button-pattern.png";

type Variant = "primary" | "secondary" | "ghost" | "danger";
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  full?: boolean;
  as?: "button" | "span";
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", full, className = "", as = "button", style, children, ...rest },
  ref,
) {
  const base =
    "inline-flex items-center justify-center font-[Unbounded] text-sm rounded-[999px] px-7 py-3.5 transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap relative overflow-hidden";
  const v =
    variant === "primary"
      ? "bg-[#E8E8E8] text-black font-bold before:content-[''] before:absolute before:inset-0 before:[background-image:var(--btn-texture)] before:bg-cover before:bg-center before:opacity-[0.42] before:transition-opacity before:duration-200 hover:bg-[#F2F2F2] hover:before:opacity-50"
      : variant === "secondary"
        ? "bg-[#2A2A2A] text-white hover:bg-[#333333]"
        : variant === "ghost"
          ? "bg-transparent text-white border border-[#2A2A2A] hover:border-[#E2E2E2]"
          : "bg-transparent text-[#FF6B6B] border border-[#3A1A1A] hover:bg-[#1A0A0A]";

  const Comp = as as React.ElementType;

  return (
    <Comp
      ref={ref}
      className={`${base} ${v} ${full ? "w-full" : ""} ${className}`}
      style={
        variant === "primary"
          ? ({ "--btn-texture": `url(${buttonPattern})`, ...style } as React.CSSProperties)
          : style
      }
      {...rest}
    >
      <span className="relative z-10">{children}</span>
    </Comp>
  );
});
