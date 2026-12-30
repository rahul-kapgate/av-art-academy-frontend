import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

type Session = {
  id:string;slug:string;title:string;instructorName:string;language:string;
  description:string|null;shortDescription:string|null;highlights:string[];
  thumbnailUrl:string|null;bannerUrl:string|null;startsAt:string;endsAt:string;
  registrationOpen:boolean;registrationClosesAt:string;
  pricing:{isFree:boolean;priceAmount:number;salePriceAmount:number|null};
};
export const date=(s:string)=>new Date(s).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+" IST";
async function read(path:string){
  await connection();
  const base=(process.env.API_BASE_URL||"http://localhost:5000").replace(/\/+$/,"");
  const r=await fetch(base+"/api/v1/masterclasses"+path,{cache:"no-store",signal:AbortSignal.timeout(6500)});
  if(r.status===404 && path)notFound();
  if(!r.ok)throw new Error("Masterclasses unavailable");
  return (await r.json()).data;
}
export async function bySlug(slug:string):Promise<Session>{
  return (await read("/by-slug/"+encodeURIComponent(slug))).masterclass;
}
export function Card({item:m,detail=false}:{item:Session;detail?:boolean}){
  const image=detail?m.bannerUrl||m.thumbnailUrl:m.thumbnailUrl;
  const price=m.pricing.salePriceAmount??m.pricing.priceAmount;
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-700 bg-[#101b32]">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {image&&<img src={image} alt="" className="w-full object-contain" />}
    <div className="flex flex-1 flex-col gap-4 p-6">
      <p className="text-sm font-semibold text-cyan-300">{date(m.startsAt)}</p>
      {detail?<h1 className="text-3xl font-bold">{m.title}</h1>:<h3 className="text-xl font-bold">{m.title}</h3>}
      <p>{m.instructorName} · {m.language}</p>
      <p className="whitespace-pre-line leading-7 text-slate-300">{detail?m.description||m.shortDescription:m.shortDescription}</p>
      {detail&&<><ul className="list-inside list-disc space-y-2 marker:text-cyan-400">{m.highlights.map((v,i)=><li key={i}>{v}</li>)}</ul>
        <p>Ends {date(m.endsAt)}<br/>Registration closes {date(m.registrationClosesAt)}</p></>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
        <strong className="text-xl">{m.pricing.isFree?"Free":"₹"+price.toLocaleString("en-IN")}</strong>
        <Link className="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950" href={detail&&!m.registrationOpen?"/my-courses":"/masterclasses/"+m.slug+(detail?"/checkout":"")}>
          {detail?m.registrationOpen?"Register now":"My Courses":"View session →"}</Link>
      </div>
      {!m.registrationOpen&&<p>Registration closed</p>}
    </div>
  </article>;
}
async function List({compact}:{compact:boolean}){
  let rows:Session[];
  try{rows=(await read("")).masterclasses;}catch{return compact?null:<p>Unable to load sessions. Please refresh.</p>}
  if(compact&&!rows.length)return null;
  return <section className="mx-auto max-w-6xl px-5 py-12 text-white">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      {compact?<><h2 className="text-3xl font-bold">Upcoming masterclasses</h2><Link href="/masterclasses" className="text-cyan-300">View all →</Link></>:<h1 className="text-4xl font-bold">Live masterclasses</h1>}
    </div>
    {!rows.length&&<p>New sessions will appear here when scheduled.</p>}
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{(compact?rows.slice(0,3):rows).map(m=><Card key={m.id} item={m}/>)}</div>
  </section>;
}
export function Sessions({compact=false}){
  return <Suspense fallback={compact?null:<p>Loading sessions…</p>}><List compact={compact}/></Suspense>;
}
