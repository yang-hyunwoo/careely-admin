import "./AdminLoginLayout.css";
import type { ReactNode } from "react";

export function AdminLoginLayout({ children }: { children: ReactNode }) {
  return (
    <main className="admin-login">
      <div className="admin-login__frame">
        <div className="admin-login__brand-panel">
          <p className="admin-login__brand">careely</p>
          <h1 className="admin-login__area">
            내 이력서로 준비하는,
            <br /> 나만의 면접 연습
          </h1>
          <div className="admin-login__paper" aria-hidden="true">
            <span />
          </div>
        </div>
        <div className="admin-login__form-area">{children}</div>
      </div>
    </main>
  );
}
