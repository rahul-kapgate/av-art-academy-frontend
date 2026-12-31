import type { NextConfig } from "next";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:5000";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,

  async rewrites() {
    const api = API_BASE_URL.replace(/\/+$/, "");
    const paths = [
      "/api/v1/free-mock-tests",
      "/api/v1/me/free-mock-tests",
      "/api/v1/me/free-mock-tests/:testId",
      "/api/v1/me/free-mock-tests/:testId/:path*",
      "/api/v1/reviews/home",
      "/api/v1/courses/:courseId/reviews",
      "/api/v1/courses/:courseId/reviews/summary",
      "/api/v1/me/courses/:courseId/review",
      "/api/v1/affiliate-products",
      "/api/v1/affiliate-products/categories",
      "/api/v1/affiliate-products/:id",
      "/api/v1/affiliate-products/:id/click",
      "/api/v1/me/courses/:courseId/assessments/:path*",
      "/api/v1/masterclasses",
      "/api/v1/masterclasses/mine",
      "/api/v1/masterclasses/:id/access/:action",
      "/api/v1/masterclasses/by-slug/:slug",
      "/api/v1/masterclasses/:id/enrollment",
      "/api/v1/masterclasses/:id/enroll",
      "/api/v1/masterclasses/:id/checkout",
      "/api/v1/masterclasses/:id/coupon/validate",
      "/api/v1/me/courses/by-slug/:slug",
      "/api/v1/me/courses/:courseId/modules",
      "/api/v1/me/courses/:courseId/resources",
      "/api/v1/me/courses/:courseId/resources/:resourceId/access",
      "/api/v1/me/courses/:courseId/resources/:resourceId/file",
      "/api/v1/me/courses/:courseId/mock-tests",
      "/api/v1/me/courses/:courseId/mock-tests/attempts",
      "/api/v1/me/courses/:courseId/mock-tests/attempts/:attemptId",
      "/api/v1/me/courses/:courseId/mock-tests/attempts/:attemptId/questions/:questionId",
      "/api/v1/me/courses/:courseId/mock-tests/attempts/:attemptId/questions/:questionId/image",
      "/api/v1/me/courses/:courseId/mock-tests/attempts/:attemptId/submit",
      "/api/v1/me/courses/:courseId/mock-tests/attempts/:attemptId/result",
      "/api/v1/me/courses/:courseId/pyq-tests",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts/:attemptId",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts/:attemptId/questions/:questionId",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts/:attemptId/questions/:questionId/image",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts/:attemptId/submit",
      "/api/v1/me/courses/:courseId/pyq-tests/attempts/:attemptId/result",
      "/api/v1/me/courses/:courseId/video-lessons",
      "/api/v1/me/courses/:courseId/video-lessons/lectures/:lectureId",
      "/api/v1/me/courses/:courseId/video-lessons/lectures/:lectureId/progress",
      "/api/v1/me/courses/:courseId/video-lessons/lectures/:lectureId/thumbnail",
      "/api/v1/auth/:path*",
      "/api/v1/me/profile",
      "/api/v1/me/profile/picture",
      "/api/v1/me/profile/email/request",
      "/api/v1/me/profile/email/verify",
      "/api/v1/me/payments",
      "/api/v1/me/payments/transactions",
      "/api/v1/me/payments/:paymentId/receipt",
      "/api/v1/me/performance",
      "/api/v1/me/performance/tests",
      "/api/v1/me/security",
      "/api/v1/me/security/password",
      "/api/v1/me/security/sessions/revoke-others",
      "/api/v1/me/security/sessions/:sessionId",
      "/api/v1/me/enrollments",
      "/api/v1/me/enrollments/:courseId",
      "/api/v1/courses/:courseId/enroll",
      "/api/v1/courses/:courseId/coupon/validate",
      "/api/v1/courses/:courseId/checkout",
      "/api/v1/checkout/verify",
      "/api/v1/checkout/:orderId",
      "/api/v1/checkout/:orderId/reconcile",
      "/api/v1/courses/:courseId/modules",
      "/api/v1/me/courses/:courseId/live-tests",
      "/api/v1/me/courses/:courseId/live-tests/:testId",
      "/api/v1/me/courses/:courseId/live-tests/:testId/attempt",
      "/api/v1/me/courses/:courseId/live-tests/:testId/attempt/questions/:questionId",
      "/api/v1/me/courses/:courseId/live-tests/:testId/attempt/questions/:questionId/image",
      "/api/v1/me/courses/:courseId/live-tests/:testId/attempt/submit",
      "/api/v1/me/courses/:courseId/live-tests/:testId/attempt/result",
      "/api/v1/me/courses/:courseId/live-tests/:testId/analysis",
      "/api/v1/me/courses/:courseId/live-tests/:testId/leaderboard",
    ];
    return paths.map((path) => ({
      source: path,
      destination: `${api}${path}`,
    }));
  },

  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
