"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function NavigationLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const path = usePathname();
  return (
    <Link
      href={href}
      className={className}
      aria-current={
        path === href ||
        (href === "/encuestas" && path.startsWith("/encuestas/"))
          ? "page"
          : undefined
      }
    >
      {children}
    </Link>
  );
}
