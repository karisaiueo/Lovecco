"use client";

import React from "react";

type ButtonVariant = "primary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const BASE =
  "inline-flex items-center justify-center gap-2 font-poppins tracking-wider transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-[4px]";
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-[#5A121D] text-white hover:bg-[#3d0b13] shadow-sm",
  outline: "border border-[#5A121D] text-[#5A121D] bg-transparent hover:bg-[#5A121D] hover:text-white",
  ghost: "text-[#5A121D] hover:opacity-75",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "text-[11px] px-4 py-2",
  md: "text-xs px-6 py-3",
  lg: "text-sm px-8 py-4",
};

export default function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`${BASE} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
