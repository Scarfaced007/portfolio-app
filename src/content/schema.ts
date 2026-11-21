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
  /** Optional deep dive at /work/<slug> */
  caseSlug: z.string().optional(),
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
  caseSlug: z.string().optional(),
  tags: z.array(z.string()),
  visual: visualSchema,
  links: z
    .array(z.object({ label: z.string(), href: z.url() }))
    .default([]),
});

/**
 * A case study is the long form behind a card: the constraint, the decision,
 * the rejected alternative and what it cost. All fields required — a case
 * study that skips its trade-offs is marketing, not engineering.
 */
export const caseDecisionSchema = z.object({
  /** What was chosen, phrased as a decision and not a feature. */
  choice: z.string(),
  why: z.string(),
  /** The thing this cost. Required: no decision is free. */
  tradeoff: z.string(),
});

export const caseStudySchema = z.object({
  id: z.string(),
  slug: z.string(),
  kicker: z.string(),
  title: z.string(),
  subtitle: z.string(),
  period: z.string(),
  role: z.string(),
  org: z.string(),
  order: z.number(),
  accentMetric: z.object({ value: z.string(), label: z.string() }),
  problem: z.object({
    heading: z.string(),
    body: z.string(),
    pullQuote: z.string(),
  }),
  constraints: z.array(z.object({ title: z.string(), body: z.string() })).min(2),
  decisions: z.array(caseDecisionSchema).min(2),
  build: z.array(z.string()).min(1),
  outcome: z.object({
    heading: z.string(),
    body: z.string(),
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).min(1),
  }),
  lessons: z.array(z.string()).min(1),
  relatedVisual: visualSchema,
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
export type CaseStudy = z.infer<typeof caseStudySchema>;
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
