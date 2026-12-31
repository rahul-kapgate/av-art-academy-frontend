"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight, ChartNoAxesColumnIncreasing, CheckCircle2, ClipboardList,
  Clock, History, ListChecks, Repeat2, UserRound,
} from "lucide-react";
import { freeMockApi, type FreeMock } from "../mock-tests/api";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { trackFreeMockClick } from "@/src/features/analytics/analytics";

export const freeTestPanel = "rounded-3xl border border-cyan-400/15 bg-[#10192f] p-5 shadow-xl shadow-black/20 sm:p-8";

export function TestFacts({ test }: { test: FreeMock }) {
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {[
        { label: "Questions", value: test.questionsPerTest, Icon: ClipboardList },
        { label: "Minutes", value: test.durationMinutes, Icon: Clock },
        { label: test.maxAttempts === 1 ? "Attempt" : "Attempts", value: test.maxAttempts, Icon: Repeat2 },
      ].map(({ label, value, Icon }) => (
        <div key={label} className="flex min-w-0 flex-col items-center rounded-xl border border-white/5 bg-[#080d1d] px-2 py-4 text-center sm:p-5">
          <Icon aria-hidden="true" className="mb-2 size-5 text-cyan-300" />
          <dt className="order-3 mt-1 text-xs text-slate-300 sm:text-sm">{label}</dt>
          <dd className="order-2 text-2xl font-extrabold tabular-nums text-white sm:text-3xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ExamGuide({ durationMinutes }: { durationMinutes: number }) {
  const steps = [
    { Icon: UserRound, title: "Sign in", text: "Use your free student account." },
    { Icon: ListChecks, title: "Take the test", text: `${durationMinutes} minutes to answer, skip or flag questions.` },
    { Icon: ChartNoAxesColumnIncreasing, title: "Review your result", text: "See your score, accuracy and correct answers." },
  ];
  return (
    <section className="border-t border-white/10 pt-5">
      <h3 className="mb-4 text-sm font-semibold text-white">How the test works</h3>
      <ol className="grid gap-4 text-left sm:grid-cols-3 sm:gap-3">
        {steps.map(({ Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 sm:flex-col sm:gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
              <Icon className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-100">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function useFreeCatalog(signedIn: boolean) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; tests?: FreeMock[]; error?: string }>();
  useEffect(() => {
    const request = new AbortController();
    freeMockApi.list(signedIn, request.signal).then(
      data => { if (!request.signal.aborted) setResult({ revision, tests: data.tests }); },
      error => { if (!request.signal.aborted) setResult({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => request.abort();
  }, [signedIn, revision]);
  return { result: result?.revision === revision ? result : undefined, reload: () => setRevision(v => v + 1) };
}

export default function FreeMockCatalog() {
  const { result, reload } = useFreeCatalog(false);
  const tests = result?.tests ?? [];
  const multiple = tests.length > 1;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      {(!tests.length || multiple) && (
        <h1 className="mb-6 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
          MAH AAC CET <span className="text-cyan-300">Free Mock Test</span>
        </h1>
      )}
      {!result ? (
        <div className={freeTestPanel}><LoadingState kind="list">Loading free mock tests…</LoadingState></div>
      ) : result.error ? (
        <section className={freeTestPanel + " space-y-4"}>
          <Message type="error">{result.error}</Message>
          <button className={secondaryButton} onClick={reload}>Retry</button>
        </section>
      ) : !tests.length ? (
        <section className={freeTestPanel}>
          <Message>No free mock tests are currently available. Please check again later.</Message>
        </section>
      ) : (
        <div className="space-y-5">
          {tests.map(test => {
            const Heading = multiple ? "h2" : "h1";
            return (
              <article key={test.id} className={freeTestPanel + " relative overflow-hidden"}>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-cyan-400/8 to-transparent" />
                <div className="relative space-y-5 sm:space-y-6">
                  <header className="space-y-3 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" /> Free · No payment required
                    </span>
                    <Heading className="break-words text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                      {test.title}
                    </Heading>
                    <p className="mx-auto max-w-lg whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300 sm:text-base">
                      {test.description}
                    </p>
                  </header>

                  <TestFacts test={test} />

                  <div className="space-y-3 text-center">
                    <Link href={"/free-mock-test/practice?test=" + encodeURIComponent(test.id)} onClick={trackFreeMockClick} className={primaryButton + " w-full gap-2 sm:min-h-14 sm:text-base"}>
                      Start free mock test <ArrowRight className="size-5" aria-hidden="true" />
                    </Link>
                    <p className="text-xs leading-relaxed text-slate-400">Your timer starts only when you confirm you are ready.</p>
                  </div>

                  <ExamGuide durationMinutes={test.durationMinutes} />

                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 rounded-xl bg-[#080d1d] px-3 py-3 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-cyan-300" aria-hidden="true" /> Random questions</span>
                    <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-cyan-300" aria-hidden="true" /> +1 for correct answers</span>
                    <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-cyan-300" aria-hidden="true" /> No negative marking</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="mt-5 text-center">
        <Link href="/free-mock-test/practice" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-cyan-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
          <History className="size-4" aria-hidden="true" /> My free tests &amp; results
        </Link>
      </div>
    </div>
  );
}
