import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

process.env.NEXT_PUBLIC_GA_ID = "G-TEST123";
process.env.NODE_ENV = "production";
const temp = mkdtempSync(join(tmpdir(), "av-analytics-test-"));
after(() => rmSync(temp,{recursive:true,force:true}));
for(const name of ["analytics","blog-attribution"]) {
  const source=readFileSync(new URL(`../src/features/analytics/${name}.ts`,import.meta.url),"utf8");
  writeFileSync(join(temp,`${name}.js`),ts.transpileModule(source,{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},
  }).outputText);
}
const require=createRequire(join(temp,"test.cjs"));
const { analyticsEnabled, publicPage, trackPublicPage, stopTracking, trackBlogArticleEvent,
  trackBlogCourseClick, queueBlogPurchase, CONSENT_KEY }=require("./analytics.js");
const { BLOG_ATTRIBUTION_KEY, rememberBlogClick, rememberVerifiedPurchase, flushBlogPurchases }=require("./blog-attribution.js");
function storage() {
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};
}
const paid={orderId:"00000000-0000-4000-8000-000000000001",status:"paid",orderStatus:"confirmed",
  paymentStatus:"paid",accessStatus:"active",finalAmountPaise:"899900",paidPaise:"899900"};

test("production domains and valid measurement ID only", () => {
  assert.equal(analyticsEnabled("www.avartacademy.in"), true);
  assert.equal(analyticsEnabled("avartacademy.in"), true);
  for (const host of ["localhost", "preview.vercel.app", "admin.avartacademy.in"]) assert.equal(analyticsEnabled(host), false);
  assert.equal(analyticsEnabled("www.avartacademy.in", ""), false);
});
test("only public routes are eligible: blog allowed; no search, checkout or account URLs", () => {
  for (const path of ["/", "/courses", "/courses/mah-aac-cet", "/about", "/privacy-policy", "/blog", "/blog/art-tips"]) assert.equal(publicPage(path),path);
  for (const path of ["", "/my-account", "/profile", "/my-courses/example", "/courses/example/checkout", "/courses/example?email=a", "/courses/example#token", "/api/v1/auth", "/blog/categories", "/blog/art-tips?email=a", "/blog/../secret", "/blog/art-tips/extra"]) assert.equal(publicPage(path),null);
  assert.equal(publicPage("/courses/"),"/courses");
});
test("one tag, deduped blog events, private checkout remains disabled; conversion flushes only on public navigation", () => {
  const scripts=[];
  globalThis.window=Object.assign(new EventTarget(),{
    location:{hostname:"www.avartacademy.in",origin:"https://www.avartacademy.in",pathname:"/"},
    localStorage:storage(),sessionStorage:storage(),
  });
  globalThis.document={referrer:"https://www.google.com/search?q=private",createElement:()=>({}),head:{appendChild:script=>scripts.push(script)}};
  const events=()=>window.dataLayer?.filter(args=>args[0]==="event")??[];
  const count=name=>events().filter(args=>args[1]===name).length;
  // Consent is initially absent; custom actions cannot initialize the tag.
  trackBlogArticleEvent("art-tips","blog_article_view");
  trackBlogCourseClick("art-tips","art-course",true);
  assert.equal(scripts.length,0);
  window.localStorage.setItem(CONSENT_KEY,"accepted");
  const visit=path=>{window.location.pathname=path;trackPublicPage(path);};
  visit("/");visit("/");visit("/blog");
  assert.equal(scripts.length,1);
  assert.equal(count("page_view"),2);
  assert.equal(count("blog_list_view"),1);
  const config=window.dataLayer.find(args=>args[0]==="config")[2];
  assert.equal(config.send_page_view,false);
  assert.equal(config.page_referrer,"https://www.google.com");
  visit("/blog/art-tips");
  trackBlogArticleEvent("art-tips","blog_article_view");
  trackBlogArticleEvent("art-tips","blog_article_view");
  trackBlogArticleEvent("art-tips","blog_article_engaged");
  trackBlogArticleEvent("art-tips","blog_article_engaged");
  assert.equal(count("blog_article_view"),1);
  assert.equal(count("blog_article_engaged"),1);
  trackBlogCourseClick("art-tips","art-course",true);
  trackBlogCourseClick("different-blog","art-course",true);
  assert.equal(count("blog_course_click"),1);
  assert.ok(window.sessionStorage.getItem(BLOG_ATTRIBUTION_KEY));
  visit("/courses/art-course");
  window.location.pathname="/courses/art-course/checkout";
  stopTracking();
  const before=events().length;
  queueBlogPurchase("art-course",paid);
  queueBlogPurchase("art-course",paid);
  assert.equal(events().length,before);
  assert.equal(window["ga-disable-G-TEST123"],true);
  visit("/my-courses");assert.equal(events().length,before);
  visit("/courses");visit("/");assert.equal(count("blog_course_purchase"),1);
  assert.equal(window["ga-disable-G-TEST123"],false);
  const purchase=events().find(args=>args[1]==="blog_course_purchase")[2];
  assert.deepEqual(purchase,{blog_slug:"art-tips",course_slug:"art-course",page_location:"https://www.avartacademy.in/courses",send_to:"G-TEST123"});
  assert.ok(!JSON.stringify(events()).includes(paid.orderId));
  // Once consent is withdrawn, any referral is deleted and no more events sent.
  visit("/blog/art-tips");
  trackBlogCourseClick("art-tips","art-course",true);
  window.localStorage.setItem(CONSENT_KEY,"declined");stopTracking();
  assert.equal(window.sessionStorage.getItem(BLOG_ATTRIBUTION_KEY),null);
  const afterDecline=events().length;
  trackBlogCourseClick("art-tips","art-course",true);queueBlogPurchase("art-course",paid);
  assert.equal(events().length,afterDecline);
  assert.equal(window.sessionStorage.getItem(BLOG_ATTRIBUTION_KEY),null);
});
test("only matching, recent, confirmed positive-value paid orders can queue a conversion", () => {
  const store=storage(), now=10000000;
  rememberBlogClick(store,"art-tips","art-course",now);
  for(const order of [
    {...paid,status:"pending"},{...paid,paymentStatus:"unpaid"},{...paid,accessStatus:"pending"},
    {...paid,orderStatus:"cancelled"},{...paid,finalAmountPaise:"0",paidPaise:"0"},
    {...paid,paidPaise:"1"},{...paid,orderId:"invalid"},
  ]) assert.equal(rememberVerifiedPurchase(store,"art-course",order,now+1),false);
  assert.equal(rememberVerifiedPurchase(store,"other-course",paid,now+1),false);
  assert.equal(rememberVerifiedPurchase(store,"art-course",paid,now+30*60*1000),false);
  rememberBlogClick(store,"second-article","art-course",now);
  assert.equal(rememberVerifiedPurchase(store,"art-course",paid,now+1),true);
  assert.equal(rememberVerifiedPurchase(store,"art-course",paid,now+1),false);
  const events=[];
  flushBlogPurchases(store,now+2,(...args)=>events.push(args));
  flushBlogPurchases(store,now+3,(...args)=>events.push(args));
  assert.deepEqual(events,[["second-article","art-course"]]);
  rememberBlogClick(store,"second-article","art-course",now+3);
  assert.equal(rememberVerifiedPurchase(store,"art-course",paid,now+4),false);
});
test("expired queued conversions are not reported; blocked storage cannot break checkout", () => {
  const store=storage(), now=10000000;
  rememberBlogClick(store,"art-tips","art-course",now);
  rememberVerifiedPurchase(store,"art-course",paid,now+1);
  flushBlogPurchases(store,now+1+30*60*1000,()=>assert.fail("expired"));
  const denied={getItem:()=>{throw Error("blocked")},setItem:()=>{throw Error("blocked")}};
  assert.equal(rememberBlogClick(denied,"art-tips","art-course",now),false);
  assert.equal(rememberVerifiedPurchase(denied,"art-course",paid,now),false);
  flushBlogPurchases(denied,now,()=>assert.fail("blocked"));
});
