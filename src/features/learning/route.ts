// The URL is authoritative for the learning workspace. The optional catch-all
// page is shared by all modules, so server route props may belong to an older
// RSC payload during client-side navigation.
export type LearningRoute = { slug: string; moduleSlug?: string };

export function parseLearningPath(pathname: string | null): LearningRoute | null {
  if (!pathname) return null;
  const parts = pathname.replace(/\/+$/, "").split("/");
  if (parts[0] !== "" || parts[1] !== "my-courses" || !parts[2] || parts.slice(2).some(part => !part)) {
    return null;
  }
  try {
    const slug = decodeURIComponent(parts[2]);
    const moduleSlug = parts.length > 3 ? parts.slice(3).map(decodeURIComponent).join("/") : undefined;
    return { slug, moduleSlug };
  } catch {
    // A malformed encoded URL must not produce a request for another course.
    return null;
  }
}

export function selectLearningModule<T extends { slug: string }>(modules: readonly T[], moduleSlug?: string): T | undefined {
  // An explicitly requested disabled or unknown module must never fall back
  // silently to Resources or another enabled module.
  return moduleSlug === undefined ? modules[0] : modules.find(module => module.slug === moduleSlug);
}
