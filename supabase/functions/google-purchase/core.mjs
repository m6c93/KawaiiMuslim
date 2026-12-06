export const pkg='com.kawaiimuslimworld.android';
export function validate(sub,owner,now,testMode=false){
 if(!/^[a-f0-9]{64}$/.test(owner)||sub.externalAccountIdentifiers?.obfuscatedExternalAccountId!==owner)
   throw Error('owner');
 if(Boolean(sub.testPurchase)!==testMode || sub.linkedPurchaseToken)throw Error('unsupported purchase');
 const [item]=sub.lineItems||[];
 if(sub.lineItems?.length!==1||!/^kmw_family_[123]$/.test(item?.productId)||
    item.offerDetails?.basePlanId!=='monthly'||!item.autoRenewingPlan)throw Error('product');
 const expiry=Date.parse(item.expiryTime);
 const trial=!!item.offerPhase?.freeTrial;
 const state=sub.subscriptionState;
 const active=Number.isFinite(expiry)&&expiry>now&&['SUBSCRIPTION_STATE_ACTIVE','SUBSCRIPTION_STATE_IN_GRACE_PERIOD','SUBSCRIPTION_STATE_CANCELED'].includes(state);
 // Unknown offer phases must never unlock paid-only features.
 if(active&&item.offerDetails.offerId&&!item.offerPhase)throw Error('missing phase');
 return {product:item.productId,expires_at:new Date(Number.isFinite(expiry)?expiry:now).toISOString(),
   status:active?(trial?'trialing':'active'):'inactive',cancelled:!item.autoRenewingPlan.autoRenewEnabled,
   acknowledge:active&&sub.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING'};
}
