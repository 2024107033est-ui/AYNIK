"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavigationActive } from "../lib/navigation";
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
      aria-current={isNavigationActive(path, href) ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
