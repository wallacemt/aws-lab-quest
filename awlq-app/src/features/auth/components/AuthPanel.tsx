"use client";

import type { ReactNode } from "react";
import { useReportAuthStatus, type AuthStatus } from "./auth-status";

export function AuthPanel({
  place,
  title,
  lead,
  status = "idle",
  children,
}: {
  place: string;
  title: string;
  lead: string;
  status?: AuthStatus;
  children: ReactNode;
}) {
  useReportAuthStatus(status);

  return (
    <section className="town-panel auth-panel" data-status={status} aria-labelledby="auth-title">
      <p className="town-tag">{place}</p>
      <h1 className="town-title" id="auth-title">
        {title}
      </h1>
      <p className="town-lead">{lead}</p>
      {children}
    </section>
  );
}
