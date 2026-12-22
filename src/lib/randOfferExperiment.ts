import { readRandOfferAssignment, randOfferExperiment, type RandOfferAssignment } from '../../supabase/functions/_shared/randOfferAttribution';
export { readRandOfferAssignment, randOfferExperiment };

const storageKey = `drinkeros:${randOfferExperiment}`;
let assignment: RandOfferAssignment | undefined;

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

/** Manual review never overwrites the live assignment or joins its cohort. */
export function randOfferContext(pageKey: string | undefined, preview: string | null) {
  const previewVariant = pageKey === 'rand' && (preview === 'a' || preview === 'b') ? preview : undefined;
  return { previewVariant, assignment: pageKey === 'rand' && !previewVariant ? assignRandOffer() : undefined };
}
