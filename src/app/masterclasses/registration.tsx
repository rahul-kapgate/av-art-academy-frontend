"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { useCourseEnrollment } from "@/src/features/enrollment/hooks/useCourseEnrollment";
import { pendingPurchase } from "@/src/features/enrollment/utils/checkout";
import { LoadingState, Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { MasterclassPrice, RegistrationStatus } from "./session-ui";
import type { Session } from "./catalog";

const mySessions = "/my-courses#masterclasses";
type Props = { item: Pick<Session, "id" | "slug" | "registrationOpen" | "pricing"> };

function Offer({ item }: Props) {
  const open = item.registrationOpen;
  const { pricing } = item;
  const href = `/masterclasses/${encodeURIComponent(item.slug)}/checkout`;
  return <div className="space-y-4">
    <RegistrationStatus open={open} />
    <div><p className="mb-1 text-sm text-slate-400">Registration fee</p><MasterclassPrice pricing={pricing} large /></div>
    {open
      ? <Link href={href} className={`${primaryButton} w-full gap-2`}>{pricing.isFree ? "Register for free" : "Register now"} <ArrowRight aria-hidden="true" className="size-4" /></Link>
      : <div className="space-y-3"><p className="flex items-center gap-2 text-sm leading-6 text-slate-300"><LockKeyhole aria-hidden="true" className="size-4 shrink-0" /> New registrations are closed.</p><Link href={mySessions} className={`${secondaryButton} w-full`}>My masterclasses</Link></div>}
  </div>;
}

function SignedInRegistration({ item }: Props) {
  const { result, reload } = useCourseEnrollment(item.id, true);
  if (result.status === "loading") return <LoadingState kind="offer" />;
  if (result.status === "error") return <div className="space-y-3"><Message type="error">Unable to check your enrollment. Please try again.</Message><button type="button" onClick={reload} className={`${secondaryButton} w-full`}>Retry</button></div>;
  if (!result.enrollment) return <Offer item={item} />;
  const enrollment = result.enrollment;
  const active = enrollment.accessStatus === "active";
  const pending = pendingPurchase(enrollment);
  return <div className="space-y-4">
    {active ? <div className="space-y-2"><h2 className="flex items-center gap-2 text-xl font-bold text-emerald-300"><CheckCircle2 aria-hidden="true" className="size-6 shrink-0" /> You&apos;re registered!</h2><p className="text-sm leading-relaxed text-slate-300">View your session, meeting link and available materials in My Masterclasses.</p></div>
      : <Message>{pending ? "Your registration payment is pending." : "You already have a registration. View your access status in My Masterclasses."}</Message>}
    <Link href={pending ? `/masterclasses/${encodeURIComponent(item.slug)}/checkout` : mySessions} className={`${primaryButton} w-full gap-2`}>{pending ? "Check payment" : "My masterclasses"} <ArrowRight aria-hidden="true" className="size-4" /></Link>
  </div>;
}

export default function Registration({ item }: Props) {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <LoadingState kind="offer" />;
  return user?.id ? <SignedInRegistration key={`${user.id}:${item.id}`} item={item} /> : <Offer item={item} />;
}
