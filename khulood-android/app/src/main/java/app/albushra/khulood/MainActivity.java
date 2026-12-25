package app.albushra.khulood;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.util.Locale;
import java.util.Set;

/**
 * خلود — the whole book ships inside the app (assets/www) and is served from a secure
 * https origin, so it works offline. Read-aloud uses the phone's own text-to-speech engine.
 */
public class MainActivity extends ComponentActivity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";

    private WebView web;
    private WebViewAssetLoader assets;
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private Insets lastInsets = Insets.NONE;
    private boolean pageReady;

    @Override
    protected void onCreate(Bundle state) {
        SplashScreen.installSplashScreen(this);
        // dark app bar at the top → light status-bar icons; nav-bar icons follow the theme
        EdgeToEdge.enable(this,
                SystemBarStyle.dark(Color.TRANSPARENT),
                isNight() ? SystemBarStyle.dark(Color.TRANSPARENT)
                          : SystemBarStyle.light(Color.TRANSPARENT, Color.argb(0x33, 0, 0, 0)));
        super.onCreate(state);

        assets = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setBackgroundColor(isNight() ? 0xFF0E1512 : 0xFFF3F1EA);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        configure(web.getSettings());
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Speech(), "AndroidTTS");
        setContentView(web);

        // the page draws behind the system bars and pads itself with these values
        ViewCompat.setOnApplyWindowInsetsListener(web, (v, insets) -> {
            lastInsets = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            pushInsets();
            return insets;
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                // Let the page close an open sheet or step back first; leave the app from the home screen.
                final OnBackPressedCallback self = this;
                web.evaluateJavascript("(window.khuloodBack?window.khuloodBack():null)", (res) -> {
                    if ("true".equals(res)) return;
                    if ("null".equals(res) && web.canGoBack()) { web.goBack(); return; }
                    self.setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    self.setEnabled(true);
                });
            }
        });

        initSpeech();
        if (state != null) web.restoreState(state);
        if (web.getUrl() == null) web.loadUrl(START);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configure(WebSettings s) {
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        // respect the phone's font-size setting, but keep the layout from breaking at the largest sizes
        int zoom = Math.round(getResources().getConfiguration().fontScale * 100);
        s.setTextZoom(Math.max(85, Math.min(zoom, 130)));
    }

    private boolean isNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** Hands the system-bar sizes to the page as CSS variables (in CSS pixels). */
    private void pushInsets() {
        if (!pageReady || web == null) return;
        float d = getResources().getDisplayMetrics().density;
        String js = String.format(Locale.ROOT,
                "(function(r){r.setProperty('--safe-t','%dpx');r.setProperty('--safe-b','%dpx');" +
                "r.setProperty('--gutter-l','max(16px,%dpx)');r.setProperty('--gutter-r','max(16px,%dpx)');" +
                "document.documentElement.classList.add('in-app');})(document.documentElement.style)",
                Math.round(lastInsets.top / d), Math.round(lastInsets.bottom / d),
                Math.round(lastInsets.left / d), Math.round(lastInsets.right / d));
        web.evaluateJavascript(js, null);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        WindowInsetsControllerCompat ctl = WindowCompat.getInsetsController(getWindow(), web);
        ctl.setAppearanceLightNavigationBars(!isNight());
        ViewCompat.requestApplyInsets(web);
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            return assets.shouldInterceptRequest(req.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (ActivityNotFoundException ignored) {
                // no app can open it; stay on the page
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            pageReady = true;
            pushInsets();
        }
    }

    /* ---------------- read-aloud ---------------- */

    private void initSpeech() {
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) return;
            int r = tts.setLanguage(new Locale("ar", "SA"));
            if (r < 0) r = tts.setLanguage(new Locale("ar"));
            ttsReady = r >= 0;
            if (ttsReady) pickBestVoice();
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { emit("start", id, 0); }
            @Override public void onDone(String id) { emit("end", id, 0); }
            @Override @SuppressWarnings("deprecation") public void onError(String id) { emit("error", id, 0); }
            @Override public void onError(String id, int code) { emit("error", id, 0); }
            @Override public void onRangeStart(String id, int start, int end, int frame) { emit("boundary", id, start); }
        });
    }

    /** Prefers a natural (network or high-quality) Arabic voice when the engine offers one. */
    private void pickBestVoice() {
        try {
            Set<Voice> voices = tts.getVoices();
            if (voices == null) return;
            Voice best = null;
            int bestScore = -1;
            for (Voice v : voices) {
                if (v.getLocale() == null || !"ar".equals(v.getLocale().getLanguage())) continue;
                if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                int score = v.getQuality() + (v.isNetworkConnectionRequired() ? 0 : 50);
                if (score > bestScore) { bestScore = score; best = v; }
            }
            if (best != null) tts.setVoice(best);
        } catch (RuntimeException ignored) {
            // some engines throw on getVoices(); the language default is fine
        }
    }

    private void emit(String type, String id, int pos) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.__ttsEvt&&__ttsEvt('" + type + "','" + id + "'," + pos + ")", null);
        });
    }

    private class Speech {
        @JavascriptInterface
        public boolean available() { return ttsReady; }

        @JavascriptInterface
        public void speak(String text, String id, float rate) {
            if (!ttsReady) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, R.string.no_tts, Toast.LENGTH_LONG).show());
                emit("error", id, 0);
                return;
            }
            tts.setSpeechRate(rate);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id);
        }

        @JavascriptInterface
        public void stop() { if (tts != null) tts.stop(); }
    }

    /* ---------------- lifecycle ---------------- */

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (web != null) {
            web.removeJavascriptInterface("AndroidTTS");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
