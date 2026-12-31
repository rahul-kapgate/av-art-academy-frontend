import type { LearningResource, LearningResourceCategory } from "../types";

export type ResourceCategoryOption = { id: string; name: string; count: number };
export function resourceCategoryOptions(resources: LearningResource[]): ResourceCategoryOption[] {
  const groups = new Map<string, LearningResourceCategory & { count: number }>();
  let uncategorized = 0;
  for (const resource of resources) {
    const category = resource.category;
    if (!category?.id) { uncategorized++; continue; }
    const row = groups.get(category.id);
    if (row) row.count++;
    else groups.set(category.id, {...category,count:1});
  }
  return [
    {id:"all",name:"All resources",count:resources.length},
    ...[...groups.values()].sort((a,b)=>a.displayOrder-b.displayOrder || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
      .map(({id,name,count})=>({id,name,count})),
    ...(uncategorized ? [{id:"uncategorized",name:"Uncategorized",count:uncategorized}] : []),
  ];
}
export function filterResources(resources: LearningResource[], {categoryId,type,search}: {
  categoryId: string; type: "all" | LearningResource["resourceType"]; search: string;
}) {
  const term = search.trim().toLowerCase();
  return resources.filter(resource =>
    (categoryId === "all" || (resource.category?.id ?? "uncategorized") === categoryId) &&
    (type === "all" || resource.resourceType === type) &&
    `${resource.title} ${resource.description ?? ""} ${resource.category?.name ?? ""}`.toLowerCase().includes(term)
  );
}
