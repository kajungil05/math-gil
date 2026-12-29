package com.kajungil.mathgil;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONObject;

/** assets/www 를 보여 주고, 깃허브에 올린 새 버전을 확인해 설치한다. */
public class MainActivity extends Activity {
    static final String BASE = "https://raw.githubusercontent.com/kajungil05/math-gil/";
    static final String VERSION_URL = BASE + "main/download/version.json";
    static final String DONE = "com.kajungil.mathgil.INSTALL";
    private WebView web;
    private boolean installing;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/www/");
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        if (state == null || web.restoreState(state) == null) web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override protected void onDestroy() { web.destroy(); web = null; super.onDestroy(); }

    @Override public void onBackPressed() {
        web.evaluateJavascript("App.back()", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!DONE.equals(i.getAction())) return;
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (ask != null) startActivity(ask);
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            tell("설치하지 못했어요. 다시 눌러 주세요.");
        }
    }

    private void js(String code) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    private void tell(String m) { js("App.onInstall(" + JSONObject.quote(m) + ")"); }

    private static byte[] get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toByteArray();
        } finally { c.disconnect(); }
    }

    private void install(String url, String sha) throws Exception {
        if (!url.startsWith(BASE)) throw new SecurityException("url");
        byte[] apk = get(url);
        StringBuilder hex = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(apk)) hex.append(String.format("%02x", x));
        if (!hex.toString().equals(sha)) { tell("파일이 온전하지 않아요. 잠시 뒤 다시 눌러 주세요."); return; }
        PackageInstaller pi = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(getPackageName());
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (OutputStream o = s.openWrite("app", 0, apk.length)) { o.write(apk); s.fsync(o); }
            Intent i = new Intent(this, MainActivity.class).setAction(DONE).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getActivity(this, id, i, f).getIntentSender());
        }
        tell("설치 화면이 뜨면 업데이트를 눌러 주세요.");
    }

    class Bridge {
        private PackageInfo info() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0); } catch (Exception e) { throw new RuntimeException(e); }
        }
        @JavascriptInterface public int versionCode() { return info().versionCode; }
        @JavascriptInterface public String versionName() { return info().versionName; }

        @JavascriptInterface public void check(boolean asked) {
            new Thread(() -> {
                String t = "";
                try { t = new String(get(VERSION_URL), "UTF-8"); } catch (Exception ignored) { }
                js("App.onVersion(" + JSONObject.quote(t) + "," + asked + ")");
            }).start();
        }

        @JavascriptInterface public void install(String url, String sha) {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                tell("이 앱의 설치를 허용한 뒤, 돌아와서 다시 눌러 주세요.");
                runOnUiThread(() -> startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))));
                return;
            }
            synchronized (MainActivity.this) { if (installing) return; installing = true; }
            new Thread(() -> {
                try { MainActivity.this.install(url, sha); }
                catch (Exception e) { tell("받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
                finally { installing = false; }
            }).start();
        }
    }
}
