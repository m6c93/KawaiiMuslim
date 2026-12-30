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

public final class World extends androidx.activity.ComponentActivity {
    private FrameLayout root;
    private WebView web;
    private Play play;
    private ValueCallback<android.net.Uri[]> imageChoice;
    private byte[] pendingCard;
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
        getOnBackPressedDispatcher().addCallback(this,new androidx.activity.OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){back();}
        });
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
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            if(BuildConfig.PLAY_ENABLED)play=new Play(this,web);
            WebViewCompat.addWebMessageListener(web,"KMWCard",
                Routes.allowedOrigins(),
                (v,msg,origin,main,reply)->{
                    if(!Routes.trusted(origin.toString()) || pendingCard!=null ||
                       msg.getType()!=androidx.webkit.WebMessageCompat.TYPE_STRING) return;
                    String data=msg.getData();
                    if(data==null || data.length()>8000000 || !data.startsWith("iVBORw0KGgo"))return;
                    try {
                        pendingCard=android.util.Base64.decode(data,android.util.Base64.DEFAULT);
                        android.content.Intent save=new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
                        save.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                        save.setType("image/png");
                        save.putExtra(android.content.Intent.EXTRA_TITLE,"Invocation-Kawaii-Muslim.png");
                        startActivityForResult(save,41);
                    }catch(RuntimeException e){pendingCard=null;cardStatus(false);}
                });
        }
        try(Scanner script=new Scanner(getAssets().open("android.js"),"UTF-8")){
            WebViewCompat.addDocumentStartJavaScript(web,script.useDelimiter("\\A").next(),
                Routes.allowedOrigins());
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
                // The disposable QA APK cannot reach live app/auth/payment APIs.
                boolean qaLibraryRuntime = "unpkg.com".equals(host) && Arrays.asList(
                    "/@babel/standalone@7.26.4/babel.min.js",
                    "/react@18.3.1/umd/react.production.min.js",
                    "/react-dom@18.3.1/umd/react-dom.production.min.js").contains(req.getUrl().getPath());
                if(BuildConfig.QA_LOOPBACK && !qaLibraryRuntime && !Routes.trusted(req.getUrl().toString())
                    && (host==null || !Arrays.asList("family.invalid","cdn.jsdelivr.net","fonts.googleapis.com","fonts.gstatic.com","cdn.islamic.network","server8.mp3quran.net","server13.mp3quran.net","server11.mp3quran.net").contains(host)))
                    return new WebResourceResponse("text/plain","UTF-8",403,"QA only",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                if(("https://android-test.kawaiimuslimworld.com".equals(Routes.ORIGIN) && !Routes.stageResource(req.getUrl().toString()))
                    || (req.isForMainFrame() && !Routes.trusted(req.getUrl().toString()))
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
                if(play!=null){play.close();play=null;} endFull(); root.removeView(v); v.destroy(); web=null;
                notice("L’application a été interrompue. Tu peux la rouvrir.",World.this::recreate);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<android.net.Uri[]> callback,FileChooserParams params){
                if(imageChoice!=null || v.getUrl()==null || !Routes.trusted(v.getUrl())
                    || !Arrays.asList(params.getAcceptTypes()).contains("image/*")) return false;
                android.content.Intent pick=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                pick.putExtra(android.content.Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp"});
                imageChoice=callback;
                try{startActivityForResult(pick,42);}
                catch(android.content.ActivityNotFoundException e){imageChoice=null;callback.onReceiveValue(null);}
                return true;
            }
            @Override public void onShowCustomView(View view,CustomViewCallback cb){
                if(full!=null){cb.onCustomViewHidden();return;}
                full=view;fullCallback=cb;root.addView(view,-1,-1);
            }
            @Override public void onHideCustomView(){endFull();}
        });
        if(state==null || web.restoreState(state)==null) web.loadUrl(Routes.HOME);
    }
    private void cardStatus(boolean ok){
        runOnUiThread(()->Toast.makeText(this,ok?"Carte enregistrée":"Réessaie d’enregistrer la carte.",Toast.LENGTH_SHORT).show());
    }
    @Override protected void onActivityResult(int req,int code,android.content.Intent result){
        super.onActivityResult(req,code,result);
        if(req==42){
            ValueCallback<android.net.Uri[]> cb=imageChoice;
            imageChoice=null;
            if(cb==null)return;
            android.net.Uri uri=result==null?null:result.getData();
            boolean ok=false;
            if(code==RESULT_OK && uri!=null && "content".equals(uri.getScheme())
               && (result.getFlags() & android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)!=0){
                try{
                    ok=Arrays.asList("image/jpeg","image/png","image/webp").contains(getContentResolver().getType(uri));
                }catch(RuntimeException ignored){ok=false;}
            }
            cb.onReceiveValue(ok?new android.net.Uri[]{uri}:null);
            return;
        }
        if(req!=41)return;
        byte[] bytes=pendingCard;
        pendingCard=null;
        if(code!=RESULT_OK)return;
        if(bytes==null || result==null || result.getData()==null ||
           !"content".equals(result.getData().getScheme())){cardStatus(false);return;}
        new Thread(()->{
            try(OutputStream out=getContentResolver().openOutputStream(result.getData(),"wt")){
                if(out==null)throw new IOException();
                out.write(bytes);
            }catch(Exception e){cardStatus(false);return;}
            cardStatus(true);
        }).start();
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
        box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER);box.setPadding(dp(28),0,dp(28),0);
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
    @Override public void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);if(web!=null && overlay==null)web.saveState(out);}
    @Override protected void onPause(){
        if(web!=null){web.onPause();CookieManager.getInstance().flush();}
        super.onPause();
    }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){
        if(play!=null)play.close();
        endFull();
        if(web!=null){root.removeView(web);web.destroy();web=null;}
        super.onDestroy();
    }
}