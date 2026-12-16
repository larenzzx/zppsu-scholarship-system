import type { SawCriterionKey, SawWeights } from "../types/decisionSupport"

// Mirrors server/src/services/sawRanking.ts (criteria, cost/benefit type and default weights)
export const SAW_WEIGHT_FIELDS: ReadonlyArray<{
  readonly key: SawCriterionKey
  readonly label: string
  readonly hint: string
}> = [
  { key: "gwa", label: "GWA", hint: "Cost: a lower GWA (1.00 best) scores higher" },
  { key: "income", label: "Family income", hint: "Cost: lower monthly income scores higher" },
  { key: "sector", label: "Priority sectors", hint: "Benefit: more target sectors scores higher" },
  { key: "household", label: "Household size", hint: "Benefit: a larger household scores higher" },
]

export const DEFAULT_SAW_WEIGHTS: SawWeights = { gwa: 0.35, income: 0.35, sector: 0.2, household: 0.1 }

export const formatWeightsSummary = (weights: SawWeights): string =>
  SAW_WEIGHT_FIELDS.map((f) => `${f.label} ${Math.round(weights[f.key] * 100)}%`).join(" · ")
