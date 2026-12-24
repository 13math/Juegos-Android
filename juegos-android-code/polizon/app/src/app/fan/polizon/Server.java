package app.fan.polizon;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Servidor HTTP mínimo que corre en el móvil anfitrión. No depende de Android. */
public class Server {
    public interface Files { InputStream open(String path) throws IOException; }

    public static final int PORT = 8771, UDP = 45461;
    static final String HELLO = "POLIZON?1", ID = "polizon";
    static final long HOLD = 7000, GONE = 4000;
    static final int MAX_BODY = 8192;

    final Files files;
    final File save;
    final String hostKey;
    public Game game = new Game();
    public int port;
    String testIp;                         // solo para las pruebas

    private ServerSocket ss;
    private DatagramSocket udp;
    private volatile boolean run = true;
    private ThreadPoolExecutor pool;
    private final Map<String, Long> seen = new HashMap<String, Long>();
    private final Map<String, Integer> open = new HashMap<String, Integer>();
    private int savedVersion = -1;
    private long savedAt = 0;
    private List<String> urls = new ArrayList<String>();
    private long urlsAt = 0;

    public Server(Files f, File save, String hostKey) {
        files = f;
        this.save = save;
        this.hostKey = hostKey;
        try {
            java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(f.open("lugares.txt"), "UTF-8"));
            List<Game.Place> l = new ArrayList<Game.Place>();
            for (String x; (x = r.readLine()) != null; ) if (x.trim().length() > 0) l.add(Game.parse(x));
            r.close();
            Game.BASE = l;
            r = new java.io.BufferedReader(new java.io.InputStreamReader(f.open("pistas.txt"), "UTF-8"));
            for (String x; (x = r.readLine()) != null; ) if (x.trim().length() > 0) Game.clueLine(x);
            r.close();
        } catch (IOException e) { throw new RuntimeException(e); }
    }

    // ------------------------------------------------------------------ arranque
    public void start(int wanted) throws IOException {
        IOException last = null;
        for (int i = 0; i < 10 && ss == null; i++) {
            ServerSocket s = new ServerSocket();
            try {
                s.setReuseAddress(true);
                if (game.local) s.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), wanted + i)); // nadie entra desde fuera
                else s.bind(new InetSocketAddress(wanted + i));
                ss = s;
            } catch (IOException e) { last = e; s.close(); }
        }
        if (ss == null) throw last;
        port = ss.getLocalPort();
        pool = new ThreadPoolExecutor(2, 80, 30, TimeUnit.SECONDS, new SynchronousQueue<Runnable>());
        thread("http", new Runnable() { public void run() { accept(); } });
        thread("tick", new Runnable() { public void run() { tick(); } });
        if (!game.local) thread("udp", new Runnable() { public void run() { answer(); } });
    }

    private void thread(String n, Runnable r) { Thread t = new Thread(r, n); t.setDaemon(true); t.start(); }

    public void stop() {
        run = false;
        try { if (ss != null) ss.close(); } catch (IOException ignored) { }
        if (udp != null) udp.close();
        if (pool != null) pool.shutdownNow();
    }

    /** Recupera una partida guardada; null si no hay ninguna a medias. */
    public static Game load(File f) {
        if (f == null || !f.exists()) return null;
        try {
            ObjectInputStream in = new ObjectInputStream(new FileInputStream(f));
            try {
                Game g = (Game) in.readObject();
                return g.phase.equals("lobby") || g.phase.equals("over") ? null : g;
            } finally { in.close(); }
        } catch (Exception e) { return null; }
    }

    private void store() {
        if (save == null) return;
        byte[] data;
        synchronized (game) {
            long now = System.currentTimeMillis();
            if (game.version == savedVersion && !(game.phase.equals("play") && now - savedAt > 5000)) return;   // el reloj también se guarda
            savedAt = now;
            savedVersion = game.version;
            try {
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                ObjectOutputStream o = new ObjectOutputStream(b);
                o.writeObject(game);
                o.close();
                data = b.toByteArray();
            } catch (IOException e) { return; }
        }
        try {
            File tmp = new File(save.getPath() + ".tmp");
            FileOutputStream o = new FileOutputStream(tmp);
            o.write(data);
            o.close();
            tmp.renameTo(save);
        } catch (IOException ignored) { }
    }

    // ------------------------------------------------------------------ latido: presencia y guardado
    private void tick() {
        while (run) {
            try {
                synchronized (game) {
                    long now = System.currentTimeMillis();
                    boolean ch = false;
                    if (game.tick()) game.notifyAll();
                    for (Game.P p : game.players) {
                        Integer n = open.get(p.id);
                        Long s = seen.get(p.id);
                        boolean on = (n != null && n > 0) || (s != null && now - s < GONE);
                        if (on != p.online) { p.online = on; ch = true; }
                    }
                    if (ch) { game.touch(); game.notifyAll(); }
                }
                store();
                Thread.sleep(400);
            } catch (InterruptedException e) { return; }
            catch (RuntimeException e) { e.printStackTrace(); }
        }
    }

    // ------------------------------------------------------------------ HTTP
    private void accept() {
        while (run) {
            final Socket s;
            try { s = ss.accept(); } catch (IOException e) { if (!run) return; continue; }
            try {
                pool.execute(new Runnable() { public void run() { serve(s); } });
            } catch (RuntimeException full) { try { s.close(); } catch (IOException ignored) { } }
        }
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        int c;
        while ((c = in.read()) >= 0 && c != '\n') { if (c != '\r') b.append((char) c); if (b.length() > 8000) throw new IOException("long"); }
        return c < 0 && b.length() == 0 ? null : b.toString();
    }

    private void serve(Socket s) {
        try {
            s.setSoTimeout(20000);
            s.setTcpNoDelay(true);
            InputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = s.getOutputStream();
            while (run) {
                String rl = line(in);
                if (rl == null) return;
                String[] r = rl.split(" ");
                if (r.length < 2) return;
                int len = 0;
                String token = null, h;
                int lines = 0;
                while ((h = line(in)) != null && h.length() > 0) {
                    if (++lines > 100) return;
                    int c = h.indexOf(':');
                    if (c < 0) continue;
                    String k = h.substring(0, c).trim().toLowerCase(java.util.Locale.ROOT), v = h.substring(c + 1).trim();
                    if (k.equals("content-length")) len = Integer.parseInt(v);
                    else if (k.equals("x-token")) token = v;
                }
                String path = r[1], q = "";
                int i = path.indexOf('?');
                if (i >= 0) { q = path.substring(i + 1); path = path.substring(0, i); }
                if (len < 0 || len > MAX_BODY) return;
                byte[] body = new byte[len];
                for (int o = 0; o < len; ) { int n = in.read(body, o, len - o); if (n < 0) return; o += n; }
                if (path.startsWith("/api/")) api(out, r[0], path.substring(5), q, token, new String(body, "UTF-8"));
                else file(out, path);
            }
        } catch (Exception ignored) {
        } finally { try { s.close(); } catch (IOException ignored) { } }
    }

    private static void send(OutputStream out, int code, String type, byte[] b, boolean cache) throws IOException {
        String h = "HTTP/1.1 " + code + (code == 200 ? " OK" : " Error") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + b.length
                + "\r\nCache-Control: " + (cache ? "max-age=86400" : "no-store")
                + "\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\nConnection: keep-alive\r\n\r\n";
        ByteArrayOutputStream o = new ByteArrayOutputStream(h.length() + b.length);
        o.write(h.getBytes("UTF-8"));
        o.write(b);
        out.write(o.toByteArray());
        out.flush();
    }

    private static String type(String p) {
        return p.endsWith(".html") ? "text/html; charset=utf-8" : p.endsWith(".js") ? "text/javascript; charset=utf-8"
                : p.endsWith(".css") ? "text/css; charset=utf-8" : p.endsWith(".png") ? "image/png" : p.endsWith(".webp") ? "image/webp"
                : p.endsWith(".jpg") ? "image/jpeg" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
    }

    private void file(OutputStream out, String p) throws IOException {
        if (p.equals("/")) p = "/game.html";
        if (!p.matches("/[A-Za-z0-9_/-]+\\.[a-z0-9]+")) { send(out, 404, "text/plain", new byte[0], false); return; }
        byte[] b;
        try {
            InputStream in = files.open(p.substring(1));
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
            in.close();
            b = o.toByteArray();
        } catch (IOException e) { send(out, 404, "text/plain", new byte[0], false); return; }
        send(out, 200, type(p), b, p.startsWith("/img/") || p.startsWith("/font/"));
    }

    private void json(OutputStream out, int code, JSONObject o) throws IOException {
        send(out, code, "application/json; charset=utf-8", o.toString().getBytes("UTF-8"), false);
    }

    private static int num(String q, String k) {
        for (String s : q.split("&")) if (s.startsWith(k + "=")) try { return Integer.parseInt(s.substring(k.length() + 1)); } catch (NumberFormatException e) { return -1; }
        return -1;
    }

    /** Quién manda la petición: el jugador del token o, con un solo móvil, el anfitrión. */
    private Game.P who(String token) {
        Game.P me = game.byToken(token);
        if (me != null) seen.put(me.id, System.currentTimeMillis());
        return me;
    }

    private void api(OutputStream out, String method, String path, String q, String token, String body) throws Exception {
        try {
            if (path.equals("info")) {
                synchronized (game) {
                    Game.P h = game.byId(game.hostId == null ? "" : game.hostId);
                    json(out, 200, new JSONObject().put("game", ID).put("host", h == null ? "" : h.name)
                            .put("players", game.players.size()).put("open", game.phase.equals("lobby")));
                }
                return;
            }
            if (path.equals("poll")) { poll(out, num(q, "v"), token, q); return; }
            if (!method.equals("POST")) { json(out, 405, new JSONObject().put("error", "método")); return; }
            JSONObject a = new JSONObject(body);
            if (path.equals("join")) {
                JSONObject res = new JSONObject();
                synchronized (game) {
                    Game.need(!game.local, "Esta partida se juega en un solo móvil.");
                    boolean host = hostKey.equals(a.optString("key"));
                    Game.P old = host && game.hostId != null ? game.byId(game.hostId) : null;
                    if (!host && game.hostId == null) throw new Game.Err("La partida todavía se está creando.");
                    Game.P p = old != null ? old : game.join(a.optString("name"));
                    if (host) game.hostId = p.id;
                    seen.put(p.id, System.currentTimeMillis());
                    res.put("token", p.token).put("id", p.id);
                    game.notifyAll();
                }
                json(out, 200, res);
                return;
            }
            if (path.equals("act")) {
                synchronized (game) {
                    if (game.local && hostKey.equals(token)) local(a);
                    else {
                        Game.P me = who(token);
                        if (me == null) { json(out, 403, new JSONObject().put("error", "Ya no estás en esta sala.")); return; }
                        act(me, a);
                    }
                    game.notifyAll();
                }
                json(out, 200, new JSONObject().put("ok", true));
                return;
            }
            json(out, 404, new JSONObject().put("error", "No existe."));
        } catch (Game.Err e) { json(out, 400, new JSONObject().put("error", e.getMessage())); }
        catch (JSONException e) { json(out, 400, new JSONObject().put("error", "Petición no válida.")); }
    }

    /** Un solo móvil: la pantalla juega por todo el mundo y lleva también la sala. */
    private void local(JSONObject a) throws Game.Err {
        String k = a.optString("a");
        if (k.startsWith("host.")) host(null, k.substring(5), a);
        else if (k.equals("place.add")) game.addPlaces("", a.optString("text"));
        else if (k.equals("name.add")) {
            Game.need(!game.playing(), "Los nombres se añaden antes de empezar.");
            for (String n : a.optString("text").split("[,;\\n]")) if (n.trim().length() > 0) game.join(n);
        } else if (k.equals("name.del")) {
            Game.P p = game.byId(a.optString("id"));
            Game.need(p != null && !game.playing(), "Ahora no se puede.");
            game.remove(p);
        }
        else if (k.equals("place.del")) game.delPlace(a.optString("w"));
        else game.act(null, a);
    }

    private void act(Game.P me, JSONObject a) throws Game.Err {
        String k = a.optString("a");
        boolean host = me.id.equals(game.hostId);
        if (k.equals("leave")) {
            Game.need(!host, "Quien creó la partida no puede salir de la sala.");
            game.remove(me);
        } else if (k.equals("place.add")) game.addPlaces(me.id, a.optString("text"));
        else if (k.equals("place.del")) {
            String w = a.optString("w");
            Game.need(host || me.id.equals(game.own.get(w)), "Solo puede quitarla quien la puso o quien creó la partida.");
            game.delPlace(w);
        } else if (k.startsWith("host.")) {
            Game.need(host, "Solo puede hacerlo quien creó la partida.");
            host(me, k.substring(5), a);
        } else game.act(me, a);
    }

    private void host(Game.P me, String k, JSONObject a) throws Game.Err {
        Game.P t = game.byId(a.optString("id"));
        if (k.equals("start")) game.start();
        else if (k.equals("lobby")) game.toLobby();
        else if (k.equals("unlock")) game.unlock();
        else if (k.equals("reset")) game.resetPoints();
        else if (k.equals("config")) {
            Game.need(!game.playing(), "Los ajustes se cambian antes de empezar.");
            if (a.has("mins")) game.mins = Math.max(1, Math.min(20, a.optInt("mins")));
            if (a.has("size")) game.size = a.optInt("size") == 30 ? 30 : a.optInt("size") == 12 ? 12 : 20;
            if (a.has("clues")) game.clues = a.optBoolean("clues");
            if (a.has("roles")) game.roles = a.optBoolean("roles");
            if (a.has("builtIn")) game.builtIn = a.optBoolean("builtIn");
            game.touch();
        } else {
            Game.need(t != null, "Esa persona ya no está.");
            if (k.equals("remove")) {
                Game.need(t != me, "Ahora no se puede.");
                game.remove(t);
            } else throw new Game.Err("Orden desconocida.");
        }
    }

    private void poll(OutputStream out, int v, String token, String q) throws Exception {
        JSONObject res;
        if (game.local) {
            if (!hostKey.equals(token)) { json(out, 403, new JSONObject().put("error", "Esta partida se juega en un solo móvil.")); return; }
            int pk = num(q, "peek");
            String peek = pk < 0 ? "" : "p" + pk;
            synchronized (game) {
                long end = System.currentTimeMillis() + HOLD;
                while (run && game.version == v && end > System.currentTimeMillis()) game.wait(Math.max(1, end - System.currentTimeMillis()));
                res = game.view(null, peek);
            }
            json(out, 200, res);
            return;
        }
        synchronized (game) {
            Game.P me = game.byToken(token);
            if (me == null) { res = null; }
            else {
                Integer n = open.get(me.id);
                open.put(me.id, n == null ? 1 : n + 1);
                try {
                    long end = System.currentTimeMillis() + HOLD;
                    while (run && game.version == v && game.players.contains(me)) {
                        long w = end - System.currentTimeMillis();
                        if (w <= 0) break;
                        game.wait(w);
                    }
                } finally {
                    open.put(me.id, open.get(me.id) - 1);
                    seen.put(me.id, System.currentTimeMillis());
                }
                if (!game.players.contains(me)) res = null;
                else {
                    res = game.view(me, "");
                    res.put("urls", new JSONArray(urls()));
                }
            }
        }
        if (res == null) json(out, 403, new JSONObject().put("error", "Ya no estás en esta sala."));
        else json(out, 200, res);
    }

    // ------------------------------------------------------------------ red local
    List<String> urls() {
        long now = System.currentTimeMillis();
        if (now - urlsAt > 4000) {
            urlsAt = now;
            urls = new ArrayList<String>();
            for (String ip : testIp != null ? Collections.singletonList(testIp) : addresses()) urls.add("http://" + ip + ":" + port);
        }
        return urls;
    }

    /** Direcciones de la red local, primero las de wifi y punto de acceso. */
    static List<String> addresses() {
        List<String> a = new ArrayList<String>(), b = new ArrayList<String>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                String name = n.getName().toLowerCase(java.util.Locale.ROOT);
                if (!n.isUp() || n.isLoopback() || name.matches("(rmnet|ccmni|pdp|tun|ppp|dummy|docker|clat|v4-).*")) continue;
                for (InetAddress i : Collections.list(n.getInetAddresses()))
                    if (i instanceof Inet4Address && i.isSiteLocalAddress())
                        (name.matches("(wlan|ap|swlan|softap|wifi).*") ? a : b).add(i.getHostAddress());
            }
        } catch (Exception ignored) { }
        a.addAll(b);
        return a;
    }

    private void answer() {
        try {
            udp = new DatagramSocket(null);
            udp.setReuseAddress(true);
            udp.bind(new InetSocketAddress(UDP));
            byte[] b = new byte[64];
            while (run) {
                DatagramPacket p = new DatagramPacket(b, b.length);
                udp.receive(p);
                if (!new String(b, 0, p.getLength(), "UTF-8").equals(HELLO)) continue;
                String host = "";
                int n;
                boolean o;
                synchronized (game) {
                    Game.P h = game.byId(game.hostId == null ? "" : game.hostId);
                    if (h != null) host = h.name;
                    n = game.players.size();
                    o = game.phase.equals("lobby");
                }
                byte[] r = new JSONObject().put("game", ID).put("host", host).put("players", n).put("open", o).put("port", port)
                        .toString().getBytes("UTF-8");
                udp.send(new DatagramPacket(r, r.length, p.getSocketAddress()));
            }
        } catch (Exception ignored) { }
    }

    /** Busca partidas abiertas en la red local. */
    public static JSONArray discover(int ms) {
        Map<String, JSONObject> found = new LinkedHashMap<String, JSONObject>();
        DatagramSocket s = null;
        try {
            s = new DatagramSocket();
            s.setBroadcast(true);
            s.setSoTimeout(250);
            byte[] q = HELLO.getBytes("UTF-8");
            List<InetAddress> to = new ArrayList<InetAddress>();
            to.add(InetAddress.getByName("255.255.255.255"));
            try {
                for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces()))
                    for (InterfaceAddress i : n.getInterfaceAddresses()) if (i != null && i.getBroadcast() != null) to.add(i.getBroadcast());
            } catch (Exception ignored) { }
            long end = System.currentTimeMillis() + ms, next = 0;
            byte[] b = new byte[512];
            while (System.currentTimeMillis() < end) {
                if (System.currentTimeMillis() >= next) {
                    next = System.currentTimeMillis() + 500;
                    for (InetAddress i : to) try { s.send(new DatagramPacket(q, q.length, i, UDP)); } catch (IOException ignored) { }
                }
                try {
                    DatagramPacket p = new DatagramPacket(b, b.length);
                    s.receive(p);
                    JSONObject o = new JSONObject(new String(b, 0, p.getLength(), "UTF-8"));
                    if (!ID.equals(o.optString("game"))) continue;
                    int pt = o.optInt("port");
                    String url = "http://" + p.getAddress().getHostAddress() + ":" + pt;
                    o.put("url", url);
                    found.put(url, o);
                } catch (IOException ignored) { } catch (JSONException ignored) { }
            }
        } catch (Exception ignored) {
        } finally { if (s != null) s.close(); }
        return new JSONArray(found.values());
    }
}
