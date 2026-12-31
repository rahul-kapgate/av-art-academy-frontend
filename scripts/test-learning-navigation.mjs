import test from "node:test";
import assert from "node:assert/strict";
import { parseLearningPath, selectLearningModule } from "../src/features/learning/route.ts";

const course = "mah-aac-cet-complete-entrance-exam-preparation";
const base = "/my-courses/" + course;
const slugs = ["resources", "mock-tests", "pyq-tests", "video-lessons", "live-tests", "assessments"];
const modules = slugs.map((slug, index) => ({ slug, moduleId: String(index) }));

test("all six direct module URLs resolve to their matching tab", () => {
  for (const slug of slugs) {
    const route = parseLearningPath(base + "/" + slug);
    assert.deepEqual(route, { slug: course, moduleSlug: slug });
    assert.equal(selectLearningModule(modules, route.moduleSlug)?.slug, slug);
  }
});

test("course root selects the first enabled module, not a hardcoded Resources tab", () => {
  const route = parseLearningPath(base);
  assert.equal(route.slug, course);
  assert.equal(route.moduleSlug, undefined);
  assert.equal(selectLearningModule(modules.slice(1), route.moduleSlug)?.slug, "mock-tests");
  assert.equal(selectLearningModule([], route.moduleSlug), undefined);
});

test("pathname changes, including simulated Back and Forward, select the current module", () => {
  for (const slug of ["resources", "assessments", "pyq-tests", "assessments", "pyq-tests", "video-lessons"]) {
    const { moduleSlug } = parseLearningPath(base + "/" + slug);
    assert.equal(selectLearningModule(modules, moduleSlug)?.slug, slug);
  }
});

test("disabled and unknown module URLs never fall back to another module", () => {
  assert.equal(selectLearningModule(modules.filter(m => m.slug !== "assessments"), "assessments"), undefined);
  assert.equal(selectLearningModule(modules, "not-a-module"), undefined);
  assert.equal(selectLearningModule(modules, parseLearningPath(base + "/resources/other").moduleSlug), undefined);
});

test("encoded segments and trailing slashes are decoded safely", () => {
  assert.deepEqual(parseLearningPath("/my-courses/art%20course/pyq%2Dtests/"), { slug: "art course", moduleSlug: "pyq-tests" });
  assert.deepEqual(parseLearningPath(base + "/"), { slug: course, moduleSlug: undefined });
  assert.deepEqual(parseLearningPath("/my-courses/different-course/resources"), { slug: "different-course", moduleSlug: "resources" });
});

test("unrelated, missing and malformed course paths are rejected", () => {
  for (const path of [null, "", "/", "/courses/art/resources", "/my-courses", "/my-courses/", "/my-courses//resources", "/my-courses/%ZZ/resources", base + "/%ZZ"]) {
    assert.equal(parseLearningPath(path), null);
  }
});
