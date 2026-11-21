package rs.nocnastraza.live;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.webkit.ValueCallback;

public final class MainActivity extends Activity {
    private static final String HOST = "nocna-straza-v77.stefanstevic1996.workers.dev";
    private static final String HOME = "https://" + HOST + "/";
    private static final int MIC_PERMISSION = 822;
    private static final int FILE_CHOOSER = 823;
    private WebView game;
    private WebView popup;
    private FrameLayout frame;
    private LinearLayout offline;
    private ProgressBar loading;
    private PermissionRequest microphoneRequest;
    private ValueCallback<Uri[]> uploadCallback;

    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.rgb(18, 41, 32));
        getWindow().setNavigationBarColor(Color.BLACK);
        immerse();

        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(18, 41, 32));
        game = createWebView(false);
        frame.addView(game, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        loading = new ProgressBar(this);
        FrameLayout.LayoutParams wait = new FrameLayout.LayoutParams(48, 48, Gravity.CENTER);
        frame.addView(loading, wait);

        offline = new LinearLayout(this);
        offline.setOrientation(LinearLayout.VERTICAL);
        offline.setGravity(Gravity.CENTER);
        offline.setPadding(dp(24), dp(16), dp(24), dp(16));
        offline.setBackgroundColor(Color.rgb(18, 41, 32));
        TextView title = new TextView(this);
        title.setText("NOĆNA STRAŽA");
        title.setTextColor(Color.rgb(242, 218, 161));
        title.setTextSize(25);
        title.setGravity(Gravity.CENTER);
        offline.addView(title);
        TextView description = new TextView(this);
        description.setText("Nema veze sa serverom. Proveri internet pa pokušaj ponovo.");
        description.setTextColor(Color.WHITE);
        description.setTextSize(15);
        description.setGravity(Gravity.CENTER);
        description.setPadding(0, dp(18), 0, dp(18));
        offline.addView(description);
        Button retry = new Button(this);
        retry.setText("POKUŠAJ PONOVO");
        retry.setOnClickListener(v -> open(startUrl(getIntent()), true));
        offline.addView(retry);
        offline.setVisibility(View.GONE);
        frame.addView(offline, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(frame);

        if (savedState != null && game.restoreState(savedState) != null) {
            loading.setVisibility(View.GONE);
        } else {
            open(startUrl(getIntent()), true);
        }
    }

    private int dp(float n) {
        return Math.round(getResources().getDisplayMetrics().density * n);
    }

    private String startUrl(Intent intent) {
        Uri provided = intent == null ? null : intent.getData();
        Uri source = (provided != null
                && "https".equalsIgnoreCase(provided.getScheme())
                && HOST.equalsIgnoreCase(provided.getHost())) ? provided : Uri.parse(HOME);
        // A new app launch revalidates HTML without clearing login data or reloading during a match.
        return source.buildUpon()
                .appendQueryParameter("android_app", "1")
                .appendQueryParameter("launch", String.valueOf(System.currentTimeMillis()))
                .build().toString();
    }

    private void open(String url, boolean refresh) {
        offline.setVisibility(View.GONE);
        loading.setVisibility(View.VISIBLE);
        if (refresh) game.clearHistory();
        game.loadUrl(url);
    }

    private boolean gameOrigin(Uri uri) {
        return uri != null && "https".equalsIgnoreCase(uri.getScheme())
                && HOST.equalsIgnoreCase(uri.getHost());
    }

    private void external(Uri uri) {
        if (uri == null) return;
        String scheme = uri.getScheme();
        if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
        catch (ActivityNotFoundException ignored) { }
    }

    private void configure(WebView view) {
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSafeBrowsingEnabled(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, true);
        view.setBackgroundColor(Color.rgb(18, 41, 32));
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setVerticalScrollBarEnabled(false);
        view.setHorizontalScrollBarEnabled(false);
    }

    private WebView createWebView(boolean isPopup) {
        WebView web = new WebView(this);
        configure(web);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (gameOrigin(target)) return false;
                // OAuth popups require their own navigation channel; never inject credentials.
                if (isPopup && "https".equalsIgnoreCase(target.getScheme())) return false;
                external(target);
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (!isPopup) loading.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (!isPopup && request.isForMainFrame()) {
                    loading.setVisibility(View.GONE);
                    offline.setVisibility(View.VISIBLE);
                }
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel(); // Never bypass invalid TLS for a remote game.
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                // Grant only microphone access to the actual game, not other origins/popups.
                if (isPopup || !gameOrigin(request.getOrigin())) {
                    request.deny();
                    return;
                }
                boolean wantsMicrophone = false;
                for (String resource : request.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) wantsMicrophone = true;
                    else { request.deny(); return; }
                }
                if (!wantsMicrophone) { request.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
                } else {
                    microphoneRequest = request;
                    requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, MIC_PERMISSION);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (microphoneRequest == request) microphoneRequest = null;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (isPopup) return false;
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;
                try {
                    Intent chooser = params.createIntent();
                    startActivityForResult(chooser, FILE_CHOOSER);
                    return true;
                } catch (Exception ex) {
                    uploadCallback = null;
                    callback.onReceiveValue(null);
                    return true;
                }
            }
            @Override public boolean onCreateWindow(WebView view, boolean isDialog,
                    boolean isUserGesture, Message message) {
                if (!isUserGesture || popup != null) return false;
                popup = createWebView(true);
                popup.setBackgroundColor(Color.WHITE);
                frame.addView(popup, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                WebView.WebViewTransport transport = (WebView.WebViewTransport) message.obj;
                transport.setWebView(popup);
                message.sendToTarget();
                return true;
            }
            @Override public void onCloseWindow(WebView window) { closePopup(); }
        });
        return web;
    }

    private void closePopup() {
        if (popup != null) {
            WebView old = popup;
            popup = null;
            frame.removeView(old);
            old.destroy();
        }
    }

    private void immerse() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immerse();
    }

    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        immerse();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        Uri data = intent.getData();
        if (gameOrigin(data)) {
            // An invite link intentionally navigates only when the user opens that link.
            game.loadUrl(startUrl(intent));
        }
    }

    @Override public void onBackPressed() {
        if (popup != null) { closePopup(); return; }
        new AlertDialog.Builder(this)
                .setTitle("Noćna straža")
                .setMessage("Izaći iz igre? Aktivna multiplayer partija može biti prekinuta.")
                .setNegativeButton("OSTANI", (d, x) -> {})
                .setPositiveButton("IZAĐI", (d, x) -> finish())
                .show();
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(code, permissions, grants);
        if (code != MIC_PERMISSION || microphoneRequest == null) return;
        PermissionRequest request = microphoneRequest;
        microphoneRequest = null;
        if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED)
            request.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        else request.deny();
    }

    @Override protected void onActivityResult(int code, int resultCode, Intent data) {
        super.onActivityResult(code, resultCode, data);
        if (code == FILE_CHOOSER && uploadCallback != null) {
            ValueCallback<Uri[]> callback = uploadCallback;
            uploadCallback = null;
            callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
        }
    }

    @Override protected void onPause() {
        super.onPause();
        // Do NOT reload the page. The web game handles visibility and reconnect itself.
        CookieManager.getInstance().flush();
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        if (game != null) game.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override protected void onDestroy() {
        microphoneRequest = null;
        closePopup();
        if (game != null) game.destroy();
        super.onDestroy();
    }
}
