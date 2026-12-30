"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList, FileText, FolderOpen, Layers, LockKeyhole, PlayCircle } from "lucide-react";
import { apiRequest } from "@/src/lib/api/client";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { useCoursePageEnrollment } from "./CourseEnrollmentProvider";
import type { CourseModule } from "../types";

const plural = (n: number, singular: string) => `${n.toLocaleString("en-IN")} ${singular}${n === 1 ? "" : "s"}`;

function describe(module: CourseModule) {
  const m = module.metadata;
  switch (module.slug) {
    case "resources":
      return m?.resourceCount ? {
        icon: FolderOpen,
        description: "PDFs, study notes and e-books",
        detail: plural(m.resourceCount, "resource"),
      } : null;
    case "mock-tests":
      if (!m?.questionCount) return null;
      return {
        icon: ClipboardList,
        description: "Randomised questions for each attempt",
        // The bank size is internal. The planned test format is what students need.
        detail: [
          m.questionsPerTest ? plural(m.questionsPerTest, "question") + " per test" : "",
          m.durationMinutes ? `${m.durationMinutes} minutes` : "",
        ].filter(Boolean).join(" · "),
      };
    case "pyq-tests": {
      if (!m?.paperCount || !m.questionCount) return null;
      const years = m.earliestYear && m.latestYear
        ? m.earliestYear === m.latestYear ? String(m.earliestYear) : `${m.earliestYear}–${m.latestYear}`
        : "";
      return {
        icon: FileText,
        description: "Practise previous-year exam papers",
        detail: [plural(m.paperCount, "paper"), years].filter(Boolean).join(" · "),
      };
    }
    case "video-lessons": {
      if (!m?.lectureCount) return null;
      const seconds = m.totalDurationSeconds;
      const duration = seconds && seconds > 0 ? `${Math.ceil(seconds / 60)} min` : "";
      return {
        icon: PlayCircle,
        description: "Recorded video lessons",
        detail: [plural(m.sectionCount ?? 0, "section"), plural(m.lectureCount, "lecture"), duration].filter(Boolean).join(" · "),
      };
    }
    case "assessments": return {icon:ClipboardList,description:"Practical drawing assignments",detail:"Individual feedback and marks",comingSoon:false};
    case "live-tests":
      return {
        icon: CalendarDays,
        description: "Scheduled tests with teacher-led performance analysis",
        detail: "Schedule to be announced",
        comingSoon: true,
      };
    default:
      return {
        icon: Layers,
        description: "Content not available yet",
        detail: "",
        comingSoon: true,
      };
  }
}

type ModuleState = {status:"loading"} | {status:"error";error:unknown} | {status:"success";modules:CourseModule[]};

export default function CourseModulesSection({ courseId }: { courseId:string }) {
  const { result }=useCoursePageEnrollment();
  const active=result.status==="success" && result.enrollment?.accessStatus==="active" && result.enrollment.course.status==="published";
  const [revision,setRevision]=useState(0);
  const [state,setState]=useState<{revision:number;value:ModuleState}>({revision:-1,value:{status:"loading"}});
  useEffect(()=>{
    const controller=new AbortController();
    apiRequest<{modules:CourseModule[]}>({ method:"GET",url:`/courses/${encodeURIComponent(courseId)}/modules`,requiresAuth:false,withCredentials:false,signal:controller.signal })
      .then(data=>{
        if (!Array.isArray(data.modules)) throw new Error("Invalid module response.");
        if (!controller.signal.aborted) setState({revision,value:{status:"success",modules:data.modules}});
      })
      .catch(error=>{if(!controller.signal.aborted)setState({revision,value:{status:"error",error}});});
    return ()=>controller.abort();
  },[courseId,revision]);
  const value=state.revision===revision?state.value:{status:"loading"} as const;
  const entries=value.status==="success"?value.modules.flatMap(module=>{
    const description=describe(module);
    return description?[{module,...description}]:[];
  }):[];
  if(value.status==="success" && !entries.length)return null;
  return <section aria-labelledby="course-modules-title" className="rounded-2xl border border-white/10 bg-[#101A34] p-5 sm:p-7">
    <h2 id="course-modules-title" className="text-xl font-bold tracking-tight text-white sm:text-2xl">Course content</h2>
    {value.status==="loading" && <div className="mt-4"><LoadingState kind="list">Loading course content…</LoadingState></div>}
    {value.status==="error" && <div className="mt-4 space-y-3"><Message type="error">{getApiErrorMessage(value.error)}</Message><button type="button" className={secondaryButton} onClick={()=>setRevision(v=>v+1)}>Retry</button></div>}
    {value.status==="success" && <ul className="mt-5 space-y-3">{entries.map(({module,icon:Icon,description,detail,comingSoon})=><li key={module.moduleId} className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D1D]/60 p-3 sm:p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Icon className="size-5" aria-hidden="true"/></span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-white">{module.name}</h3>
        <p className="mt-1 break-words text-xs leading-5 text-slate-300 sm:text-sm">{description}</p>
        {detail && <p className="mt-1 break-words text-xs font-medium leading-5 text-cyan-300">{detail}</p>}
      </div>
      {comingSoon ? <span className="shrink-0 rounded-full bg-amber-400/10 px-2 py-1 text-xs text-amber-300">Coming soon</span> : active ? <span className="shrink-0 rounded-full bg-emerald-400/10 px-2 py-1 text-xs text-emerald-300">Included</span> : <LockKeyhole className="size-4 shrink-0 text-slate-400" aria-label="Enrollment required" />}
    </li>)}</ul>}
  </section>;
}
