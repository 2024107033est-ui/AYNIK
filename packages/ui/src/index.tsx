import React, { type ReactNode } from "react";
export function Brand() {
  return (
    <span className="brand">
      <span aria-hidden="true" className="brand-icon">
        A
      </span>{" "}
      AYNIK
    </span>
  );
}
export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
