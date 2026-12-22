import { beforeEach, afterEach, expect, it, vi } from 'vitest';
const id = '12345678-1234-4234-8234-123456789abc';
function storage() { const data = new Map<string,string>(); return {getItem: vi.fn((key:string)=>data.get(key)??null),setItem:vi.fn((key:string,value:string)=>{data.set(key,value);}),clear:()=>data.clear()}; }
beforeEach(() => { vi.stubGlobal('localStorage',storage()); vi.stubGlobal('sessionStorage',storage()); vi.resetModules(); });
afterEach(() => {vi.restoreAllMocks();vi.unstubAllGlobals();});
it('assigns both halves and retains the same visitor on return and module reload', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.2);
  const first = await import('./randOfferExperiment');
  const a = first.assignRandOffer();
  expect(a?.rand_variant).toBe('a');
  expect(first.assignRandOffer()).toEqual(a);
  vi.resetModules();
  vi.spyOn(Math, 'random').mockReturnValue(0.8);
  expect((await import('./randOfferExperiment')).assignRandOffer()).toEqual(a);
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  expect((await import('./randOfferExperiment')).assignRandOffer()?.rand_variant).toBe('b');
});
it('recovers a valid assignment from session storage if local storage is corrupt', async () => {
  localStorage.setItem('drinkeros:rand-offer-v1', '{bad');
  sessionStorage.setItem('drinkeros:rand-offer-v1', JSON.stringify({rand_variant:'b', rand_visitor:id}));
  expect((await import('./randOfferExperiment')).assignRandOffer()).toEqual({rand_variant:'b', rand_visitor:id});
});
it('keeps an in-memory assignment when both stores are unavailable', async () => {
  for(const store of [localStorage,sessionStorage]) {vi.mocked(store.getItem).mockImplementation(()=>{throw Error('blocked');});vi.mocked(store.setItem).mockImplementation(()=>{throw Error('blocked');});}
  const m = await import('./randOfferExperiment');
  expect(m.assignRandOffer()).toEqual(m.assignRandOffer());
});

it('opens B directly for review without assigning, overwriting storage or attributing a purchase', async () => {
  localStorage.setItem('drinkeros:rand-offer-v1', JSON.stringify({rand_variant:'a',rand_visitor:id}));
  const m=await import('./randOfferExperiment');
  expect(m.randOfferContext('rand','b')).toEqual({previewVariant:'b',assignment:undefined});
  expect(localStorage.getItem('drinkeros:rand-offer-v1')).toContain('"rand_variant":"a"');
  expect(m.randOfferContext('rand',null).assignment?.rand_variant).toBe('a');
  expect(m.randOfferContext('mixologia','b')).toEqual({previewVariant:undefined,assignment:undefined});
});
