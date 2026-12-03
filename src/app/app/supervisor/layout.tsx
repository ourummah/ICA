import Link from "next/link";

import { SignOutButton } from "@/components/sign-out-button";

const nav = [
  { href: "/app/supervisor", label: "Zone board" },
  { href: "/app/supervisor/exceptions", label: "Exceptions" },
  { href: "/app/supervisor/audit", label: "Audit pack" },
];

export default function SupervisorLayout({ children }: LayoutProps<"/app/supervisor">) {
  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Supervisor" className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:py-3">
          <Link href="/app" className="text-xs font-semibold uppercase tracking-wide text-accent">
            ICA · Supervisor
          </Link>
          <ul className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="block rounded-md px-3 py-2 text-sm hover:bg-white/10">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <SignOutButton className="ml-auto" />
        </div>
      </nav>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">{children}</main>
    </div>
  );
}
