import type { ComponentProps } from "react";

export function DataTable({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="ui-table-scroll">
      <table
        {...props}
        className={["ui-data-table", className].filter(Boolean).join(" ")}
      />
    </div>
  );
}
