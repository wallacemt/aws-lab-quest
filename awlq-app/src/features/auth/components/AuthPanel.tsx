import type { ReactNode } from "react";

export function AuthPanel({
  place,
  title,
  lead,
  children,
}: {
  place: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <section className="town-panel auth-panel" aria-labelledby="auth-title">
      <p className="town-tag">{place}</p>
      <h1 className="town-title" id="auth-title">
        {title}
      </h1>
      <p className="town-lead">{lead}</p>
      {children}
    </section>
  );
}
