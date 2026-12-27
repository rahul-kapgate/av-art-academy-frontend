import { apiRequest } from "@/src/lib/api/client";

export type VideoProgress = {
  positionSeconds: number;
  observedDurationSeconds: number | null;
  completedAt: string | null;
  updatedAt: string | null;
};
export type LectureSummary = {
  id: string;
  title: string;
  description: string | null;
  displayOrder: number;
  durationSeconds: number | null;
  hasThumbnail: boolean;
  progress: VideoProgress;
};
export type Lecture = LectureSummary & {
  sectionId: string;
  videoProvider: string;
  videoId: string;
  embedUrl: string;
  mediaVersion: string;
};
export type VideoSection = {
  id: string;
  title: string;
  description: string | null;
  displayOrder: number;
  lectures: LectureSummary[];
};
export type VideoLibrary = {
  sections: VideoSection[];
  summary: { totalLectures: number; completedLectures: number; lastLectureId: string | null };
};
export type ProgressChange = {
  positionSeconds?: number;
  observedDurationSeconds?: number;
  completed?: boolean;
};

const base = (courseId: string) => `/me/courses/${encodeURIComponent(courseId)}/video-lessons`;
const lecture = (courseId: string, lectureId: string) => `${base(courseId)}/lectures/${encodeURIComponent(lectureId)}`;

export const videoApi = {
  list(courseId: string, signal?: AbortSignal) {
    return apiRequest<VideoLibrary>({ method: "GET", url: base(courseId), requiresAuth: true, signal });
  },
  get(courseId: string, id: string, signal?: AbortSignal) {
    return apiRequest<{ lecture: Lecture }>({ method: "GET", url: lecture(courseId, id), requiresAuth: true, signal });
  },
  save(courseId: string, id: string, mediaVersion: string, change: ProgressChange, signal?: AbortSignal) {
    return apiRequest<{ lectureId: string; progress: VideoProgress }>({
      method: "PATCH", url: `${lecture(courseId, id)}/progress`, data: { mediaVersion, ...change }, requiresAuth: true, signal,
    });
  },
  thumbnail(courseId: string, id: string, signal?: AbortSignal) {
    return apiRequest<{ url: string; expiresIn: number }>({ method: "GET", url: `${lecture(courseId, id)}/thumbnail`, requiresAuth: true, signal });
  },
};
