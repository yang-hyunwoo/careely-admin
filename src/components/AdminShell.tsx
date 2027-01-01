import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "./ui/Button";

export function AdminShell({
  email,
  navigation,
  activePath,
  onSignOut,
  onNavigate,
  children,
}: {
  email?: string;
  navigation: ReadonlyArray<{ href: string; label: string }>;
  activePath: string;
  onSignOut?: () => void;
  onNavigate?: (event: { preventDefault: () => void }, href: string) => void;
  children: ReactNode;
}) {
  const navigationLinks = navigation.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onNavigate={(event) => onNavigate?.(event, href)}
      aria-current={activePath === href ? "page" : undefined}
    >
      {label}
    </Link>
  ));

  return (
    <div className="shell">
      <a className="shell__skip" href="#admin-content">
        본문으로 이동
      </a>
      <header className="shell__mobile-header">
        <details className="shell__mobile-menu">
          <summary aria-label="관리 메뉴">
            <span className="shell__menu-icon" aria-hidden="true" />
          </summary>
          <nav
            className="shell__navigation shell__mobile-panel"
            aria-label="관리 메뉴"
          >
            {navigationLinks}
          </nav>
        </details>
        <p className="shell__brand">
          <span>careely</span>
        </p>
        {email && (
          <details className="shell__mobile-account">
            <summary>계정</summary>
            <div className="shell__mobile-panel">
              <span>{email}</span>
              {onSignOut && <Button onClick={onSignOut}>로그아웃</Button>}
            </div>
          </details>
        )}
      </header>
      <aside className="shell__sidebar">
        <p className="shell__brand">
          <span>careely</span> <small>관리자</small>
        </p>
        <nav className="shell__navigation" aria-label="관리 메뉴">
          {navigationLinks}
        </nav>
      </aside>
      <div className="shell__workspace">
        <header className="shell__account">
          {email ? (
            <>
              <span>{email}</span>
              {onSignOut && <Button onClick={onSignOut}>로그아웃</Button>}
            </>
          ) : (
            <span className="shell__account-placeholder" aria-hidden="true" />
          )}
        </header>
        <main id="admin-content" className="shell__content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
