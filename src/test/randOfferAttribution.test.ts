import { expect, it } from 'vitest';
import { randPaymentAttribution, readRandOfferAssignment } from '../../supabase/functions/_shared/randOfferAttribution';
const visitor = '12345678-1234-4234-8234-123456789abc';
it.each(['a','b'])('preserves variant %s from checkout through gateway metadata to purchase metadata', (variant) => {
  const fromUrl = readRandOfferAssignment(variant,visitor);
  const gatewayMetadata = {product_slug:'rand',...randPaymentAttribution('combo','rand',{...fromUrl!,rand_experiment:'rand-offer-v2'})};
  expect(randPaymentAttribution('combo',gatewayMetadata.product_slug,gatewayMetadata,true)).toEqual({rand_experiment:'rand-offer-v2',rand_variant:variant,rand_visitor:visitor});
});
it('ignores unrelated products, unknown experiments and malformed attribution without affecting checkout', () => {
  const input = {rand_variant:'a',rand_visitor:visitor};
  expect(randPaymentAttribution('course','rand',input)).toEqual({});
  expect(randPaymentAttribution('combo','business',input)).toEqual({});
  expect(randPaymentAttribution('combo','rand',input,true)).toEqual({});
  for(const value of ['-'.repeat(36),'not-a-uuid',null]) expect(randPaymentAttribution('combo','rand',{...input,rand_visitor:value})).toEqual({});
  expect(randPaymentAttribution('combo','rand',{...input,rand_variant:'c'})).toEqual({});
});

it('retains attribution on legacy v1 webhook retries',()=>{
 const input={rand_experiment:'rand-offer-v1',rand_variant:'b',rand_visitor:visitor};
 expect(randPaymentAttribution('combo','rand',input,true)).toEqual(input);
});

it('preserves legacy checkout phase when old pages send no experiment field',()=>{
 expect(randPaymentAttribution('combo','rand',{rand_variant:'a',rand_visitor:visitor})).toEqual({rand_experiment:'rand-offer-v1',rand_variant:'a',rand_visitor:visitor});
});
