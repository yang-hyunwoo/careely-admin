import type { ReactNode } from "react";

export function PageHeader({
  id,
  title,
  actions,
}: {
  id?: string;
  title: string;
  actions?: ReactNode;
}) {
  return (
    <header className="ui-page-header">
      <h1 id={id}>{title}</h1>
      {actions}
    </header>
  );
}
