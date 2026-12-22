import { expect,it } from 'vitest';
import {randTimedPaymentPrice, RandTimedPriceChanged} from '../../supabase/functions/_shared/randTimedOffer';
const visitor='12345678-1234-4234-8234-123456789abc',token='12345678-1234-4234-8234-123456789abd';
const body={rand_offer_token:token,rand_variant:'b',rand_visitor:visitor,expected_amount:197};
const db=(expired=false)=>({rpc:async()=>({data:[{visitor_id:visitor,price:expired?497:197,full_price:497,expired}],error:null})});
it('keeps active price and better valid offers, rejects client price/deadline manipulation',async()=>{
 expect(await randTimedPaymentPrice(db(),body,'combo','rand',197)).toBe(197);
 expect(await randTimedPaymentPrice(db(),{...body,expected_amount:97},'combo','rand',97)).toBe(97);
 await expect(randTimedPaymentPrice(db(),{...body,expected_amount:1,expires_at:'2099-01-01',price:1},'combo','rand',197)).rejects.toBeInstanceOf(RandTimedPriceChanged);
});
it('requires explicit confirmation of 497 after expiry, before calling any gateway',async()=>{
 await expect(randTimedPaymentPrice(db(true),body,'combo','rand',197)).rejects.toMatchObject({amount:497});
 expect(await randTimedPaymentPrice(db(true),{...body,expected_amount:497},'combo','rand',97)).toBe(497);
});
it('does not change A or other products; rejects missing, mismatched and invalid tokens for B',async()=>{
 expect(await randTimedPaymentPrice(db(),{rand_variant:'a'},'combo','rand',197)).toBeNull();
 expect(await randTimedPaymentPrice(db(),{rand_variant:'b'},'combo','rand',197)).toBeNull();
 expect(await randTimedPaymentPrice(db(),{},'course','mixologia',797)).toBeNull();
 await expect(randTimedPaymentPrice(db(),{rand_variant:'b',rand_experiment:'rand-offer-v2'},'combo','rand',197)).rejects.toThrow('Valide');
 await expect(randTimedPaymentPrice(db(),{...body,rand_visitor:token},'combo','rand',197)).rejects.toThrow('não corresponde');
 await expect(randTimedPaymentPrice(db(),{...body,rand_offer_token:'bad'},'combo','rand',197)).rejects.toThrow('inválida');
 await expect(randTimedPaymentPrice(db(),body,'course','rand',197)).rejects.toThrow('somente');
});
