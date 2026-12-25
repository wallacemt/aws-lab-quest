import { createContext, useContext, useEffect, type Dispatch, type SetStateAction } from "react";

/** Situação do formulário, para a cena reagir junto com ele. */
export type AuthStatus = "idle" | "busy" | "error" | "success";

/** Cada painel publica um objeto próprio, para um painel que sai não apagar o estado do que entrou. */
export type AuthReport = { status: AuthStatus };
export const IDLE_REPORT: AuthReport = { status: "idle" };

export const AuthStatusContext = createContext<Dispatch<SetStateAction<AuthReport>>>(
  () => undefined,
);

export function useReportAuthStatus(status: AuthStatus) {
  const report = useContext(AuthStatusContext);
  useEffect(() => {
    const mine = { status };
    report(mine);
    return () => report((current) => (current === mine ? IDLE_REPORT : current));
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
