package app.fan.polizon;

import java.io.Serializable;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reglas de Polizón. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 1L;
    public static final int MIN = 3, MAX = 10, MAX_OWN = 30, MIN_OWN = 6;

    /** Una escala: dibujo, nombre y papeles (vacíos en las que añade el grupo). */
    public static class Place implements Serializable {
        private static final long serialVersionUID = 1L;
        final String id, name;
        final String[] roles;
        Place(String id, String name, String[] roles) { this.id = id; this.name = name; this.roles = roles; }
    }

    /** Escalas de la aplicación; las carga el servidor al arrancar. */
    static List<Place> BASE = new ArrayList<Place>();

    /** Pistas vagas para el polizón -> dibujos de las escalas a las que les va bien. */
    static final Map<String, Set<String>> CLUES = new LinkedHashMap<String, Set<String>>();
    static final int SAME = 4;             // escalas de la lista que cumplen la pista, contando la buena

    static void clueLine(String line) {
        String[] c = line.trim().split("\\|");
        CLUES.put(c[0], new HashSet<String>(Arrays.asList(c[1].split(","))));
    }

    static Place parse(String line) {
        String[] c = line.trim().split("\\|");
        return new Place(c[0], c[1], Arrays.copyOfRange(c, 2, c.length));
    }

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 1L;
        String id, token, name, role = "";
        int flag, points, gained;
        boolean in, accused;               // juega esta ronda; ya ha señalado a alguien en esta ronda
        transient boolean online;
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";                // lobby deal play vote final over
    int version = 1, nextId = 1, turn = 0, round = 0;
    String hostId;
    boolean local;                         // un solo móvil que se va pasando
    int mins = 8, size = 20;               // minutos por ronda; escalas posibles
    boolean roles = true, builtIn = true;  // repartir papeles; usar las escalas de la aplicación
    boolean clues = false;                 // dar una pista vaga al polizón
    String clue = "";                      // la de esta ronda (vacía si no hay)
    final LinkedHashMap<String, String> own = new LinkedHashMap<String, String>();   // escala propia -> quién la puso
    final Set<String> used = new HashSet<String>();
    List<Place> list = new ArrayList<Place>();
    Place place, guess;
    String spyId = "", spyName = "", firstId = "", accuser = "", suspect = "";
    int dealAt = 0;
    final LinkedHashMap<String, String> votes = new LinkedHashMap<String, String>();
    long left = 0;                         // tiempo que quedaba en `since`
    boolean crewWins;
    String why = "", notice = "", last = "";
    transient long since = System.currentTimeMillis();
    transient Random rnd = new SecureRandom();

    private void writeObject(java.io.ObjectOutputStream out) throws java.io.IOException {
        left = remaining();
        since = System.currentTimeMillis();
        out.defaultWriteObject();
    }

    private void readObject(java.io.ObjectInputStream in) throws java.io.IOException, ClassNotFoundException {
        in.defaultReadObject();
        rnd = new SecureRandom();
        since = System.currentTimeMillis();
    }

    // ------------------------------------------------------------------ utilidades
    P byId(String id) { for (P p : players) if (p.id.equals(id)) return p; return null; }
    P byToken(String t) { if (t != null) for (P p : players) if (t.equals(p.token)) return p; return null; }
    void touch() { version++; }
    boolean playing() { return !phase.equals("lobby") && !phase.equals("over"); }
    static void need(boolean c, String m) throws Err { if (!c) throw new Err(m); }
    static String newToken() {
        byte[] b = new byte[18];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    long remaining() { return phase.equals("play") ? Math.max(0, left - (System.currentTimeMillis() - since)) : left; }

    private void go(String ph) {
        left = remaining();
        since = System.currentTimeMillis();
        phase = ph;
        turn++;
        touch();
    }

    List<P> crew() { List<P> l = new ArrayList<P>(); for (P p : players) if (p.in) l.add(p); return l; }

    P join(String name) throws Err {
        name = name == null ? "" : name.trim().replaceAll("\\s+", " ");
        if (name.length() > 14) name = name.substring(0, 14);
        need(name.length() > 0, "Escribe un nombre.");
        need(players.size() < MAX, "El barco está lleno (máximo " + MAX + ").");
        for (P p : players) need(!p.name.equalsIgnoreCase(name), "Ya hay alguien que se llama " + p.name + ".");
        P p = new P();
        p.id = "p" + nextId++;
        p.token = newToken();
        p.name = name;
        Set<Integer> f = new HashSet<Integer>();
        for (P q : players) f.add(q.flag);
        while (f.contains(p.flag)) p.flag++;
        players.add(p);
        touch();
        return p;
    }

    void remove(P p) {
        if (!players.remove(p)) return;
        votes.remove(p.id);
        if (p.id.equals(hostId) && !players.isEmpty()) hostId = players.get(0).id;
        if (playing() && p.in) {
            if (p.id.equals(spyId) || crew().size() < MIN) {
                phase = "lobby";
                turn++;
                notice = "Se ha ido " + p.name + " y la ronda no puede seguir. Repartan otra vez.";
            } else if (phase.equals("vote")) {
                if (p.id.equals(suspect) || p.id.equals(accuser)) resume(); else tally();
            } else if (phase.equals("final")) {
                for (java.util.Iterator<String> i = votes.values().iterator(); i.hasNext(); ) if (i.next().equals(p.id)) i.remove();
                tally();
            }
        }
        touch();
    }

    // ------------------------------------------------------------------ escalas
    static String clean(String s) {
        s = s.trim().replaceAll("\\s+", " ");
        return s.length() == 0 ? s : s.substring(0, 1).toUpperCase(new Locale("es")) + s.substring(1);
    }

    /** Para comparar y ordenar: sin mayúsculas, tildes ni artículo. */
    static String plain(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD).replaceAll("[^a-z0-9 ]", "").replaceAll("^(el|la|los|las|un|una) ", "").trim();
    }

    int addPlaces(String by, String text) throws Err {
        need(!playing(), "Las escalas se añaden antes de empezar.");
        int n = 0;
        boolean bad = false;
        for (String raw : text.split("[,;\\n]")) {
            String w = clean(raw);
            if (w.length() == 0) continue;
            if (w.length() < 2 || w.length() > 24 || plain(w).length() == 0) { bad = true; continue; }
            boolean dup = false;
            for (String o : own.keySet()) if (plain(o).equals(plain(w))) dup = true;
            for (Place o : BASE) if (plain(o.name).equals(plain(w))) dup = true;
            if (dup) continue;
            need(own.size() < MAX_OWN, "Ya hay " + MAX_OWN + " escalas propias, que es el máximo.");
            own.put(w, by);
            n++;
        }
        if (n > 0) touch();
        else need(false, bad ? "Cada escala puede tener de 2 a 24 letras." : "Esa escala ya está.");
        return n;
    }

    void delPlace(String w) throws Err {
        need(!playing(), "Las escalas se quitan antes de empezar.");
        need(own.remove(w) != null, "Esa escala ya no está.");
        touch();
    }

    /** Las primeras son las que hace más tiempo que no salen. */
    private List<Place> mixed(List<Place> l) {
        l = new ArrayList<Place>(l);
        Collections.shuffle(l, rnd);
        return l;
    }

    String missing() {
        int n = players.size();
        if (n < MIN) return "Hacen falta al menos " + MIN + " personas" + (n == 0 ? "." : ". Falta" + (MIN - n == 1 ? " 1." : "n " + (MIN - n) + "."));
        if (!builtIn && own.size() < MIN_OWN) return "Para jugar solo con escalas propias hacen falta al menos " + MIN_OWN + ".";
        return null;
    }

    // ------------------------------------------------------------------ ronda
    void start() throws Err {
        need(!playing(), "La ronda ya ha empezado.");
        String m = missing();
        need(m == null, m);
        List<Place> l = new ArrayList<Place>(), mine = new ArrayList<Place>();
        for (String w : own.keySet()) mine.add(new Place("propia", w, new String[0]));
        for (Place p : mixed(mine)) if (l.size() < size) l.add(p);
        if (builtIn) for (Place p : mixed(BASE)) if (l.size() < size) l.add(p);
        List<Place> fresh = new ArrayList<Place>();
        for (Place p : l) if (!used.contains(p.name)) fresh.add(p);
        if (fresh.isEmpty()) { for (Place p : l) used.remove(p.name); for (Place p : l) if (!p.name.equals(last)) fresh.add(p); }
        place = fresh.get(rnd.nextInt(fresh.size()));
        used.add(place.name);
        last = place.name;
        clue = clues ? pickClue(l) : "";
        Collections.sort(l, new Comparator<Place>() { public int compare(Place a, Place b) { return plain(a.name).compareTo(plain(b.name)); } });
        list = l;
        P spy = players.get(rnd.nextInt(players.size()));
        spyId = spy.id;
        spyName = spy.name;
        firstId = players.get(rnd.nextInt(players.size())).id;
        List<String> r = new ArrayList<String>(Arrays.asList(place.roles));
        Collections.shuffle(r, rnd);
        int i = 0;
        for (P p : players) {
            p.in = true;
            p.accused = false;
            p.gained = 0;
            p.role = p == spy || !roles || r.isEmpty() ? "" : r.get(i++ % r.size());
        }
        votes.clear();
        guess = null;
        accuser = suspect = why = notice = "";
        dealAt = 0;
        round++;
        phase = "lobby";
        left = mins * 60000L;
        go(local ? "deal" : "play");
    }

    /** Elige una pista que cumpla la escala y se asegura de que en la lista haya otras que también la cumplan. */
    private String pickClue(List<Place> l) {
        List<String> c = new ArrayList<String>();
        for (Map.Entry<String, Set<String>> e : CLUES.entrySet()) if (e.getValue().contains(place.id)) c.add(e.getKey());
        if (c.isEmpty()) return "";
        String t = c.get(rnd.nextInt(c.size()));
        Set<String> ok = CLUES.get(t);
        int n = 0;
        for (Place p : l) if (ok.contains(p.id)) n++;
        for (Place p : mixed(BASE)) {
            if (n >= SAME) break;
            if (!ok.contains(p.id) || l.contains(p)) continue;
            for (Place q : mixed(l)) if (!q.id.equals("propia") && !ok.contains(q.id)) { l.set(l.indexOf(q), p); n++; break; }
        }
        return t;
    }

    void toLobby() throws Err {
        need(!phase.equals("lobby"), "Ya están en el puerto.");
        phase = "lobby";
        notice = "";
        for (P p : players) p.in = false;
        turn++;
        touch();
    }

    void resetPoints() throws Err {
        need(!playing(), "Ahora no se puede.");
        for (P p : players) p.points = p.gained = 0;
        round = 0;
        touch();
    }

    private void resume() {
        votes.clear();
        accuser = suspect = "";
        go("play");
    }

    /** Lo llama el servidor cada poco: al acabarse el tiempo se pasa a la votación final. */
    boolean tick() {
        if (!phase.equals("play") || remaining() > 0) return false;
        votes.clear();
        go("final");
        return true;
    }

    private void finish(boolean crew, String reason) {
        P spy = byId(spyId);
        for (P p : crew()) {
            p.gained = 0;
            if (crew && p != spy) p.gained = 1 + (reason.equals("caught") && (p.id.equals(accuser) || spyId.equals(votes.get(p.id))) ? 1 : 0);
            if (!crew && p == spy) p.gained = reason.equals("escaped") ? 2 : 4;
            p.points += p.gained;
        }
        crewWins = crew;
        why = reason;
        go("over");
    }

    /** Cuenta los votos cuando ya no falta nadie (o se cierra la votación final). */
    private void tally() { tally(false); }

    private void tally(boolean close) {
        if (phase.equals("vote")) {
            for (P p : crew()) if (!p.id.equals(suspect) && !votes.containsKey(p.id)) return;
            for (P p : crew()) if ("no".equals(votes.get(p.id))) { resume(); return; }
            votes.clear();
            finish(suspect.equals(spyId), suspect.equals(spyId) ? "caught" : "innocent");
        } else if (phase.equals("final")) {
            if (!close) for (P p : crew()) if (!votes.containsKey(p.id)) return;
            String top = "";
            int best = 0;
            boolean tie = false;
            for (P p : crew()) {
                int n = 0;
                for (String v : votes.values()) if (v.equals(p.id)) n++;
                if (n > best) { best = n; top = p.id; tie = false; } else if (n == best) tie = true;
            }
            suspect = tie ? "" : top;
            if (tie || best == 0) finish(false, "escaped");
            else finish(top.equals(spyId), top.equals(spyId) ? "caught" : "innocent");
        }
    }

    /** me es null cuando se juega con un solo móvil. */
    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        if (a.has("turn")) need(a.optInt("turn") == turn, "Eso ya ha pasado.");
        need(me == null || me.in, "Entrarás en la próxima ronda.");
        P t = byId(a.optString("id"));
        if (k.equals("seen")) {
            need(phase.equals("deal") && me == null, "Los pasajes ya están repartidos.");
            dealAt++;
            if (dealAt >= players.size()) go("play"); else { turn++; touch(); }
        } else if (k.equals("accuse")) {
            need(phase.equals("play"), "Ahora no se puede señalar a nadie.");
            P by = me != null ? me : byId(a.optString("by"));
            need(by != null && t != null && t.in && by.in && t != by, "Elige a otra persona.");
            need(!by.accused, "Cada persona solo puede señalar una vez por ronda.");
            by.accused = true;
            accuser = by.id;
            suspect = t.id;
            votes.clear();
            votes.put(by.id, "si");
            go("vote");
        } else if (k.equals("vote")) {
            need(phase.equals("vote"), "Ahora no hay nada que votar.");
            boolean yes = a.optBoolean("yes");
            if (me == null) { for (P p : crew()) if (p != byId(suspect)) votes.put(p.id, yes ? "si" : "no"); }
            else {
                need(!me.id.equals(suspect), "Te señalan a ti: no puedes votar.");
                need(!votes.containsKey(me.id), "Ya has votado.");
                votes.put(me.id, yes ? "si" : "no");
                touch();
            }
            if (!yes) resume(); else tally();        // con un solo «no» ya no hay unanimidad
        } else if (k.equals("guess")) {
            need(phase.equals("play"), "Ahora no se puede adivinar.");
            need(me == null || me.id.equals(spyId), "Solo puede adivinar la escala quien va de polizón.");
            Place g = null;
            for (Place p : list) if (p.name.equals(a.optString("place"))) g = p;
            need(g != null, "Elige una escala de la lista.");
            guess = g;
            boolean ok = g.name.equals(place.name);
            finish(!ok, ok ? "guessed" : "wrong");
        } else if (k.equals("final")) {
            need(phase.equals("final"), "Todavía queda tiempo.");
            if (me == null) {
                if (t == null) finish(false, "escaped");
                else { suspect = t.id; finish(t.id.equals(spyId), t.id.equals(spyId) ? "caught" : "innocent"); }
            } else {
                need(t != null && t.in && t != me, "Elige a otra persona.");
                votes.put(me.id, t.id);
                touch();
                tally();
            }
        } else throw new Err("Orden desconocida.");
    }

    /** El anfitrión desatasca una votación si alguien no responde. */
    void unlock() throws Err {
        if (phase.equals("vote")) {
            P p = byId(accuser);
            if (p != null) p.accused = false;
            resume();
        } else if (phase.equals("final")) tally(true);
        else need(false, "Ahora no hay ninguna votación.");
    }

    // ------------------------------------------------------------------ lo que ve cada uno
    /** peek: con un solo móvil, de quién es el pasaje que está destapado (vacío si ninguno). */
    JSONObject view(P me, String peek) throws JSONException {
        JSONObject v = new JSONObject();
        boolean lobby = phase.equals("lobby"), over = phase.equals("over");
        v.put("v", version).put("phase", phase).put("turn", turn).put("local", local).put("round", round).put("notice", notice);
        v.put("cfg", new JSONObject().put("mins", mins).put("size", size).put("roles", roles).put("clues", clues).put("builtIn", builtIn));
        JSONArray ps = new JSONArray();
        for (P p : players) {
            JSONObject o = new JSONObject().put("id", p.id).put("name", p.name).put("flag", p.flag).put("points", p.points)
                    .put("online", p.online).put("host", p.id.equals(hostId)).put("in", p.in).put("accused", p.accused);
            if (phase.equals("vote") || phase.equals("final")) o.put("voted", votes.containsKey(p.id));
            if (over) o.put("role", p.role).put("gained", p.gained).put("spy", p.id.equals(spyId)).put("vote", votes.containsKey(p.id) ? votes.get(p.id) : "");
            ps.put(o);
        }
        v.put("players", ps);
        if (lobby || over) {
            String m = missing();
            JSONArray w = new JSONArray();
            for (Map.Entry<String, String> e : own.entrySet()) w.put(new JSONObject().put("w", e.getKey()).put("by", e.getValue()));
            v.put("own", w).put("missing", m == null ? "" : m);
        }
        if (!lobby) {
            JSONArray l = new JSONArray();
            for (Place p : list) l.put(p.name);
            v.put("list", l).put("first", firstId).put("ms", remaining());
            v.put("accuser", accuser).put("suspect", suspect);
            if (phase.equals("deal")) v.put("deal", players.get(dealAt).id).put("dealN", dealAt + 1);
            if (phase.equals("final") && me != null && votes.containsKey(me.id)) v.put("mine", votes.get(me.id));
            P who = me != null ? me : local ? byId(peek) : null;
            if (who != null && phase.equals("deal") && who != players.get(dealAt)) who = null;
            if (who != null && who.in && !over) {
                boolean spy = who.id.equals(spyId);
                JSONObject t = new JSONObject().put("of", who.id).put("spy", spy).put("role", who.role);
                if (spy && clues) t.put("clue", clue);
                if (!spy) t.put("place", place.name).put("art", place.id);
                v.put("ticket", t);
            }
            if (over) v.put("place", place.name).put("art", place.id).put("spy", spyId).put("spyName", spyName).put("crew", crewWins).put("why", why)
                    .put("clue", clue).put("guess", guess == null ? "" : guess.name);
        }
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("host", true).put("in", true);
        else m.put("id", me.id).put("name", me.name).put("host", me.id.equals(hostId)).put("in", me.in).put("accused", me.accused);
        v.put("me", m);
        return v;
    }
}
