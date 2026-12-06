package com.kawaiimuslimworld.android;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.graphics.Color;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.*;
import java.util.*;

public final class World extends Activity {
    private FrameLayout root;
    private WebView web;
    private View overlay, full;
    private WebChromeClient.CustomViewCallback fullCallback;
    private final int cream=0xfffffaf2;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root=new FrameLayout(this);
        root.setBackgroundColor(cream);
        setContentView(root);
        getWindow().setStatusBarColor(cream);
        getWindow().setNavigationBarColor(cream);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (Build.VERSION.SDK_INT>=35) root.setOnApplyWindowInsetsListener((v,i)->{
            android.graphics.Insets s=i.getInsets(WindowInsets.Type.systemBars()|
                WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(s.left,s.top,s.right,s.bottom);
            return WindowInsets.CONSUMED;
        });
        if(Build.VERSION.SDK_INT>=33) getOnBackInvokedDispatcher()
            .registerOnBackInvokedCallback(0,this::back);
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)){
            notice("Mets à jour Android System WebView ou Chrome pour ouvrir Kawaii Muslim World.",this::recreate);
            return;
        }
        web=new WebView(this);
        web.setBackgroundColor(cream);
        root.addView(web,-1,-1);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setGeolocationEnabled(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString()+" KMWAndroid/1.0");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        try(Scanner script=new Scanner(getAssets().open("android.js"),"UTF-8")){
            WebViewCompat.addDocumentStartJavaScript(web,script.useDelimiter("\\A").next(),
                new HashSet<>(Arrays.asList(Routes.ORIGIN,"https://kawaiimuslimworld.com")));
        }catch(IOException error){throw new IllegalStateException(error);}
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String url=req.getUrl().toString();
                if(Routes.purchase(req.getUrl().getPath())){
                    if(Routes.trusted(url)) view.post(()->view.loadUrl(Routes.ORIGIN+"/Connexion.dc.html"));
                    return true;
                }
                if(Routes.trusted(url))return false;
                if(!req.isForMainFrame() && url.equals("about:blank"))return false;
                if(req.hasGesture())Toast.makeText(World.this,"Ce lien externe est fermé dans l’application.",Toast.LENGTH_SHORT).show();
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {
                String host=req.getUrl().getHost();
                if((req.isForMainFrame() && !Routes.trusted(req.getUrl().toString()))
                    || Routes.purchase(req.getUrl().getPath())
                    || (host!=null && (host.equals("stripe.com")||host.endsWith(".stripe.com"))))
                    return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",
                        Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                return null;
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
                clearNotice();
                if(!Routes.trusted(url)||Routes.purchase(android.net.Uri.parse(url).getPath())){
                    v.stopLoading();
                    notice("Cette page est indisponible dans l’application.",()->v.loadUrl(Routes.HOME));
                }
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){
                if(req.isForMainFrame()) notice("Vérifie ta connexion Internet et réessaie.",()->v.loadUrl(Routes.HOME));
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse res){
                if(req.isForMainFrame())notice("Cette page ne peut pas s’ouvrir pour le moment.",()->v.loadUrl(Routes.HOME));
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail){
                endFull(); root.removeView(v); v.destroy(); web=null;
                notice("L’application a été interrompue. Tu peux la rouvrir.",World.this::recreate);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onShowCustomView(View view,CustomViewCallback cb){
                if(full!=null){cb.onCustomViewHidden();return;}
                full=view;fullCallback=cb;root.addView(view,-1,-1);
            }
            @Override public void onHideCustomView(){endFull();}
        });
        if(state==null || web.restoreState(state)==null) web.loadUrl(Routes.HOME);
    }
    private void endFull(){
        if(full==null)return;
        root.removeView(full);full=null;fullCallback.onCustomViewHidden();
    }
    private void clearNotice(){
        if(overlay!=null){root.removeView(overlay);overlay=null;}
        if(web!=null)web.setVisibility(View.VISIBLE);
    }
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private void notice(String message,Runnable retry){
        clearNotice();
        if(web!=null)web.setVisibility(View.INVISIBLE);
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(1);box.setGravity(Gravity.CENTER);box.setPadding(dp(28),0,dp(28),0);
        ImageView bird=new ImageView(this);bird.setImageResource(R.drawable.mimi);
        box.addView(bird,dp(110),dp(88));
        TextView title=new TextView(this);title.setGravity(Gravity.CENTER);
        title.setTextColor(0xff49325d);title.setTextSize(19);title.setText(message);
        title.setPadding(0,dp(14),0,dp(18));box.addView(title);
        Button button=new Button(this);button.setAllCaps(false);button.setText("Réessayer");
        button.setTextColor(Color.WHITE);
        button.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xffa63772));
        button.setOnClickListener(v->{clearNotice();retry.run();});box.addView(button);
        overlay=box;root.addView(box,-1,-1);
    }
    private void back(){
        if(full!=null)endFull();
        else if(web!=null && web.canGoBack()){clearNotice();web.goBack();}
        else finish();
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);if(web!=null && overlay==null)web.saveState(out);}
    @Override protected void onPause(){
        if(web!=null){web.onPause();CookieManager.getInstance().flush();}
        super.onPause();
    }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){
        endFull();
        if(web!=null){root.removeView(web);web.destroy();web=null;}
        super.onDestroy();
    }
}