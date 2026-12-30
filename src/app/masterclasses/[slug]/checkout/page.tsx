import {bySlug} from "../../catalog";
import StudentCheckout from "@/src/features/enrollment/components/StudentCheckout";
export const metadata={title:"Masterclass checkout",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{slug:string}>}){
  const session=await bySlug((await params).slug);
  return <StudentCheckout course={{...session,masterclass:true}}/>;
}
