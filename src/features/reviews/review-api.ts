import { apiRequest } from "@/src/lib/api/client";

export type ReviewRating = 1|2|3|4|5;
export type PublicReview = {id:string;courseId:string;courseTitle:string;courseSlug:string;rating:ReviewRating;reviewText:string;createdAt:string;name:string};
export type OwnReview = {id:string;rating:ReviewRating;reviewText:string;status:"pending"|"approved"|"rejected";rejectionReason:string|null;updatedAt:string};
export type Summary={count:number;average:number;distribution:Record<ReviewRating,number>};
export type ReviewPage={reviews:PublicReview[];pagination:{page:number;limit:number;total:number;totalPages:number}};
export type Mine={review:OwnReview|null;canReview:boolean};
const pub=(id:string)=>`/courses/${encodeURIComponent(id)}/reviews`;
const mine=(id:string)=>`/me/courses/${encodeURIComponent(id)}/review`;
export const reviewApi={
  home:(signal?:AbortSignal)=>apiRequest<ReviewPage>({method:"GET",url:"/reviews/home",params:{limit:24},requiresAuth:false,signal}),
  list:(id:string,page:number,signal?:AbortSignal)=>apiRequest<ReviewPage>({method:"GET",url:pub(id),params:{page,limit:6},requiresAuth:false,signal}),
  summary:(id:string,signal?:AbortSignal)=>apiRequest<Summary>({method:"GET",url:pub(id)+"/summary",requiresAuth:false,signal}),
  mine:(id:string,signal?:AbortSignal)=>apiRequest<Mine>({method:"GET",url:mine(id),requiresAuth:true,signal}),
  submit:(id:string,data:{rating:ReviewRating;reviewText:string})=>apiRequest<{review:OwnReview}>({method:"POST",url:mine(id),requiresAuth:true,data}),
};
