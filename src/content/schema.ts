/**
 * Content is data, not markup. Every string on the site comes from here,
 * validated at build time by the zod schemas — so a typo in a year or a
 * missing metric fails the build instead of shipping silently.
 */
import { z } from "zod";

export const metricSchema = z.object({
  /** Displayed value, e.g. "−50%" */
  value: z.string(),
  /** Value used by the count-up animation, e.g. 50 */
  countTo: z.number().optional(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().int().min(0).max(3).default(0),
  label: z.string(),
});

export const visualSchema = z.enum([
  "hmi-alert",
  "gateway",
  "latency",
  "ui-mock",
  "embedding",
  "deepfake",
]);

export const experienceSchema = z.object({
  id: z.string(),
  role: z.string(),
  company: z.string(),
  location: z.string(),
  period: z.string(),
  /** ISO-ish sort key: newest first */
  order: z.number(),
  hook: z.string(),
  tabs: z
    .array(
      z.object({
        label: z.string(),
        body: z.string(),
        tags: z.array(z.string()),
        visual: visualSchema,
      }),
    )
    .min(1),
});

export const researchSchema = z.object({
  id: z.string(),
  title: z.string(),
  org: z.string(),
  period: z.string(),
  order: z.number(),
  hook: z.string(),
  body: z.string(),
  tags: z.array(z.string()),
  visual: visualSchema,
  links: z
    .array(z.object({ label: z.string(), href: z.url() }))
    .default([]),
});

export const skillGroupSchema = z.object({
  title: z.string(),
  items: z.array(z.string()),
});

export const credentialSchema = z.object({
  title: z.string(),
  place: z.string(),
  score: z.string().optional(),
  year: z.string(),
});

export type Metric = z.infer<typeof metricSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Research = z.infer<typeof researchSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type Credential = z.infer<typeof credentialSchema>;
export type VisualKind = z.infer<typeof visualSchema>;

/** Parse + freeze so a malformed entry breaks the build loudly. */
export function defineCollection<T>(
  schema: z.ZodType<T>,
  rows: readonly unknown[],
  label = "collection",
): readonly T[] {
  return Object.freeze(
    rows.map((row, i) => {
      const result = schema.safeParse(row);
      if (!result.success) {
        throw new Error(`[content:${label}] entry #${i} invalid: ${result.error.message}`);
      }
      return result.data;
    }),
  );
}
