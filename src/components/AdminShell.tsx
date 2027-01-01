import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "./ui/Button";

export function AdminShell({
  email,
  navigation,
  activePath,
  onSignOut,
  children,
}: {
  email: string;
  navigation: ReadonlyArray<{ href: string; label: string }>;
  activePath: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  return (
    <div className="shell">
      <a className="shell__skip" href="#admin-content">
        본문으로 이동
      </a>
      <aside className="shell__sidebar">
        <p className="shell__brand">
          <span>careely</span> <small>관리자</small>
        </p>
        <nav className="shell__navigation" aria-label="관리 메뉴">
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={activePath === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="shell__workspace">
        <header className="shell__account">
          <span>{email}</span>
          <Button onClick={onSignOut}>로그아웃</Button>
        </header>
        <main id="admin-content" className="shell__content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
