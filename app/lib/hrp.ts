import raw from "@/data/hrp_results.json";
import type { GroupId } from "@/lib/groups";

// HRP weights, the 2022-2023 validation results, the 2024-2025 final test results and the model's test accuracy,
// all copied from results/ by `npm run update-results`.
export type Outcome = { ann_return: number; ann_vol: number; max_drawdown: number; end_value_100: number };
export type Period = { hrp: Outcome; equalWeight: Outcome; reference: ({ label: string } & Outcome) | null; years: string };

const data = raw as unknown as {
  train_range: [string, string];
  val_range: [string, string];
  test_range: [string, string];
  weights: Record<string, Record<string, number>>;
  validation: Record<string, { hrp: Outcome; equal_weight: Outcome }>;
  reference: ({ label: string } & Outcome) | null;
  test: Record<string, { hrp: Outcome; equal_weight: Outcome }>;
  test_reference: ({ label: string } & Outcome) | null;
  model: {
    n_test: number;
    accuracy: number;
    within_one: number;
    macro_f1: number;
    macro_f1_ci: [number, number];
    over_risk: number;
    severe_over_risk: number;
  };
};

const years = (range: [string, string]) => `${range[0].slice(0, 4)} to ${range[1].slice(0, 4)}`;
export const TRAIN_YEARS = years(data.train_range);
export const VAL_YEARS = years(data.val_range);
export const TEST_YEARS = years(data.test_range);

// Fund weights (share of the invested money, in percent), biggest first.
export function fundWeights(groupId: GroupId): { ticker: string; percent: number }[] {
  const mine = data.weights[String(groupId)];
  if (!mine) return [];
  return Object.entries(mine)
    .map(([ticker, weight]) => ({ ticker, percent: weight * 100 }))
    .filter((item) => item.percent > 0)
    .sort((a, b) => b.percent - a.percent);
}

// The 2022-2023 years, used to check the mix before the final test.
export function validationFor(groupId: GroupId): Period | null {
  const mine = data.validation[String(groupId)];
  return mine ? { hrp: mine.hrp, equalWeight: mine.equal_weight, reference: data.reference, years: VAL_YEARS } : null;
}

// The 2024-2025 years, kept locked until the single final test.
export function testFor(groupId: GroupId): Period | null {
  const mine = data.test[String(groupId)];
  return mine ? { hrp: mine.hrp, equalWeight: mine.equal_weight, reference: data.test_reference, years: TEST_YEARS } : null;
}

// How well the served model placed households it had never seen (the final test).
export const MODEL_CHECK = data.model;
