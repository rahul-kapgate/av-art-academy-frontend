"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/src/lib/api/client";

type Item = {
  id:string;title:string;startsAt:string;slug:string;status:string;access:string;
  join:boolean;slides:boolean;replay:boolean;pendingOrder:boolean;
};
const actions={join:"Join meeting",replay:"Watch recording",slides:"View slides"};
export default function MySessions(){
  const [items,setItems]=useState<Item[]>([]);
  const [error,setError]=useState("");
  const [revision,refresh]=useState(0);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    const load=()=>apiRequest<{masterclasses:Item[]}>({method:"GET",requiresAuth:true,
      url:"/masterclasses/mine",signal:controller.signal}).then(data=>{
        if(!controller.signal.aborted){setItems(data.masterclasses);setError("");}
      }).catch(()=>{if(!controller.signal.aborted)setError("Could not load masterclasses.");});
    void load();
    const reload=()=>refresh(n=>n+1);
    const timer=setInterval(reload,60000);
    window.addEventListener("focus",reload);
    return ()=>{controller.abort();clearInterval(timer);window.removeEventListener("focus",reload);};
  },[revision]);
  async function open(id:string,key:string){
    setBusy(true);
    try{
      const {url}=await apiRequest<{url:string}>({method:"GET",requiresAuth:true,url:`/masterclasses/${id}/access/${key}`});
      if(new URL(url).protocol!=="https:")throw new Error();
      window.location.assign(url);
    }catch{setError("Link unavailable. Refresh to check access.");}
    finally{setBusy(false);}
  }
  if(!items.length&&!error)return null;
  return <section id="masterclasses" className="space-y-4">
    <div className="flex items-center justify-between"><h2 className="text-2xl font-bold">My Masterclasses</h2>
      <button onClick={()=>refresh(n=>n+1)} className="text-cyan-300">Refresh</button></div>
    {error&&<p role="alert">{error}</p>}
    {items.map(m=><article key={m.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#10192f] p-5">
      <div><h3 className="text-lg font-semibold">{m.title}</h3>
        <p className="text-sm text-slate-300">{new Date(m.startsAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})} IST · {m.status==="published"?m.access:m.status}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {m.pendingOrder&&m.status==="published"&&<Link className="text-cyan-300" href={`/masterclasses/${m.slug}/checkout`}>Check payment →</Link>}
        {(Object.keys(actions) as (keyof typeof actions)[]).map(key=>m[key]&&
          <button key={key} disabled={busy} onClick={()=>open(m.id,key)} className="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{actions[key]}</button>)}
      </div>
    </article>)}
  </section>;
}
