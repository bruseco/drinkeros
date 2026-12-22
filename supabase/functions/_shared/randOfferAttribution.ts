export const randOfferExperiment = 'rand-offer-v2';
export type RandOfferAssignment = { rand_variant: 'a' | 'b'; rand_visitor: string };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function readRandOfferAssignment(variant: unknown, visitor: unknown): RandOfferAssignment | undefined {
  if ((variant === 'a' || variant === 'b') && typeof visitor === 'string' && uuid.test(visitor)) {
    return { rand_variant: variant, rand_visitor: visitor.toLowerCase() };
  }
}

// Attribution is descriptive only; it never chooses a product, price or discount.
export function randPaymentAttribution(type: unknown, slug: unknown, input: Record<string, unknown>, fromGateway = false) {
  if (type !== 'combo' || slug !== 'rand' || (fromGateway && !['rand-offer-v1',randOfferExperiment].includes(String(input.rand_experiment)))) return {};
  const experiment = input.rand_experiment ?? 'rand-offer-v1';
  if (!['rand-offer-v1',randOfferExperiment].includes(String(experiment))) return {};
  const assignment = readRandOfferAssignment(input.rand_variant, input.rand_visitor);
  return assignment ? { rand_experiment: experiment, ...assignment } : {};
}
