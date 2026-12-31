export interface LearningModule {
  moduleId: string;
  name: string;
  slug: string;
  displayOrder: number;
}
export interface LearningCourse {
  course: { id: string; slug: string; title: string };
  enrollment: { id: string; startsAt: string; expiresAt: string | null };
  modules: LearningModule[];
}
export interface LearningResourceCategory {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
}
export interface LearningResource {
  id: string;
  title: string;
  description: string | null;
  resourceType: "pdf" | "image" | "link";
  category?: LearningResourceCategory | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  displayOrder: number;
}
export interface ResourceAccess {
  url: string;
  expiresIn: number | null;
  download: boolean;
}
