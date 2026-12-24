import { createContext, useContext, useEffect } from "react";

/** Situação do formulário, para a cena reagir junto com ele. */
export type AuthStatus = "idle" | "busy" | "error" | "success";

export const AuthStatusContext = createContext<(status: AuthStatus) => void>(() => undefined);

export function useReportAuthStatus(status: AuthStatus) {
  const report = useContext(AuthStatusContext);
  useEffect(() => {
    report(status);
    return () => report("idle");
  }, [report, status]);
}

export function authStatus(state: {
  loading: boolean;
  error: string | null;
  success?: unknown;
}): AuthStatus {
  if (state.success) return "success";
  if (state.loading) return "busy";
  return state.error ? "error" : "idle";
}
