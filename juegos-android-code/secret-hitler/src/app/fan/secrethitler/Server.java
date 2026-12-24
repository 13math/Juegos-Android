package app.fan.secrethitler;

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

    public static final int PORT = 8765, UDP = 45455;
    static final String HELLO = "SECRETHITLER?1";
    static final long HOLD = 7000, GONE = 4000;

    final Files files;
    final File save;
    final String hostKey;
    public Game game = new Game();
    public int port;
    String testIp;                         // solo para las pruebas
    long botDelay = 1400, eventDelay = 4200;

    private ServerSocket ss;
    private DatagramSocket udp;
    private volatile boolean run = true;
    private ThreadPoolExecutor pool;
    private final Map<String, Long> seen = new HashMap<String, Long>();
    private final Map<String, Integer> open = new HashMap<String, Integer>();
    private long botAt = 0;
    private int savedVersion = -1, botTurn = -1, botEvent = 0;
    private List<String> urls = new ArrayList<String>();
    private long urlsAt = 0;

    public Server(Files f, File save, String hostKey) { files = f; this.save = save; this.hostKey = hostKey; }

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
            if (game.version == savedVersion) return;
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

    // ------------------------------------------------------------------ latido: presencia, máquina y guardado
    private void tick() {
        while (run) {
            try {
                synchronized (game) {
                    long now = System.currentTimeMillis();
                    boolean ch = false;
                    for (Game.P p : game.players) {
                        Integer n = open.get(p.id);
                        Long s = seen.get(p.id);
                        boolean on = p.bot || game.local || (n != null && n > 0) || (s != null && now - s < GONE);
                        if (on != p.online) { p.online = on; ch = true; }
                    }
                    if (ch) game.touch();
                    if (game.phase.equals("debate")) {
                        if (game.debateEnd == 0) { game.debateEnd = now + Math.max(1, game.debate) * 1000L; game.touch(); }
                        boolean people = false;
                        for (Game.P p : game.players) if (!p.machine() && !p.dead) people = true;
                        if ((game.debate > 0 && now >= game.debateEnd) || !people) game.goOn();
                    }
                    if (game.turn != botTurn) {     // da tiempo a leer lo que acaba de pasar
                        boolean news = game.eventN != botEvent;
                        botTurn = game.turn;
                        botEvent = game.eventN;
                        botAt = now + (news ? eventDelay : botDelay);
                    }
                    if (now >= botAt && game.botStep()) botAt = now + (game.phase.equals("vote") ? botDelay / 4 : botDelay);
                    game.notifyAll();
                }
                store();
                Thread.sleep(botDelay < 50 ? 2 : 150);
            } catch (InterruptedException e) { return; }
            catch (RuntimeException e) { e.printStackTrace(); botAt = System.currentTimeMillis() + 1000; }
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
                String token = null, pin = "", h;
                int lines = 0;
                while ((h = line(in)) != null && h.length() > 0) {
                    if (++lines > 100) return;
                    int c = h.indexOf(':');
                    if (c < 0) continue;
                    String k = h.substring(0, c).trim().toLowerCase(java.util.Locale.ROOT), v = h.substring(c + 1).trim();
                    if (k.equals("content-length")) len = Integer.parseInt(v);
                    else if (k.equals("x-token")) token = v;
                    else if (k.equals("x-pin")) pin = v;
                }
                if (len < 0 || len > 8192) return;
                byte[] body = new byte[len];
                for (int o = 0; o < len; ) { int n = in.read(body, o, len - o); if (n < 0) return; o += n; }
                String path = r[1], q = "";
                int i = path.indexOf('?');
                if (i >= 0) { q = path.substring(i + 1); path = path.substring(0, i); }
                if (path.startsWith("/api/")) api(out, r[0], path.substring(5), q, token, pin, new String(body, "UTF-8"));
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
                : p.endsWith(".css") ? "text/css; charset=utf-8" : p.endsWith(".png") ? "image/png" : p.endsWith(".mp3") ? "audio/mpeg" : p.endsWith(".webp") ? "image/webp"
                : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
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

    private void api(OutputStream out, String method, String path, String q, String token, String pin, String body) throws Exception {
        try {
            if (path.equals("info")) {
                synchronized (game) {
                    Game.P h = game.byId(game.hostId == null ? "" : game.hostId);
                    json(out, 200, new JSONObject().put("game", "secrethitler").put("host", h == null ? "" : h.name)
                            .put("players", game.players.size()).put("open", game.phase.equals("lobby")));
                }
                return;
            }
            if (path.equals("poll")) { poll(out, num(q, "v"), token, q, pin); return; }
            if (!method.equals("POST")) { json(out, 405, new JSONObject().put("error", "método")); return; }
            JSONObject a = new JSONObject(body);
            if (path.equals("join")) {
                JSONObject res = new JSONObject();
                synchronized (game) {
                    Game.need(!game.local, "Esta partida se juega en un solo móvil.");
                    boolean host = hostKey.equals(a.optString("key"));
                    Game.P old = host && game.hostId != null ? game.byId(game.hostId) : null;
                    if (!host && game.hostId == null) throw new Game.Err("El anfitrión todavía está creando la sala.");
                    Game.P p = old != null ? old : game.join(a.optString("name"), false);
                    if (host) game.hostId = p.id;
                    seen.put(p.id, System.currentTimeMillis());
                    res.put("token", p.token).put("id", p.id);
                    game.notifyAll();
                }
                json(out, 200, res);
                return;
            }
            if (path.equals("act")) {
                String link;
                synchronized (game) {
                    if (game.local && hostKey.equals(token)) {
                        local(a);
                        game.notifyAll();
                        json(out, 200, new JSONObject().put("ok", true));
                        return;
                    }
                    Game.P me = game.byToken(token);
                    if (me == null) { json(out, 403, new JSONObject().put("error", "Ya no estás en esta sala.")); return; }
                    seen.put(me.id, System.currentTimeMillis());
                    a.remove("link");
                    act(me, a);
                    link = a.optString("link");
                    game.notifyAll();
                }
                json(out, 200, new JSONObject().put("ok", true).put("link", link));
                return;
            }
            json(out, 404, new JSONObject().put("error", "No existe."));
        } catch (Game.Err e) { json(out, 400, new JSONObject().put("error", e.getMessage())); }
        catch (JSONException e) { json(out, 400, new JSONObject().put("error", "Petición no válida.")); }
    }

    /** Un solo móvil: la pantalla actúa por quien tenga el turno ("as") y lleva también la sala. */
    private void local(JSONObject a) throws Game.Err {
        String k = a.optString("a");
        boolean lobby = game.phase.equals("lobby");
        Game.P t = game.byId(a.optString("id"));
        if (k.equals("host.pin") || k.equals("host.open")) pin(k, t, a);
        else if (k.equals("host.add")) game.join(a.optString("name"), false);
        else if (k.equals("host.remove")) {
            Game.need(lobby && t != null, "Ahora no se puede.");
            game.players.remove(t);
            game.touch();
        } else if (k.equals("host.votes")) {            // votación a la vez en la mesa
            Game.need(game.phase.equals("vote") && a.optInt("turn") == game.turn, "Esa votación ya ha terminado.");
            JSONObject n = a.optJSONObject("nein");
            for (Game.P p : new ArrayList<Game.P>(game.players))
                if (!p.dead && !p.machine() && game.phase.equals("vote")) {
                    try { game.act(p, new JSONObject().put("a", "vote").put("ja", n == null || !n.optBoolean(p.id))); }
                    catch (JSONException e) { throw new Game.Err("Petición no válida."); }
                }
        } else if (k.equals("host.start") || k.equals("host.again") || k.equals("host.bot") || k.equals("host.up")
                || k.equals("host.night") || k.equals("host.skip") || k.equals("host.more") || k.equals("host.config")) {
            host(null, k.substring(5), a, t, lobby);
        } else {
            Game.P me = game.byId(a.optString("as"));
            Game.need(!lobby && me != null && !me.bot, "Ahora no.");
            game.act(me, a);
        }
    }

    /** Poner el PIN la primera vez que se ve el rol, y comprobarlo las siguientes. */
    private void pin(String k, Game.P t, JSONObject a) throws Game.Err {
        Game.need(t != null && !t.bot && !game.phase.equals("lobby"), "Ahora no.");
        String pin = a.optString("pin");
        if (k.equals("host.pin")) {
            Game.need(game.phase.equals("roles") && !t.ready, "El PIN solo se puede poner al repartir los roles.");
            Game.need(pin.length() == 0 || pin.matches("[0-9]{4}"), "El PIN son 4 números.");
            t.pin = pin.length() == 0 ? null : pin;
            t.noPin = pin.length() == 0;
            t.fails = 0;
        } else {
            long now = System.currentTimeMillis();
            Game.need(now >= t.lockedUntil, "Demasiados intentos. Espera un minuto.");
            if (!roleOpen(t, pin)) {
                Game.need(t.pin != null, t.name + " no puso PIN, así que su rol no se puede volver a ver.");
                if (++t.fails >= 3) {
                    t.fails = 0;
                    t.lockedUntil = now + 60000;
                    game.event("t", "pin", "id", t.id);
                }
                game.touch();
                throw new Game.Err("Ese no es el PIN de " + t.name + ".");
            }
            t.fails = 0;
            t.views++;
        }
        game.touch();
    }

    private boolean roleOpen(Game.P t, String pin) {
        if (!game.usePin || game.phase.equals("over")) return true;
        return t.pin != null ? t.pin.equals(pin) : t.noPin && !t.ready && game.phase.equals("roles");
    }

    private void act(Game.P me, JSONObject a) throws Game.Err {
        String k = a.optString("a");
        boolean host = me.id.equals(game.hostId), lobby = game.phase.equals("lobby");
        if (k.equals("leave")) {
            Game.need(lobby && !host, "Ahora no puedes salir de la sala.");
            game.players.remove(me);
            game.touch();
        } else if (k.startsWith("host.")) {
            Game.need(host, "Solo puede hacerlo el anfitrión.");
            host(me, k.substring(5), a, game.byId(a.optString("id")), lobby);
        } else {
            Game.need(!lobby, "La partida no ha empezado.");
            me.auto = false;
            game.act(me, a);
        }
    }

    private void host(Game.P me, String k, JSONObject a, Game.P t, boolean lobby) throws Game.Err {
            if (k.equals("start")) game.start();
            else if (k.equals("again")) game.again();
            else if (k.equals("night")) { Game.need(game.phase.equals("night"), "Ahora no."); game.nextPresident(); }
            else if (k.equals("skip")) { Game.need(game.phase.equals("debate") && a.optInt("turn") == game.turn, "El debate ya ha terminado."); game.goOn(); }
            else if (k.equals("more")) { Game.need(game.phase.equals("debate") && game.debate > 0, "El debate ya ha terminado."); game.debateEnd = Math.max(System.currentTimeMillis(), game.debateEnd) + 60000; game.touch(); }
            else if (k.equals("config")) {
                if (a.has("debate")) game.debate = Math.max(-1, Math.min(1800, a.optInt("debate")));
                if (lobby) {
                    game.ritual = a.optBoolean("ritual", game.ritual);
                    game.hitlerKnows = a.optBoolean("hitlerKnows", game.hitlerKnows);
                    game.usePin = a.optBoolean("pin", game.usePin);
                }
                game.touch();
            }
            else if (k.equals("bot")) {
                for (String n : Game.BOTS) {
                    boolean used = false;
                    for (Game.P p : game.players) if (p.name.equalsIgnoreCase(n)) used = true;
                    if (!used) { game.join(n, true); return; }
                }
                throw new Game.Err("La sala está llena (máximo 10).");
            } else if (k.equals("remove")) {
                Game.need(lobby && t != null && t != me, "Ahora no se puede.");
                game.players.remove(t);
                game.touch();
            } else if (k.equals("up")) {
                int i = game.players.indexOf(t);
                Game.need(lobby && i > 0, "Ahora no se puede.");
                Collections.swap(game.players, i, i - 1);
                game.touch();
            } else if (k.equals("link")) {      // nuevo acceso para quien ha cambiado de móvil: anula el anterior
                Game.need(t != null && !t.bot && t != me && !t.online, "Solo sirve para quien se ha desconectado.");
                t.token = Game.newToken();
                a.remove("a");
                try { a.put("link", t.token); } catch (JSONException e) { throw new Game.Err("Error."); }
                game.touch();
            } else if (k.equals("auto")) {
                Game.need(!lobby && t != null && !t.bot && !t.dead && (t.auto || !t.online), "Solo sirve para quien se ha desconectado.");
                t.auto = !t.auto;
                game.touch();
            } else throw new Game.Err("Orden desconocida.");
    }

    private void poll(OutputStream out, int v, String token, String q, String pin) throws Exception {
        JSONObject res;
        if (game.local) {
            if (!hostKey.equals(token)) { json(out, 403, new JSONObject().put("error", "Esta partida se juega en un solo móvil.")); return; }
            int as = num(q, "as");
            synchronized (game) {
                long end = System.currentTimeMillis() + HOLD;
                while (run && game.version == v && end > System.currentTimeMillis()) game.wait(Math.max(1, end - System.currentTimeMillis()));
                Game.P me = as < 0 ? null : game.byId("p" + as);
                res = game.view(me, me != null && roleOpen(me, pin));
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
                    if (me.auto) { me.auto = false; game.touch(); }  // ha vuelto: recupera su sitio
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
                    res = game.view(me);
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
                byte[] r = new JSONObject().put("game", "secrethitler").put("host", host).put("players", n).put("open", o).put("port", port)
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
                    if (!"secrethitler".equals(o.optString("game"))) continue;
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
