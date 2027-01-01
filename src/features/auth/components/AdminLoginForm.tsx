"use client";

import "./AdminLoginForm.css";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import type { LoginDto } from "../dto/sessionDto";
import { AdminLoginLayout } from "./AdminLoginLayout";

export function AdminLoginForm({
  onLogin,
  message,
  pending,
}: {
  onLogin: (login: LoginDto) => Promise<void>;
  message?: string;
  pending: boolean;
}) {
  const [passwordVisible, setPasswordVisible] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    void onLogin({ email, password });
  }

  return (
    <AdminLoginLayout>
      <form
        className="admin-login__form"
        aria-label="관리자 로그인"
        onSubmit={submit}
        aria-busy={pending}
      >
        <FormField label="이메일">
          {(field) => (
            <input
              {...field}
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              placeholder="이메일 주소를 입력해 주세요"
              required
              readOnly={pending}
            />
          )}
        </FormField>
        <FormField label="비밀번호">
          {(field) => (
            <div className="admin-login__password-control">
              <input
                {...field}
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                spellCheck={false}
                autoCapitalize="none"
                placeholder="비밀번호를 입력해 주세요"
                required
                readOnly={pending}
              />
              <Button
                className="admin-login__password-toggle"
                aria-controls={field.id}
                aria-label={
                  passwordVisible ? "비밀번호 숨기기" : "비밀번호 보기"
                }
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? "숨기기" : "보기"}
              </Button>
            </div>
          )}
        </FormField>
        {message && <Alert>{message}</Alert>}
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "로그인 중…" : "로그인"}
        </Button>
      </form>
    </AdminLoginLayout>
  );
}
