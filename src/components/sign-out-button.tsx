import { LogOut } from "lucide-react";

import { signOut } from "@/app/app/login/actions";

/** Staff sign-out for the dark admin and supervisor navigation bars. */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} className={className}>
      <button
        type="submit"
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
      >
        <LogOut className="size-4" aria-hidden />
        Sign out
      </button>
    </form>
  );
}
