package app.fan.eco;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.os.Handler;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.UUID;

import org.json.JSONArray;

public class MainActivity extends Activity {
    static final String HOME = "file:///android_asset/web/home.html";
    private static Server server;          // sobrevive si Android recrea la pantalla
    private static String key;
    private WebView web;
    private WifiManager.MulticastLock lock;
    private volatile boolean home = true, alive = true, searching;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.setBackgroundColor(0xFF15122E);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "App");
        web.setWebViewClient(new Client());
        setContentView(web);
        try {                              // permite que los demás encuentren la partida
            WifiManager w = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            lock = w.createMulticastLock("partida");
            lock.setReferenceCounted(false);
            lock.acquire();
        } catch (RuntimeException ignored) { lock = null; }
        if (server != null) web.loadUrl(hostUrl("")); else if (b == null) web.loadUrl(HOME + "#abre"); else goHome(null);   // #abre: aparece el logotipo
    }

    // ---------- audio: 0 si la app no está delante, 1 solo sonidos porque otra app usa el audio, 2 todo ----------
    private volatile int audio;
    private AudioManager am;
    private final Handler reloj = new Handler();
    private final AudioManager.OnAudioFocusChangeListener foco = new AudioManager.OnAudioFocusChangeListener() {
        public void onAudioFocusChange(int c) { if (audio != 0 && c != AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) pon(c == AudioManager.AUDIOFOCUS_GAIN ? 2 : 1); }
    };
    // Se mira al volver, antes de que Eco suene: así lo que esté sonando es de otra app, y no se la interrumpe
    private final Runnable mira = new Runnable() { public void run() {
        boolean libre = !am.isMusicActive()
            && am.requestAudioFocus(foco, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        pon(libre ? 2 : 1);
    } };

    private void pon(int n) { audio = n; if (alive) web.evaluateJavascript("window.audio&&audio(" + n + ")", null); }

    @Override protected void onResume() { super.onResume(); reloj.postDelayed(mira, 400); }

    @Override protected void onPause() {
        reloj.removeCallbacks(mira);
        pon(0);
        am.abandonAudioFocus(foco);
        super.onPause();
    }

    @Override protected void onDestroy() {
        alive = false;
        if (lock != null && lock.isHeld()) lock.release();
        if (isFinishing()) stopServer();
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() { web.evaluateJavascript("window.atrasMovil?atrasMovil():window.atras&&atras()", null); }

    private void goHome(String error) { home = true; web.loadUrl(error == null ? HOME : HOME + "#" + Uri.encode(error)); }

    private static synchronized void stopServer() { if (server != null) { server.stop(); server = null; } }

    private static String hostUrl(String name) {
        return "http://127.0.0.1:" + server.port + "/#k=" + key + "&n=" + Uri.encode(name);
    }

    private File save() { return new File(getFilesDir(), "partida.bin"); }

    private void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { if (alive && home) web.evaluateJavascript(code, null); } });
    }

    private void fail(String m) { js("err(" + org.json.JSONObject.quote(m) + ")"); }

    private void host(final String name, final boolean resume) {
        new Thread(new Runnable() { public void run() {
            synchronized (MainActivity.class) {
                stopServer();
                key = UUID.randomUUID().toString();
                final android.content.res.AssetManager am = getApplicationContext().getAssets();
                Server s = new Server(new Server.Files() {
                    public InputStream open(String p) throws IOException { return am.open("web/" + p); }
                }, save(), key);
                if (resume) {
                    Game g = Server.load(save());
                    if (g == null) { fail("No se ha podido recuperar la partida guardada."); return; }
                    s.game = g;
                }
                try { s.start(Server.PORT); } catch (IOException e) { fail("No se ha podido crear la partida: " + e.getMessage()); return; }
                server = s;
            }
            runOnUiThread(new Runnable() { public void run() { if (alive && server != null) { home = false; web.loadUrl(hostUrl(name)); } } });
        } }).start();
    }

    private SharedPreferences prefs() { return getSharedPreferences("eco", MODE_PRIVATE); }

    class Bridge {
        @JavascriptInterface public int audio() { return audio; }
        // música y sonidos, de 0 a 100, en un solo número: música * 256 + sonidos
        @JavascriptInterface public int volumenes() { return prefs().getInt("volumenes", 100 * 256 + 100); }
        @JavascriptInterface public void guardaVolumenes(int m, int s) { if (home) prefs().edit().putInt("volumenes", Math.max(0, Math.min(100, m)) * 256 + Math.max(0, Math.min(100, s))).apply(); }

        @JavascriptInterface public void crear(String name) { if (home) host(name, false); }
        @JavascriptInterface public void reanudar() { if (home) host("", true); }
        @JavascriptInterface public boolean guardada() { return home && Server.load(save()) != null; }

        @JavascriptInterface public void unir(final String url, final String name) {
            if (!home || !url.matches("http://[0-9.]+:[0-9]+")) return;
            new Thread(new Runnable() { public void run() {
                boolean ok = false;
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url + "/api/info").openConnection(java.net.Proxy.NO_PROXY);
                    c.setConnectTimeout(3000);
                    c.setReadTimeout(3000);
                    byte[] buf = new byte[400];
                    InputStream in = c.getInputStream();
                    int n = in.read(buf);
                    ok = n > 0 && new String(buf, 0, n, "UTF-8").contains(Server.ID);
                    c.disconnect();
                } catch (IOException ignored) { }
                if (!ok) { fail("No hay ninguna partida en esa dirección. Comprueben que están en la misma wifi y que quien creó la partida tiene la app abierta."); return; }
                runOnUiThread(new Runnable() { public void run() { if (alive) { home = false; web.loadUrl(url + "/#n=" + Uri.encode(name)); } } });
            } }).start();
        }

        @JavascriptInterface public void buscar() {
            if (searching) return;
            searching = true;
            new Thread(new Runnable() { public void run() {
                int misses = 0;
                while (alive && home) {
                    JSONArray a = Server.discover(1800);
                    misses = a.length() == 0 ? misses + 1 : 0;
                    if (a.length() > 0 || misses > 2) js("window.found&&found(" + a + ")");
                }
                searching = false;
                if (alive && home) buscar();
            } }).start();
        }

        @JavascriptInterface public void salir() {
            runOnUiThread(new Runnable() { public void run() { if (!alive) return; goHome(null); new Thread(new Runnable() { public void run() { stopServer(); } }).start(); } });
        }

        @JavascriptInterface public void cerrar() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
    }

    class Client extends WebViewClient {
        @SuppressWarnings("deprecation")
        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
            if (!url.startsWith("https://creativecommons.org/")) return !url.startsWith("http://") && !url.startsWith(HOME);
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (ActivityNotFoundException ignored) { }
            return true;
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame() && !r.getUrl().toString().startsWith("file:")) goHome("Se ha perdido la conexión con el móvil principal.");
        }
    }
}
