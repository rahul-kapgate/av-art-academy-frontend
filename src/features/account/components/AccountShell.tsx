"use client";

import { AccountSkeleton } from "@/src/components/ui/loading-skeletons";
import Link from "next/link";
import { BookOpen, ChartLine, ChevronRight, Headphones, ReceiptIndianRupee, ShieldCheck, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { Message, panelClass, primaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

// Shared account navigation.
const links = [
  { href: "/my-account/profile", label: "Personal information", icon: UserRound },
  { href: "/my-account/payments", label: "Payments", icon: ReceiptIndianRupee },
  { href: "/my-account/performance", label: "My Performance", icon: ChartLine },
  { href: "/my-account/security", label: "Security", icon: ShieldCheck },
  { href: "/my-courses", label: "My Courses", icon: BookOpen },
  { href: "/contact", label: "Help & Support", icon: Headphones },
];

interface Props {
  active: "/my-account/profile" | "/my-account/payments" | "/my-account/performance" | "/my-account/security";
  description: string;
  // onSignedOut: call after the backend has revoked this session, with a message to show.
  children: (userId: string, onSignedOut: (notice: ReactNode) => void) => ReactNode;
}

export default function AccountShell({ active, description, children }: Props) {
  const { user, isInitializing, openAuth, endSession } = useAuth();
  const [notice, setNotice] = useState<ReactNode>(null);
  const userId = user?.id;
  return <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 print:max-w-none print:p-0">
    <header className="mb-7 print:hidden border-b border-white/10 pb-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My <span className="text-cyan-300">Account</span></h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">{description}</p>
    </header>
    {isInitializing ? <AccountSkeleton kind={active === "/my-account/payments" ? "payments" : active === "/my-account/performance" ? "performance" : active === "/my-account/security" ? "security" : "profile"} /> :
      !userId ? <section className={`${panelClass} space-y-4`}>
        {notice && <Message type="success">{notice}</Message>}
        <h2 className="text-lg font-semibold">Sign in to view your account</h2>
        <button type="button" className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
      </section> : <div className="grid min-w-0 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start print:block">
        <nav aria-label="Account navigation" className="min-w-0 print:hidden rounded-2xl border border-white/10 bg-[#10192f] p-2.5">
          <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {links.map(({ href, label, icon: Icon }) => href === active
              ? <Link key={href} href={href} aria-current="page" className="flex items-center gap-3 rounded-xl bg-cyan-400/10 px-3 py-3 text-sm font-semibold text-cyan-300">
                <Icon aria-hidden="true" className="size-5 shrink-0" /> {label}
              </Link>
              : <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
                <Icon aria-hidden="true" className="size-5 shrink-0" /> {label} <ChevronRight aria-hidden="true" className="ml-auto size-4" />
              </Link>)}
          </div>
        </nav>
        {children(userId, message => { setNotice(message); endSession(userId); })}
      </div>}
  </section>;
}
