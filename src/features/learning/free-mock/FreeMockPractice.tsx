"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, Flag, ListChecks, LogIn } from "lucide-react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { freeMockApi, type FreeMock, type FreeAvailability, type TestData, type Attempt } from "../mock-tests/api";
import TestScreen from "../mock-tests/TestScreen";
import ResultScreen from "../mock-tests/ResultScreen";
import AttemptHistoryPanel from "../mock-tests/AttemptHistoryPanel";
import { freeTestPanel, TestFacts, useFreeCatalog } from "./FreeMockCatalog";

export default function FreeMockPractice(){
  const auth=useAuth();
  const params=useSearchParams();
  const testId=params.get("test")||"";
  if(auth.isInitializing)return <LoadingState kind="list">Checking your account…</LoadingState>;
  if (!auth.isAuthenticated) return (
    <section className={freeTestPanel + " mx-auto max-w-lg space-y-5 text-center"}>
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
        <LogIn className="size-7" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold">Sign in to take your free mock test</h1>
      <p className="text-sm leading-relaxed text-slate-300">Your free account saves your answers, attempt and result. No course purchase or payment required.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <button className={primaryButton} onClick={() => auth.openAuth("login")}>Log in</button>
        <button className={secondaryButton} onClick={() => auth.openAuth("signup")}>Create account</button>
      </div>
      <Link href="/free-mock-test" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-300 hover:underline"><ArrowLeft className="size-4" aria-hidden="true"/> Back to free test</Link>
    </section>
  );
  return <SignedIn key={auth.user?.id??"student"} testId={testId}/>;
}

function SignedIn({testId}:{testId:string}){
  const {result,reload}=useFreeCatalog(true);
  if(!result)return <LoadingState kind="list">Loading your free tests…</LoadingState>;
  if(result.error)return <div className="space-y-3"><Message type="error">{result.error}</Message><button className={secondaryButton} onClick={reload}>Retry</button></div>;
  const selected=result.tests?.find(test=>test.id===testId);
  if(selected)return <Trial key={selected.id} test={selected}/>;
  return <div className="mx-auto max-w-2xl space-y-5">
    <h1 className="text-3xl font-bold">My Free Mock Tests</h1>
    {testId&&<Message>This test is not available. Choose from your available tests.</Message>}
    {result.tests?.map(test=><article key={test.id} className={panelClass+" flex flex-col gap-4"}>
      <h2 className="text-lg font-bold">{test.title}</h2><TestFacts test={test}/>
      <Link className={primaryButton+" self-start"} href={"/free-mock-test/practice?test="+encodeURIComponent(test.id)}>Open test</Link>
    </article>)}
    {!result.tests?.length&&<Message>No free mock tests are available yet.</Message>}
    <Link href="/free-mock-test" className={secondaryButton}>Browse free tests</Link>
  </div>;
}

