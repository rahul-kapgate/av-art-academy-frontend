"use client";
import { useEffect,useState } from "react";
import ReviewsSection from "@/src/app/landing/components/ReviewsSection";
import { reviewApi,type PublicReview } from "../review-api";
import ReviewSkeleton from "./ReviewSkeleton";
export default function FeaturedReviews(){
  const [attempt,setAttempt]=useState(0);
  const [result,setResult]=useState<{attempt:number;rows?:PublicReview[];failed?:boolean}|null>(null);
  useEffect(()=>{const controller=new AbortController();
    reviewApi.home(controller.signal).then(data=>{if(!controller.signal.aborted)setResult({attempt,rows:data.reviews});},
      ()=>{if(!controller.signal.aborted)setResult({attempt,failed:true});});
    return ()=>controller.abort();
  },[attempt]);
  if(result?.attempt!==attempt)return <div id="reviews"><ReviewSkeleton home/></div>;
  if(result.failed)return <section id="reviews" className="mx-auto max-w-6xl space-y-3 px-4 py-10 text-center"><h2 className="text-2xl font-bold">Student Reviews</h2><p role="alert" className="text-slate-400">Reviews are temporarily unavailable.</p><button className="rounded-lg border border-cyan-400/40 px-4 py-2 text-cyan-300" onClick={()=>setAttempt(v=>v+1)}>Retry</button></section>;
  return <ReviewsSection isDemo={false} reviews={(result.rows??[]).map(r=>({id:r.id,name:r.name,initials:r.name.split(/\s+/).slice(0,2).map(n=>n[0]).join("").toUpperCase(),course:r.courseTitle,rating:r.rating,comment:r.reviewText,avatarColor:"bg-cyan-400/15 text-cyan-300"}))}/>;
}
