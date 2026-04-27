import { describe, test } from "node:test";
import assert from "node:assert/strict";

/**
 * Pure function: resolves "auto" layout preference to a concrete layout
 * based on viewport aspect ratio.
 *
 * Threshold must match ASPECT_THRESHOLD in dual-terminal.tsx.
 * Threshold: ratio > 1.2 → horizontal (side-by-side), otherwise vertical (stacked).
 */
const ASPECT_THRESHOLD = 1.2

function resolveAutoLayout(viewportWidth: number, viewportHeight: number): "horizontal" | "vertical" {
  const ratio = viewportWidth / viewportHeight
  return ratio > ASPECT_THRESHOLD ? "horizontal" : "vertical"
}

describe("resolveAutoLayout", () => {
  test("wide viewport (1920x1080, ratio=1.78) → horizontal", () => {
    assert.equal(resolveAutoLayout(1920, 1080), "horizontal")
  })

  test("tall viewport (1080x1920, ratio=0.56) → vertical", () => {
    assert.equal(resolveAutoLayout(1080, 1920), "vertical")
  })

  test("square-ish boundary (1200x1000, ratio=1.2) → vertical (strict >)", () => {
    assert.equal(resolveAutoLayout(1200, 1000), "vertical")
  })

  test("near-boundary (1199x1000, ratio=1.199) → vertical", () => {
    assert.equal(resolveAutoLayout(1199, 1000), "vertical")
  })

  test("extreme ultrawide (3840x1080, ratio=3.56) → horizontal", () => {
    assert.equal(resolveAutoLayout(3840, 1080), "horizontal")
  })

  test("phone portrait (390x844, ratio=0.46) → vertical", () => {
    assert.equal(resolveAutoLayout(390, 844), "vertical")
  })
})
