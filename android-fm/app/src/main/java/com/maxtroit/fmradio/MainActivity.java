package com.maxtroit.fmradio;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.provider.MediaStore;
import android.database.Cursor;
import android.Manifest;
import android.os.Build;
import android.os.Bundle;
import android.content.pm.PackageManager;
import android.util.Log;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
 private static final String TAG="FMRadio";
 private static final int NOTIFICATION_PERMISSION_REQUEST=4102;
 private static final int AUDIO_PICK_REQUEST=4103;
 private static final int AUDIO_PERMISSION_REQUEST=4105;
 private static final int COVER_PICK_REQUEST=4104;
 private WebView webView;
 private WebViewAssetLoader assetLoader;
 private boolean pendingRendererRecovery=false;
 private boolean rendererRecoveryAttempted=false;

 public final class RadioBridge {
  @JavascriptInterface public void play(String url,String title,String subtitle) {
   try {
    Uri u=Uri.parse(url==null?"":url);
    if(!"https".equalsIgnoreCase(u.getScheme())) return;
    Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);
    i.setAction(RadioPlaybackService.ACTION_PLAY);
    i.putExtra(RadioPlaybackService.EXTRA_URL,u.toString());
    i.putExtra(RadioPlaybackService.EXTRA_TITLE,title==null?"FM Radio":title);
    i.putExtra(RadioPlaybackService.EXTRA_SUBTITLE,subtitle==null?"":subtitle);
    // The bridge is invoked by a visible Activity after the user's Play tap.
    // Start as a normal service; MediaSessionService promotes itself when playback begins.
    // This avoids Android 16's short startForegroundService() promotion deadline
    // while ExoPlayer is still preparing a slow radio stream.
    MainActivity.this.startService(i);
   } catch(Exception e) { Log.e(TAG,"Could not start radio service",e); }
  }
  @JavascriptInterface public String getDeviceSongs() {
   if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.READ_MEDIA_AUDIO)!=PackageManager.PERMISSION_GRANTED) {
    runOnUiThread(()->requestPermissions(new String[]{Manifest.permission.READ_MEDIA_AUDIO},AUDIO_PERMISSION_REQUEST));
    return "[]";
   }
   if(Build.VERSION.SDK_INT<33 && Build.VERSION.SDK_INT>=23 && checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE)!=PackageManager.PERMISSION_GRANTED) {
    runOnUiThread(()->requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE},AUDIO_PERMISSION_REQUEST));
    return "[]";
   }
   org.json.JSONArray out=new org.json.JSONArray();
   String[] projection={MediaStore.Audio.Media._ID,MediaStore.Audio.Media.TITLE,MediaStore.Audio.Media.ARTIST,MediaStore.Audio.Media.ALBUM};
   String selection=MediaStore.Audio.Media.IS_MUSIC+" != 0";
   try(Cursor c=getContentResolver().query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,projection,selection,null,MediaStore.Audio.Media.TITLE+" COLLATE NOCASE ASC")) {
    if(c!=null) while(c.moveToNext()) {
     long id=c.getLong(0); String title=c.getString(1); String artist=c.getString(2); String album=c.getString(3);
     Uri uri=Uri.withAppendedPath(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,String.valueOf(id));
     org.json.JSONObject item=new org.json.JSONObject();
     item.put("uri",uri.toString());item.put("name",title==null||title.trim().isEmpty()?"Unknown track":title);
     item.put("artist",artist==null?"Unknown artist":artist);item.put("album",album==null?"":album);
     out.put(item);
    }
   } catch(Exception e) { Log.e(TAG,"Could not scan device music",e); }
   return out.toString();
  }
  @JavascriptInterface public void pickAudio() {
   runOnUiThread(()->{try { Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("audio/*");pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);startActivityForResult(pick,AUDIO_PICK_REQUEST); } catch(Exception e) { Log.e(TAG,"Could not open audio picker",e); }});
  }
  @JavascriptInterface public void pickCover() {
   runOnUiThread(()->{try { Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("image/*");pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);startActivityForResult(pick,COVER_PICK_REQUEST); } catch(Exception e) { Log.e(TAG,"Could not open cover picker",e); }});
  }
  @JavascriptInterface public void playLocal(String uri,String title,String artist) {
   try { Uri u=Uri.parse(uri==null?"":uri);if(!"content".equalsIgnoreCase(u.getScheme()))return;Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_PLAY);i.putExtra(RadioPlaybackService.EXTRA_URL,u.toString());i.putExtra(RadioPlaybackService.EXTRA_TITLE,title==null?"Local track":title);i.putExtra(RadioPlaybackService.EXTRA_SUBTITLE,artist==null?"":artist);i.putExtra("is_local_audio",true);startService(i); } catch(Exception e) { Log.e(TAG,"Could not play local audio",e); }
  }
  @JavascriptInterface public void pause() {
   try { Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_PAUSE);startService(i); }
   catch(Exception e) { Log.e(TAG,"Could not pause radio",e); }
  }
  @JavascriptInterface public void stop() {
   try { Intent i=new Intent(MainActivity.this,RadioPlaybackService.class);i.setAction(RadioPlaybackService.ACTION_STOP);startService(i); }
   catch(Exception e) { Log.e(TAG,"Could not stop radio",e); }
  }
 }

 @Override public void onCreate(Bundle b) {
  super.onCreate(b);
  logLifecycle("MainActivity onCreate");
  showPreviousCrashIfAny();
  if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED)
   requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},NOTIFICATION_PERMISSION_REQUEST);
  getWindow().setStatusBarColor(Color.rgb(10,14,29));
  getWindow().setNavigationBarColor(Color.rgb(7,11,22));
  assetLoader=new WebViewAssetLoader.Builder().setDomain("appassets.androidplatform.net")
   .addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  createRadioWebView();
 }

 private void createRadioWebView() {
  WebView view=new WebView(this);webView=view;
  view.setBackgroundColor(Color.rgb(7,11,22));
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(true);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setMediaPlaybackRequiresUserGesture(true);s.setSupportMultipleWindows(false);
  CookieManager.getInstance().setAcceptCookie(true);
  view.addJavascriptInterface(new RadioBridge(),"AndroidFMBridge");
  view.setWebViewClient(new WebViewClient() {
   @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q) {
    return assetLoader.shouldInterceptRequest(q.getUrl());
   }
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q) {
    return !"appassets.androidplatform.net".equalsIgnoreCase(q.getUrl().getHost());
   }
   @Override public boolean onRenderProcessGone(WebView v,android.webkit.RenderProcessGoneDetail detail) {
    Log.e(TAG,"WebView renderer exited; crashed="+detail.didCrash());
    if(v!=webView)return true;
    try { if(v.getParent() instanceof ViewGroup)((ViewGroup)v.getParent()).removeView(v); }
    catch(Exception ignored) {}
    v.destroy();webView=null;
    if(hasWindowFocus()&&!isFinishing()&&!isDestroyed())recoverRenderer();
    else pendingRendererRecovery=true;
    return true;
   }
   @Override public void onReceivedError(WebView v,WebResourceRequest q,android.webkit.WebResourceError e) {
    Log.w(TAG,"Web resource error: "+e.getDescription());
   }
  });
  view.setWebChromeClient(new WebChromeClient());setContentView(view);
  view.loadUrl("https://appassets.androidplatform.net/assets/fm-app.html");
 }

 private void recoverRenderer() {
  pendingRendererRecovery=false;
  if(rendererRecoveryAttempted){showRendererFallback();return;}
  rendererRecoveryAttempted=true;
  Log.i(TAG,"Recreating WebView after renderer termination");
  createRadioWebView();
 }

 private void showRendererFallback() {
  LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);
  box.setPadding(32,64,32,32);box.setBackgroundColor(Color.rgb(7,11,22));
  TextView message=new TextView(this);message.setText("FM screen stopped unexpectedly. Your radio service may still be running. Tap Reload to reopen the screen.");
  message.setTextColor(Color.WHITE);message.setTextSize(17);box.addView(message);
  Button reload=new Button(this);reload.setText("Reload FM");reload.setOnClickListener(v->{rendererRecoveryAttempted=false;createRadioWebView();});
  box.addView(reload);setContentView(box);
 }


 private void logLifecycle(String event) {
  String line=System.currentTimeMillis()+" "+event+" sdk="+Build.VERSION.SDK_INT+" model="+Build.MODEL+"\n";
  File file=new File(getFilesDir(),"fm-lifecycle.log");
  try {
   java.io.FileOutputStream out=new java.io.FileOutputStream(file,true);
   out.write(line.getBytes(java.nio.charset.StandardCharsets.UTF_8));out.close();
   if(file.length()>24576) {
    byte[] data=new byte[(int)Math.min(file.length(),12288)];
    java.io.RandomAccessFile raf=new java.io.RandomAccessFile(file,"r");
    raf.seek(Math.max(0,file.length()-data.length));raf.readFully(data);raf.close();
    java.io.FileOutputStream trim=new java.io.FileOutputStream(file,false);trim.write(data);trim.close();
   }
  } catch(Exception e) { Log.e(TAG,"Could not write lifecycle log",e); }
 }

 private void showPreviousCrashIfAny() {
  File file=new File(getFilesDir(),"fm-crash.log");
  if(!file.exists()||file.length()==0)return;
  try {
   java.io.FileInputStream in=new java.io.FileInputStream(file);
   byte[] bytes=new byte[(int)Math.min(file.length(),48000)];
   int n=in.read(bytes);in.close();
   final String report=new String(bytes,0,Math.max(0,n),java.nio.charset.StandardCharsets.UTF_8);
   new AlertDialog.Builder(this).setTitle("Previous FM error report")
    .setMessage(report).setPositiveButton("Copy report",(d,w)->{
     ClipboardManager cm=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
     if(cm!=null)cm.setPrimaryClip(ClipData.newPlainText("FM crash report",report));
    }).setNegativeButton("Close",null).show();
   file.delete();
  } catch(Exception e) { Log.e(TAG,"Could not read previous crash report",e); }
 }

 @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grantResults) {
  super.onRequestPermissionsResult(requestCode,permissions,grantResults);
  if(requestCode==AUDIO_PERMISSION_REQUEST && webView!=null) {
   webView.evaluateJavascript("window.onDeviceSongsPermission && window.onDeviceSongsPermission("+(grantResults.length>0 && grantResults[0]==PackageManager.PERMISSION_GRANTED)+")",null);
  }
 }

 @Override protected void onActivityResult(int requestCode,int resultCode,Intent data) {
  super.onActivityResult(requestCode,resultCode,data);
  if((requestCode==AUDIO_PICK_REQUEST||requestCode==COVER_PICK_REQUEST)&&resultCode==RESULT_OK&&data!=null&&data.getData()!=null) {
   Uri uri=data.getData();try { getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch(Exception e) { Log.w(TAG,"Persist URI permission not available",e); }
   if(webView!=null) { String value=org.json.JSONObject.quote(uri.toString());if(requestCode==AUDIO_PICK_REQUEST) webView.evaluateJavascript("window.onNativeAudioSelected && window.onNativeAudioSelected("+value+")",null);
    else webView.evaluateJavascript("window.onNativeCoverSelected && window.onNativeCoverSelected("+value+")",null); }
  }
 }

 @Override public void onBackPressed() {
  if(webView!=null&&webView.canGoBack())webView.goBack();else super.onBackPressed();
 }
 @Override protected void onStart() { super.onStart(); logLifecycle("MainActivity onStart"); }
 @Override protected void onStop() { logLifecycle("MainActivity onStop"); super.onStop(); }
 @Override protected void onPause() { logLifecycle("MainActivity onPause"); if(webView!=null)webView.onPause();super.onPause(); }
 @Override protected void onResume() {
  super.onResume();
  logLifecycle("MainActivity onResume");
  if(pendingRendererRecovery)recoverRenderer();
  else if(webView!=null)webView.onResume();
 }
 @Override protected void onDestroy() {
  logLifecycle("MainActivity onDestroy finishing="+isFinishing()+" changingConfig="+isChangingConfigurations());
  if(webView!=null){webView.loadUrl("about:blank");webView.destroy();webView=null;}
  super.onDestroy();
 }
}