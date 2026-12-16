package com.kawaiimuslimworld.android;

import android.webkit.WebView;
import androidx.webkit.*;
import com.android.billingclient.api.*;
import java.util.*;
import org.json.JSONObject;

// Only the top-level account page can open Play. No purchase grants access locally.
final class Play {
    final World host;
    final WebView web;
    final BillingClient billing;
    JavaScriptReplyProxy page;
    String owner;
    final Map<String,BillingFlowParams.ProductDetailsParams> offers=new HashMap<>();
    final List<String> ids=Arrays.asList("kmw_family_1","kmw_family_2","kmw_family_3");
    Play(World h,WebView w){
        host=h;web=w;
        billing=BillingClient.newBuilder(host).setListener(this::deliver)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
        WebViewCompat.addWebMessageListener(web,"KMWPlay",Collections.singleton(Routes.ORIGIN),
          (v,m,o,main,r)->{
            if(!main||!account()||m.getType()!=WebMessageCompat.TYPE_STRING)return;
            try{
                JSONObject input=new JSONObject(m.getData());
                String action=input.getString("action");
                if(action.equals("manage")){
                    android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_VIEW,
                        android.net.Uri.parse("https://play.google.com/store/account/subscriptions"));
                    intent.setPackage("com.android.vending");
                    try{host.startActivity(intent);}
                    catch(android.content.ActivityNotFoundException e){
                        r.postMessage("{\"manageUnavailable\":true}");
                    }
                    return;
                }
                String key=input.getString("owner");
                if(!key.matches("[0-9a-f]{64}"))return;
                if(action.equals("connect")){
                    page=r;owner=key;offers.clear();
                    if(billing.isReady()){restore();return;}
                    billing.startConnection(new BillingClientStateListener(){
                        public void onBillingSetupFinished(BillingResult result){
                            if(ok(result))restore();else message("error","");
                        }
                        public void onBillingServiceDisconnected(){message("error","");}
                    });
                }else if(key.equals(owner)&&page==r){
                    if(action.equals("offers"))prices();
                    if(action.equals("restore"))restore();
                    if(action.equals("buy")){
                        BillingFlowParams.ProductDetailsParams item=offers.get(input.getString("id"));
                        if(item==null||!billing.isReady()){message("error","");return;}
                        BillingResult result=billing.launchBillingFlow(host,BillingFlowParams.newBuilder()
                          .setProductDetailsParamsList(Collections.singletonList(item)).setObfuscatedAccountId(key).build());
                        if(!ok(result))message("error","");
                    }
                }
            }catch(Exception ignored){message("error","");}
          });
    }
    boolean account(){
        String url=web.getUrl();
        return url!=null && Routes.trusted(url) && "/Compte.dc.html".equalsIgnoreCase(android.net.Uri.parse(url).getPath());
    }
    boolean ok(BillingResult b){return b.getResponseCode()==BillingClient.BillingResponseCode.OK;}
    void message(String event,String value){
        if(page!=null && account())page.postMessage(new JSONObject(Collections.singletonMap(event,value)).toString());
    }
    void restore(){
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),this::deliver);
    }
    void deliver(BillingResult b,List<Purchase> list){
        host.runOnUiThread(()->{
            if(!ok(b)||list==null){message(b.getResponseCode()==1?"cancel":"error","");return;}
            if(list.isEmpty()){message("empty","");return;}
            for(Purchase item:list){
                if(item.getAccountIdentifiers()==null||owner==null||!owner.equals(item.getAccountIdentifiers().getObfuscatedAccountId())){
                    message("other","");continue;
                }
                if(item.getPurchaseState()==Purchase.PurchaseState.PURCHASED)message("token",item.getPurchaseToken());
                else message("pending","");
            }
        });
    }
    void prices(){
        List<QueryProductDetailsParams.Product> products=new ArrayList<>();
        for(String id:ids)products.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),(b,result)->host.runOnUiThread(()->{
            Map<String,String> labels=new TreeMap<>();
            offers.clear();
            if(ok(b))for(ProductDetails product:result.getProductDetailsList()){
                String id=product.getProductId();
                if(!ids.contains(id)||product.getSubscriptionOfferDetails()==null)continue;
                for(ProductDetails.SubscriptionOfferDetails offer:product.getSubscriptionOfferDetails()){
                    if(!"monthly".equals(offer.getBasePlanId()))continue;
                    List<ProductDetails.PricingPhase> phases=offer.getPricingPhases().getPricingPhaseList();
                    boolean trial=phases.size()==2 && "trial-week".equals(offer.getOfferId()) &&
                        phases.get(0).getPriceAmountMicros()==0 && phases.get(0).getBillingCycleCount()==1 &&
                        Arrays.asList("P7D","P1W").contains(phases.get(0).getBillingPeriod());
                    if(!trial && (phases.size()!=1||offer.getOfferId()!=null||labels.containsKey(id)))continue;
                    ProductDetails.PricingPhase price=phases.get(phases.size()-1);
                    if(!"P1M".equals(price.getBillingPeriod())||price.getRecurrenceMode()!=1||price.getPriceAmountMicros()<=0)continue;
                    labels.put(id,(trial?"7 jours gratuits, puis ":"")+price.getFormattedPrice()+" par mois");
                    offers.put(id,BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product)
                        .setOfferToken(offer.getOfferToken()).build());
                }
            }
            message(labels.isEmpty()?"error":"prices",new JSONObject(labels).toString());
        }));
    }
    void close(){page=null;billing.endConnection();}
}