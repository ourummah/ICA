// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkComplete,
  fakeStepTranslator,
  getStepTranslator,
  STEP_TRANSLATE_SYSTEM,
} from "./ssop-translate";
import { TranslationUnavailable } from "./translate";

afterEach(() => vi.unstubAllEnvs());

const steps = [
  { stepNo: 1, title: "Rinse", instructions: "Rinse top to bottom." },
  { stepNo: 2, title: "ATP swab", instructions: "Enter the reading. Pass if 150 or lower." },
];

describe("SSOP step translator", () => {
  it("tells the model to keep numbers and chemicals and add nothing", () => {
    expect(STEP_TRANSLATE_SYSTEM).toMatch(/faithfully/);
    expect(STEP_TRANSLATE_SYSTEM).toMatch(/add nothing/);
    expect(STEP_TRANSLATE_SYSTEM).toMatch(/numbers, units/);
  });

  it("rejects an answer that drops a step", () => {
    expect(() => checkComplete(steps, [{ stepNo: 1, title: "Banlawan", instructions: "" }])).toThrow(
      /Step 2/,
    );
    expect(checkComplete(steps, [...steps].reverse()).map((s) => s.stepNo)).toEqual([1, 2]);
  });

  it("uses the labelled stand-in only with no key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("AI_TRANSLATE_FAKE", "true");
    expect(getStepTranslator()).toBe(fakeStepTranslator);
    expect((await fakeStepTranslator.translateSteps(steps, "tl"))[0].title).toBe("[test tl] Rinse");
    vi.stubEnv("AI_TRANSLATE_FAKE", "");
    expect(() => getStepTranslator()).toThrow(TranslationUnavailable);
  });
});