type View={kind:"loading"}|{kind:"ready";data:FreeAvailability}|{kind:"exam";data:TestData}|{kind:"result";attempt:Attempt}|{kind:"error";message:string};
function Trial({test}:{test:FreeMock}){
  const [view,setView]=useState<View>({kind:"loading"});
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const controller=useRef<AbortController|null>(null);
  const locked=useRef(false);
  useEffect(()=>{
    const request=new AbortController();
    controller.current=request;
    freeMockApi.availability(test.id,request.signal).then(
      data=>{if(!request.signal.aborted)setView({kind:"ready",data});},
      e=>{if(!request.signal.aborted)setView({kind:"error",message:getApiErrorMessage(e)});},
    );
    return ()=>request.abort();
  },[test.id,revision]);
  function reload(){setView({kind:"loading"});setError("");setRevision(v=>v+1);}
  async function start(){
    if(locked.current||view.kind!=="ready")return;
    const signal=controller.current?.signal;
    if(!signal||signal.aborted)return;
    locked.current=true;setBusy(true);setError("");
    try{
      const active=view.data.activeAttempt;
      const data=active?await freeMockApi.resume(test.id,active.id,signal):await freeMockApi.start(test.id,signal);
      if(!signal.aborted)setView(data.attempt.status==="in_progress"?{kind:"exam",data}:{kind:"result",attempt:data.attempt});
    }catch(e){if(!signal.aborted)setError(getApiErrorMessage(e));}
    finally{locked.current=false;if(!signal.aborted)setBusy(false);}
  }
  if(view.kind==="exam")return <TestScreen key={view.data.attempt.id} kind="free" courseId={test.id} initial={view.data} onFinished={attempt=>setView({kind:"result",attempt})}/>;
  if (view.kind === "result") return (
    <ResultScreen
      kind="free"
      courseId={test.id}
      attemptId={view.attempt.id}
      onBack={reload}
      afterScorecard={test.courseSlug ? <CourseRecommendation slug={test.courseSlug} /> : undefined}
    />
  );

  const availability = view.kind === "ready" ? view.data : null;
  const active = availability?.activeAttempt;
  const remainingAttempts = availability ? Math.max(0, availability.maxAttempts - availability.usedAttempts) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/free-mock-test/practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-300 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true"/> My free tests
      </Link>
      <section className={freeTestPanel + " space-y-5"}>
        <header className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{test.title}</h1>
          <p className="text-sm leading-relaxed text-slate-300">
            {active ? "Continue from your saved answers." : availability?.ready ? "Read the instructions before starting your timed attempt." : "Your test and result access."}
          </p>
        </header>
        <TestFacts test={availability ? {...test,
          questionsPerTest: active?.totalQuestions ?? availability.config.questionsPerTest,
          durationMinutes: active?.durationMinutes ?? availability.config.durationMinutes,
          maxAttempts: availability.maxAttempts}:test} />

        {view.kind === "loading" ? (
          <LoadingState kind="list">Checking attempt availability…</LoadingState>
        ) : view.kind === "error" ? (
          <div className="space-y-3"><Message type="error">{view.message}</Message><button onClick={reload} className={secondaryButton}>Retry</button></div>
        ) : availability ? (
          <div className="space-y-5">
            <p className="text-center text-sm text-slate-400">
              {availability.usedAttempts} of {availability.maxAttempts} attempts used
              {remainingAttempts !== null && !active && <span className="text-cyan-300"> · {remainingAttempts} remaining</span>}
            </p>
            {active ? (
              <Message>Your timer is already running. Resume to continue your existing attempt.</Message>
            ) : availability.ready ? (
              <>
                <section className="space-y-4 border-t border-white/10 pt-5">
                  <h2 className="font-semibold">Before you start</h2>
                  <ul className="space-y-4 text-sm">
                    {[
                      { Icon: Clock, title: "Manage your time", text: `You have ${availability.config.durationMinutes} minutes. The timer keeps running even if you refresh or leave. Your saved answers are finalized when time expires.` },
                      { Icon: ListChecks, title: "Answer in any order", text: "Choose one option, move between questions or clear an answer. Your answers are saved as you go." },
                      { Icon: Flag, title: "Mark questions for review", text: "Flag difficult questions and return to them using the question navigator before submitting." },
                      { Icon: CheckCircle2, title: "Get your result immediately", text: `+${availability.config.marksPerCorrect} for a correct answer. No negative marking. Review your score and correct answers after finishing.` },
                    ].map(({Icon, title, text}) => (
                      <li key={title} className="flex items-start gap-3">
                        <Icon className="mt-0.5 size-5 shrink-0 text-cyan-300" aria-hidden="true"/>
                        <div><p className="font-semibold text-white">{title}</p><p className="mt-1 leading-relaxed text-slate-400">{text}</p></div>
                      </li>
                    ))}
                  </ul>
                </section>
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm leading-relaxed text-amber-200">
                  {availability.maxAttempts === 1 ? "Starting this test uses your only free attempt." : "Starting this test uses one of your available attempts."} An expired attempt also counts.
                </div>
              </>
            ) : (
              <Message>{availability.reason || "New attempts are unavailable."}</Message>
            )}
            {error && <><Message type="error">{error}</Message><button className={secondaryButton} onClick={reload}>Refresh availability</button></>}
            <div className="grid gap-3">
              {(availability.ready || active) && (
                <button className={primaryButton + " w-full gap-2 sm:min-h-14 sm:text-base"} disabled={busy} onClick={start}>
                  {busy ? "Opening…" : active ? "Resume test" : "Start timed test"} <ArrowRight className="size-5" aria-hidden="true"/>
                </button>
              )}
              {availability.lastAttempt && availability.lastAttempt.status !== "in_progress" && (
                <button className={(availability.ready || active ? secondaryButton : primaryButton) + " w-full gap-2"} disabled={busy} onClick={() => {
                  const last = availability.lastAttempt;
                  if (last && last.status !== "in_progress") setView({ kind: "result", attempt: last });
                }}>View result <ArrowRight className="size-4" aria-hidden="true"/></button>
              )}
            </div>
          </div>
        ) : null}
      </section>
      {availability && availability.usedAttempts > 0 && <AttemptHistoryPanel kind="free" courseId={test.id} disabled={busy} onReview={attempt=>setView({kind:"result",attempt})} onResume={reload}/>}
    </div>
  );
}

function CourseRecommendation({ slug }: { slug: string }) {
  return (
    <section className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#10192f] to-[#102737] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
          <BookOpen className="size-6" aria-hidden="true"/>
        </span>
        <div className="flex-1 space-y-3">
          <h2 className="text-xl font-bold">Take your preparation further</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Use your result to identify what to practise next. Explore the full course for more mock tests and structured exam preparation.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-cyan-200">
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4" aria-hidden="true"/> More practice attempts</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4" aria-hidden="true"/> Learn from your mistakes</span>
          </div>
          <Link href={"/courses/" + encodeURIComponent(slug)} className={primaryButton + " mt-1 w-full gap-2 sm:w-auto"}>Explore the full course <ArrowRight className="size-4" aria-hidden="true"/></Link>
        </div>
      </div>
    </section>
  );
}
