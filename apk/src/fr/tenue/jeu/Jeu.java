package fr.tenue.jeu;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Le jeu tourne dans une WebView ; tous ses fichiers viennent de l'APK, rien du réseau. */
public class Jeu extends Activity {
  private static final String HOTE = "appassets.androidplatform.net";
  private WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WindowManager.LayoutParams lp = getWindow().getAttributes();
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(lp, 1); getWindow().setAttributes(lp); } catch (Exception e) { /* ancien appareil */ }
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xff17111d);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setUseWideViewPort(true);
    web.addJavascriptInterface(this, "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOTE.equals(r.getUrl().getHost()) ? fichier(r.getUrl().getPath()) : vide(); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
    });
    setContentView(web, new ViewGroup.LayoutParams(-1, -1));
    plein();
    web.loadUrl("https://" + HOTE + "/index.html");
  }

  private static WebResourceResponse vide() { return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }

  private WebResourceResponse fichier(String p) {
    String n = p == null || p.equals("/") ? "index.html" : p.substring(1), t = "application/octet-stream";
    if (n.endsWith(".html")) t = "text/html"; else if (n.endsWith(".js")) t = "text/javascript"; else if (n.endsWith(".css")) t = "text/css";
    else if (n.endsWith(".json")) t = "application/json"; else if (n.endsWith(".glb")) t = "model/gltf-binary"; else if (n.endsWith(".mp3")) t = "audio/mpeg"; else if (n.endsWith(".woff2")) t = "font/woff2";
    Map<String, String> h = new HashMap<String, String>();
    h.put("Cache-Control", "no-cache");
    try { return new WebResourceResponse(t, t.startsWith("text") || t.endsWith("json") ? "utf-8" : null, 200, "OK", h, getAssets().open("jeu/" + n)); } catch (IOException e) { return vide(); }
  }

  @JavascriptInterface public void orient(final String o) {
    runOnUiThread(new Runnable() { @Override public void run() { setRequestedOrientation("p".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : "l".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR); } });
  }

  private void plein() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) plein(); }

  @Override public void onBackPressed() {
    web.evaluateJavascript("window.__back?window.__back():false", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } });
  }
  @Override protected void onPause() { web.evaluateJavascript("window.__pause&&window.__pause()", null); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.__resume&&window.__resume()", null); plein(); }
  @Override protected void onDestroy() { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }
}
