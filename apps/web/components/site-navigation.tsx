"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { NavigationLink } from "./navigation-link";

export function SiteNavigation({
  accountName,
}: {
  accountName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div
      className="site-navigation"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="button secondary navigation-toggle"
        aria-expanded={open}
        aria-controls="main-navigation"
        onClick={() => setOpen(!open)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          {open ? (
            <path d="m6 6 12 12M6 18 18 6" />
          ) : (
            <path d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
        {open ? "Cerrar" : "Menú"}
      </button>
      <nav
        id="main-navigation"
        className={open ? "main-navigation is-open" : "main-navigation"}
        aria-label="Navegación principal"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <NavigationLink href="/encuestas">Explorar</NavigationLink>
        <NavigationLink href="/ejemplos">Ejemplos</NavigationLink>
        <NavigationLink href="/panel">Mi espacio</NavigationLink>
        {accountName && (
          <NavigationLink href="/panel/recompensas">Recompensas</NavigationLink>
        )}
        <NavigationLink
          href={accountName ? "/panel/cuenta" : "/ingresar"}
          className="nav-account"
        >
          {accountName || "Ingresar"}
        </NavigationLink>
      </nav>
    </div>
  );
}
