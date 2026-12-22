export const randOfferExperiment = 'rand-offer-v1';

type RandOfferAssignment = {
  rand_variant: 'a' | 'b';
  rand_visitor: string;
};

const storageKey = `drinkeros:${randOfferExperiment}`;
let assignment: RandOfferAssignment | undefined;

export function readRandOfferAssignment(variant: unknown, visitor: unknown): RandOfferAssignment | undefined {
  if ((variant === 'a' || variant === 'b') && typeof visitor === 'string' && /^[a-f0-9-]{36}$/i.test(visitor)) {
    return { rand_variant: variant, rand_visitor: visitor };
  }
}

export function assignRandOffer(): RandOfferAssignment | undefined {
  if (typeof window === 'undefined') return undefined;
  if (assignment) return assignment;
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try {
      const saved = JSON.parse(storage().getItem(storageKey) ?? 'null');
      assignment = readRandOfferAssignment(saved?.rand_variant, saved?.rand_visitor);
      if (assignment) return assignment;
    } catch { /* storage may be unavailable */ }
  }
  assignment = {
    rand_variant: Math.random() < 0.5 ? 'a' : 'b',
    rand_visitor: crypto.randomUUID(),
  };
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try { storage().setItem(storageKey, JSON.stringify(assignment)); } catch { /* keep the in-memory value */ }
  }
  return assignment;
}
