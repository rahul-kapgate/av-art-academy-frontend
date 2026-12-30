import {bySlug,Card} from "../catalog";
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
  const m=await bySlug((await params).slug);
  return {title:m.title,description:m.shortDescription,alternates:{canonical:"/masterclasses/"+m.slug}};
}
export default async function Page({params}:Props){
  return <div className="mx-auto max-w-3xl px-4 py-10"><Card detail item={await bySlug((await params).slug)}/></div>;
}
