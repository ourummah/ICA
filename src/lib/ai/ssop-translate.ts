import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

import { LANGUAGE_NAMES, TranslationUnavailable } from "./translate";

export const STEP_LANGUAGES = ["tl", "id"] as const;
export type StepLanguage = (typeof STEP_LANGUAGES)[number];

export interface StepText {
  stepNo: number;
  title: string;
  instructions: string;
}

const outputSchema = z.object({
  steps: z.array(z.object({ stepNo: z.number().int(), title: z.string(), instructions: z.string() })),
});

export const STEP_TRANSLATE_SYSTEM = `You translate cleaning instructions (SSOP steps) for cleaners in a meat processing plant from English into their own language.

Rules:
- Translate faithfully. Keep each step's meaning and every instruction; add nothing and leave nothing out.
- Use plain, everyday words a cleaner would use on the night shift. Keep it short.
- Keep chemical names, product names, equipment names, numbers, units, step numbers and codes exactly as written. Common workplace loanwords (foam, sanitiser, ATP, swab, scraper) may stay in English when that is what workers say.
- Do not give safety advice or explanations of your own.

Return JSON: {"steps": [{"stepNo", "title", "instructions"}]} with one entry for every step you were given, in the same order.`;

export interface StepTranslator {
  translateSteps(steps: StepText[], language: StepLanguage): Promise<StepText[]>;
}

/** Claude-backed. Server-only: the API key never reaches the browser (CLAUDE.md). */
export function claudeStepTranslator(): StepTranslator {
  if (!process.env.ANTHROPIC_API_KEY) throw new TranslationUnavailable("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic({ timeout: 120_000, maxRetries: 2 });
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
  return {
    async translateSteps(steps, language) {
      const response = await client.beta.messages.parse({
        model,
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(outputSchema) },
        system: STEP_TRANSLATE_SYSTEM,
        messages: [
          {
            role: "user",
            content: `Translate into ${LANGUAGE_NAMES[language]}.\n\n<steps>\n${JSON.stringify(steps, null, 2)}\n</steps>`,
          },
        ],
      });
      if (response.stop_reason === "refusal") throw new Error("Translation was declined");
      const out = response.parsed_output?.steps;
      if (!out) throw new Error(`No translation returned (stop reason ${response.stop_reason})`);
      return checkComplete(steps, out);
    },
  };
}

/** Every input step must come back once, with a title. A partial answer is rejected, not saved. */
export function checkComplete(input: StepText[], output: StepText[]): StepText[] {
  const byNo = new Map(output.map((s) => [s.stepNo, s]));
  return input.map((s) => {
    const t = byNo.get(s.stepNo);
    if (!t || !t.title.trim()) throw new Error(`Step ${s.stepNo} was not translated`);
    return { stepNo: s.stepNo, title: t.title.trim(), instructions: t.instructions.trim() };
  });
}

/** Stand-in for automated tests only (AI_TRANSLATE_FAKE=true, no key). Clearly marked. */
export const fakeStepTranslator: StepTranslator = {
  async translateSteps(steps, language) {
    return steps.map((s) => ({
      stepNo: s.stepNo,
      title: `[test ${language}] ${s.title}`,
      instructions: s.instructions ? `[test ${language}] ${s.instructions}` : "",
    }));
  },
};

export function getStepTranslator(): StepTranslator {
  if (!process.env.ANTHROPIC_API_KEY && process.env.AI_TRANSLATE_FAKE === "true") return fakeStepTranslator;
  return claudeStepTranslator();
}
