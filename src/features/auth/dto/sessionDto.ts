export type LoginDto = { email: string; password: string };
export type CsrfDto = { token: string; headerName: string };
export type WebTokenDto = { accessToken: string };
export type AccountDto = {
  accountId: string;
  email: string;
  role: "USER" | "ADMIN";
};
