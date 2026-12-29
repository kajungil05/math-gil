package com.kajungil.mathgil;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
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
    private volatile boolean installing, resumed;
    private volatile int ready; // 받아 둔 설치 세션

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        IntentFilter f = new IntentFilter(DONE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(result, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(result, f);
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

    @Override protected void onDestroy() { unregisterReceiver(result); web.destroy(); web = null; super.onDestroy(); }

    @Override public void onBackPressed() {
        web.evaluateJavascript("App.back()", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override protected void onResume() { super.onResume(); resumed = true; }

    @Override protected void onPause() { resumed = false; super.onPause(); }

    /** 앱을 닫을 때, 미리 받아 둔 새 버전을 확인 창 없이 설치한다(안드로이드 12 이상). */
    @Override protected void onStop() {
        super.onStop();
        if (ready == 0 || installing || isChangingConfigurations() || Build.VERSION.SDK_INT < 31) return;
        if (!prefs().getBoolean("auto", true) || !getPackageManager().canRequestPackageInstalls()) return;
        int id = ready;
        ready = 0;
        try { commit(id); } catch (Exception ignored) { }
    }

    private SharedPreferences prefs() { return getSharedPreferences("update", MODE_PRIVATE); }

    /** 설치 결과. 확인이 필요하면 앱이 화면에 있을 때만 확인 창을 띄운다. */
    private final BroadcastReceiver result = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (resumed && ask != null) { startActivity(ask); return; }
                try { getPackageManager().getPackageInstaller().abandonSession(i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, 0)); } catch (Exception ignored) { }
                tell("이 기기에서는 설치 확인이 필요해요. 지금 업데이트를 눌러 주세요.");
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                tell("설치하지 못했어요. 다시 눌러 주세요.");
            }
        }
    };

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

    /** 받아서 확인하고 설치 준비까지 마친다. 준비한 세션 번호를 돌려주고, 파일이 다르면 0. */
    private int prepare(String url, String sha) throws Exception {
        if (!url.startsWith(BASE)) throw new SecurityException("url");
        byte[] apk = get(url);
        StringBuilder hex = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(apk)) hex.append(String.format("%02x", x));
        if (!hex.toString().equals(sha)) { tell("파일이 온전하지 않아요. 잠시 뒤 다시 눌러 주세요."); return 0; }
        PackageInstaller pi = getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : pi.getMySessions()) try { pi.abandonSession(old.getSessionId()); } catch (Exception ignored) { }
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id); OutputStream o = s.openWrite("app", 0, apk.length)) { o.write(apk); s.fsync(o); }
        return id;
    }

    private void commit(int id) throws Exception {
        Intent i = new Intent(DONE).setPackage(getPackageName());
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        try (PackageInstaller.Session s = getPackageManager().getPackageInstaller().openSession(id)) {
            s.commit(PendingIntent.getBroadcast(this, id, i, f).getIntentSender());
        }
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
            work(url, sha, true);
        }

        @JavascriptInterface public void auto(boolean on) { prefs().edit().putBoolean("auto", on).apply(); }

        /** 새 버전을 조용히 받아 둔다. */
        @JavascriptInterface public void prefetch(String url, String sha) { if (ready == 0) work(url, sha, false); }

        private void work(String url, String sha, boolean now) {
            synchronized (MainActivity.this) { if (installing) return; installing = true; }
            new Thread(() -> {
                try {
                    int id = ready != 0 ? ready : prepare(url, sha);
                    ready = now ? 0 : id;
                    if (id == 0) return;
                    if (now) { tell("설치하고 있어요. 확인 창이 뜨면 업데이트를 눌러 주세요."); commit(id); }
                    else if (Build.VERSION.SDK_INT >= 31 && getPackageManager().canRequestPackageInstalls()) tell("새 버전을 받아 두었어요. 앱을 닫으면 저절로 설치돼요.");
                } catch (Exception e) { ready = 0; if (now) tell("받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
                finally { installing = false; }
            }).start();
        }
    }
}
