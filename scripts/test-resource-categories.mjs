import test from "node:test";
import assert from "node:assert/strict";
import { resourceCategoryOptions, filterResources } from "../src/features/learning/resources/categories.ts";
const a = {id:"notes",name:"Study Notes",slug:"study-notes",displayOrder:2};
const b = {id:"pyq",name:"Previous Year Papers",slug:"previous-year-papers",displayOrder:1};
const resources = [
  {id:"1",title:"PYQ 2025",resourceType:"pdf",category:b},
  {id:"2",title:"PYQ 2026",resourceType:"pdf",category:b},
  {id:"3",title:"Colour theory",resourceType:"image",category:a},
  {id:"4",title:"Study site",resourceType:"link",category:null},
  {id:"5",title:"Legacy file",resourceType:"pdf"},
];
test("categories reflect only resources returned to this student, sorted with counts",()=>{
  assert.deepEqual(resourceCategoryOptions(resources).map(({id,count})=>[id,count]),[["all",5],["pyq",2],["notes",1],["uncategorized",2]]);
  assert.deepEqual(resourceCategoryOptions([]),[{id:"all",name:"All resources",count:0}]);
});
test("category, search and type are combined; legacy metadata stays visible",()=>{
  const ids = (categoryId,type,search) => filterResources(resources,{categoryId,type,search}).map(r=>r.id);
  assert.deepEqual(ids("pyq","pdf","2026"),["2"]);
  assert.deepEqual(ids("notes","pdf",""),[]);
  assert.deepEqual(ids("uncategorized","all",""),["4","5"]);
  assert.deepEqual(ids("all","all","study notes"),["3"]);
  assert.deepEqual(ids("all","all",""),["1","2","3","4","5"]);
});
