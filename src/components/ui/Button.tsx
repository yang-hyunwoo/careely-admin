import type { ComponentProps } from "react";

export function Button({
  variant = "secondary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" }) {
  return (
    <button
      {...props}
      type={type}
      className={["ui-button", `ui-button--${variant}`, className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
