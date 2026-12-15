package com.maxtroit.fmradio;
import android.app.Activity;import android.content.Intent;import android.graphics.Color;import android.net.Uri;import android.os.Bundle;import android.os.Build;import android.content.pm.PackageManager;import android.webkit.CookieManager;import android.webkit.JavascriptInterface;import android.webkit.WebChromeClient;import android.webkit.WebResourceRequest;import android.webkit.WebSettings;import android.webkit.WebView;import android.webkit.WebViewClient;import androidx.webkit.WebViewAssetLoader;
public class MainActivity extends Activity{
private static final int NOTIFICATION_PERMISSION_REQUEST=4102;
private WebView webView;private WebViewAssetLoader assetLoader;
public final class RadioBridge{
@JavascriptInterface public void play(String url,String title,String subtitle){
try { Uri u=Uri.parse(url==null?"":url); if(!"https".equalsIgnoreCase(u.getScheme()))return;
Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_PLAY);
i.putExtra(RadioPlaybackService.EXTRA_URL,u.toString());i.putExtra(RadioPlaybackService.EXTRA_TITLE,title==null?"FM Radio":title);
i.putExtra(RadioPlaybackService.EXTRA_SUBTITLE,subtitle==null?"":subtitle);
androidx.core.content.ContextCompat.startForegroundService(MainActivity.this,i);
} catch(Exception e) { android.util.Log.e("FMRadio","Could not start radio service",e); }
}
@JavascriptInterface public void pause(){Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_PAUSE);startService(i);}
@JavascriptInterface public void stop(){Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_STOP);startService(i);}}
@Override public void onCreate(Bundle b){super.onCreate(b);if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},NOTIFICATION_PERMISSION_REQUEST);getWindow().setStatusBarColor(Color.rgb(10,14,29));getWindow().setNavigationBarColor(Color.rgb(7,11,22));assetLoader=new WebViewAssetLoader.Builder().setDomain("appassets.androidplatform.net").addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();webView=new WebView(this);webView.setBackgroundColor(Color.rgb(7,11,22));WebSettings s=webView.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);s.setSupportMultipleWindows(false);CookieManager.getInstance().setAcceptCookie(true);webView.addJavascriptInterface(new RadioBridge(),"AndroidFMBridge");webView.setWebViewClient(new WebViewClient(){@Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){return assetLoader.shouldInterceptRequest(q.getUrl());}@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){return !"appassets.androidplatform.net".equalsIgnoreCase(q.getUrl().getHost());}});webView.setWebChromeClient(new WebChromeClient());setContentView(webView);webView.loadUrl("https://appassets.androidplatform.net/assets/fm-app.html");}
@Override public void onBackPressed(){if(webView!=null&&webView.canGoBack())webView.goBack();else super.onBackPressed();}
@Override protected void onPause(){if(webView!=null)webView.onPause();super.onPause();}
@Override protected void onResume(){super.onResume();if(webView!=null)webView.onResume();}
@Override protected void onDestroy(){if(webView!=null){webView.loadUrl("about:blank");webView.destroy();}super.onDestroy();}}
