package app.fan.borron;

import java.io.Serializable;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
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

/** Reglas de Borrón. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 1L;
    public static final int MAX = 20, MAX_OWN = 200, OWN_PER_GAME = 8;
    static final int BLANK = 2, BLOT = 3, TABLE = -1, NOLIMIT = -1;
    static final String[] TEAM = { "Naranja", "Violeta" };

    /** Palabras de la aplicación; las carga el servidor al arrancar. */
    static List<String> BASE = new ArrayList<String>();

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 1L;
        String id, token, name;
        int team;                          // 0, 1 o TABLE (móvil en la mesa: no juega con ningún equipo)
        transient boolean online;
    }

    /** Una pista y lo que se destapó con ella. */
    public static class L implements Serializable {
        private static final long serialVersionUID = 1L;
        int team, num;
        String clue;
        final List<Integer> open = new ArrayList<Integer>();
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";                // lobby clue guess over
    int version = 1, nextId = 1, turn = 0, gameNo = 0;
    String hostId;
    boolean local;                         // un solo móvil en la mesa
    boolean builtIn = true;                // usar las palabras de la aplicación (además de las propias)
    int size = 25, limit = 0;              // palabras en el tablero; segundos por turno (0: sin reloj, solo avisa)
    final String[] giver = new String[2];  // quién da las pistas de cada equipo
    final int[] wins = new int[2];
    String[] words = new String[0];
    int[] key = new int[0];
    boolean[] open = new boolean[0];
    int team = 0, starter = -1, guesses = 0;
    final List<L> log = new ArrayList<L>();
    final LinkedHashMap<String, Integer> marks = new LinkedHashMap<String, Integer>();
    final LinkedHashMap<String, String> own = new LinkedHashMap<String, String>();   // palabra propia -> quién la puso
    final Set<String> used = new HashSet<String>();
    int winner = -1, last = -1;
    String why = "", notice = "";
    transient long since = System.currentTimeMillis();
    transient Random rnd = new SecureRandom();

    private void readObject(java.io.ObjectInputStream in) throws java.io.IOException, ClassNotFoundException {
        in.defaultReadObject();
        rnd = new SecureRandom();
        since = System.currentTimeMillis();
    }

    // ------------------------------------------------------------------ utilidades
    P byId(String id) { for (P p : players) if (p.id.equals(id)) return p; return null; }
    P byToken(String t) { if (t != null) for (P p : players) if (t.equals(p.token)) return p; return null; }
    void touch() { version++; }
    boolean playing() { return phase.equals("clue") || phase.equals("guess"); }
    static void need(boolean c, String m) throws Err { if (!c) throw new Err(m); }
    static String newToken() {
        byte[] b = new byte[18];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    int count(int t) { int n = 0; for (P p : players) if (p.team == t) n++; return n; }
    int left(int t) { int n = 0; for (int i = 0; i < key.length; i++) if (key[i] == t && !open[i]) n++; return n; }
    boolean isGiver(P p) { return p.team >= 0 && p.id.equals(giver[p.team]); }

    P join(String name) throws Err {
        name = name == null ? "" : name.trim().replaceAll("\\s+", " ");
        if (name.length() > 14) name = name.substring(0, 14);
        need(name.length() > 0, "Escribe un nombre.");
        need(players.size() < MAX, "La sala está llena (máximo " + MAX + ").");
        for (P p : players) need(!p.name.equalsIgnoreCase(name), "Ya hay alguien llamado " + p.name + ".");
        P p = new P();
        p.id = "p" + nextId++;
        p.token = newToken();
        p.name = name;
        p.team = count(1) < count(0) ? 1 : 0;
        players.add(p);
        fixGivers();
        touch();
        return p;
    }

    void remove(P p) {
        if (!players.remove(p)) return;
        marks.remove(p.id);
        fixGivers();
        if (p.id.equals(hostId) && !players.isEmpty()) hostId = players.get(0).id;
        if (playing() && missing() != null) { phase = "lobby"; notice = "Se ha ido " + p.name + " y falta gente para seguir. Rehagan los equipos."; }
        touch();
    }

    private void fixGivers() {
        for (int t = 0; t < 2; t++) {
            P g = giver[t] == null ? null : byId(giver[t]);
            if (g != null && g.team == t) continue;
            giver[t] = null;
            for (P p : players) if (p.team == t) { giver[t] = p.id; break; }
        }
    }

    void setTeam(P p, int t) throws Err {
        need(phase.equals("lobby") || phase.equals("over"), "Los equipos se cambian antes de empezar.");
        need(t >= TABLE && t <= 1, "Equipo desconocido.");
        p.team = t;
        fixGivers();
        touch();
    }

    void setGiver(P p) throws Err {
        need(phase.equals("lobby") || phase.equals("over"), "Eso se cambia antes de empezar.");
        need(p.team >= 0, "Primero tiene que estar en un equipo.");
        giver[p.team] = p.id;
        touch();
    }

    void shuffle() throws Err {
        need(phase.equals("lobby"), "Los equipos se cambian antes de empezar.");
        List<P> l = new ArrayList<P>();
        for (P p : players) if (p.team != TABLE) l.add(p);
        Collections.shuffle(l, rnd);
        for (int i = 0; i < l.size(); i++) l.get(i).team = i % 2;
        giver[0] = l.size() > 0 ? l.get(0).id : null;
        giver[1] = l.size() > 1 ? l.get(1).id : null;
        touch();
    }

    /** Qué falta para poder empezar, o null si está todo. */
    String missing() {
        if (local) return null;
        boolean table = count(TABLE) > 0;
        for (int t = 0; t < 2; t++) {
            int n = count(t);
            if (n == 0) return "El equipo " + TEAM[t] + " está vacío.";
            if (n == 1 && !table) return "Al equipo " + TEAM[t] + " le falta alguien que adivine. Que entre otra persona o dejen un móvil en la mesa.";
        }
        return null;
    }

    // ------------------------------------------------------------------ palabras
    static String clean(String s) { return s.trim().replaceAll("\\s+", " ").toUpperCase(new Locale("es")); }

    /** Para comparar: sin mayúsculas ni tildes. */
    static String plain(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT).replace('ñ', '\u0001'), Normalizer.Form.NFD).replaceAll("[^a-z0-9\u0001]", "");
    }

    /** La misma palabra, en singular o en plural. */
    static boolean same(String a, String b) {
        a = plain(a);
        b = plain(b);
        return a.equals(b) || a.equals(b + "s") || a.equals(b + "es") || b.equals(a + "s") || b.equals(a + "es");
    }

    int addWords(String by, String text) throws Err {
        need(phase.equals("lobby"), "Las palabras se añaden antes de empezar.");
        int n = 0;
        String bad = null;
        for (String raw : text.split("[,;\\n]")) {
            String w = clean(raw);
            if (w.length() == 0) continue;
            if (w.length() < 2 || w.length() > 14 || !w.matches("[\\p{L}0-9 .'-]+")) { bad = w; continue; }
            if (own.containsKey(w)) continue;
            need(own.size() < MAX_OWN, "Ya hay " + MAX_OWN + " palabras propias, que es el máximo.");
            own.put(w, by);
            n++;
        }
        if (n > 0) touch();
        else need(false, bad != null ? "Cada palabra puede tener de 2 a 14 letras." : "Esa palabra ya está.");
        return n;
    }

    void delWord(String w) throws Err {
        need(phase.equals("lobby"), "Las palabras se quitan antes de empezar.");
        need(own.remove(w) != null, "Esa palabra ya no está.");
        touch();
    }

    private List<String> fresh(List<String> from, Set<String> not) {
        List<String> l = new ArrayList<String>();
        for (String w : from) if (!used.contains(w) && !not.contains(w)) l.add(w);
        Collections.shuffle(l, rnd);
        return l;
    }

    private void take(List<String> from, int n, Set<String> to) {
        List<String> l = fresh(from, to);
        if (l.size() < n) { used.removeAll(from); used.addAll(to); l = fresh(from, to); }   // ya han salido todas: se vuelve a empezar
        for (int i = 0; i < n && i < l.size(); i++) { to.add(l.get(i)); used.add(l.get(i)); }
    }

    // ------------------------------------------------------------------ partida
    void start() throws Err {
        need(!playing(), "La partida ya ha empezado.");
        String m = missing();
        need(m == null, m);
        List<String> mine = new ArrayList<String>(own.keySet());
        need(builtIn || mine.size() >= size, "Hacen falta al menos " + size + " palabras propias. Añadan más o usen también las de Borrón.");
        Set<String> pick = new java.util.LinkedHashSet<String>();
        if (!mine.isEmpty()) take(mine, builtIn ? Math.min(OWN_PER_GAME, mine.size()) : size, pick);
        if (builtIn) take(BASE, size - pick.size(), pick);
        need(pick.size() == size, "No hay palabras suficientes.");
        List<String> l = new ArrayList<String>(pick);
        Collections.shuffle(l, rnd);
        words = l.toArray(new String[0]);
        starter = starter < 0 ? rnd.nextInt(2) : 1 - starter;
        team = starter;
        List<Integer> k = new ArrayList<Integer>();
        int a = size == 25 ? 9 : 7;
        for (int i = 0; i < a; i++) k.add(starter);
        for (int i = 0; i < a - 1; i++) k.add(1 - starter);
        k.add(BLOT);
        while (k.size() < size) k.add(BLANK);
        Collections.shuffle(k, rnd);
        key = new int[size];
        for (int i = 0; i < size; i++) key[i] = k.get(i);
        open = new boolean[size];
        log.clear();
        winner = -1;
        last = -1;
        why = "";
        notice = "";
        gameNo++;
        newTurn(team);
    }

    /** Otra partida con los mismos equipos; las pistas las da la siguiente persona de cada uno. */
    void again() throws Err {
        need(phase.equals("over"), "La partida no ha terminado.");
        for (int t = 0; t < 2; t++) {
            List<P> l = new ArrayList<P>();
            for (P p : players) if (p.team == t) l.add(p);
            for (int i = 0; i < l.size(); i++) if (l.get(i).id.equals(giver[t])) { giver[t] = l.get((i + 1) % l.size()).id; break; }
        }
        start();
    }

    void toLobby() throws Err {
        need(!phase.equals("lobby"), "Ya están en la sala.");
        phase = "lobby";
        notice = "";
        turn++;
        marks.clear();
        touch();
    }

    private void newTurn(int t) {
        team = t;
        turn++;
        guesses = 0;
        marks.clear();
        phase = "clue";
        since = System.currentTimeMillis();
        touch();
    }

    private void finish(int w, String reason) {
        phase = "over";
        winner = w;
        why = reason;
        wins[w]++;
        marks.clear();
        turn++;
        touch();
    }

    L clue() { return log.isEmpty() ? null : log.get(log.size() - 1); }

    /** me es null cuando se juega con un solo móvil. */
    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        if (a.has("turn")) need(a.optInt("turn") == turn, "Ese turno ya ha pasado.");
        if (k.equals("clue")) {
            need(phase.equals("clue"), "Ahora no toca dar una pista.");
            need(me == null || (me.team == team && isGiver(me)), "La pista la da otra persona.");
            String w = a.optString("word").trim();
            int n = a.optInt("num", -9);
            need(n >= NOLIMIT && n <= 9, "Elige un número.");
            need(w.length() <= 24, "Esa pista es demasiado larga.");
            need(!w.matches(".*\\s.*"), "La pista tiene que ser una sola palabra.");
            if (w.length() > 0) {
                need(plain(w).length() > 0, "Escribe una palabra.");
                for (int i = 0; i < words.length; i++) if (!open[i]) for (String part : words[i].split(" "))
                    need(!same(w, part), "«" + words[i] + "» está en el tablero, no vale como pista.");
            }
            L l = new L();
            l.team = team;
            l.num = n;
            l.clue = w;
            log.add(l);
            phase = "guess";
            guesses = 0;
            marks.clear();
            since = System.currentTimeMillis();
            touch();
            return;
        }
        if (k.equals("mark") || k.equals("open") || k.equals("pass")) {
            need(phase.equals("guess"), "Esperen a la pista.");
            need(me == null || me.team == TABLE || (me.team == team && !isGiver(me)), me != null && me.team == team ? "Quien da las pistas no puede tocar el tablero." : "Le toca al otro equipo.");
            if (k.equals("pass")) {
                need(guesses > 0, "Hay que destapar al menos una palabra.");
                newTurn(1 - team);
                return;
            }
            int i = a.optInt("i", -1);
            need(i >= 0 && i < words.length && !open[i], "Esa palabra ya está destapada.");
            if (k.equals("mark")) {
                if (me == null) return;
                Integer old = marks.get(me.id);
                if (old != null && old == i) marks.remove(me.id); else marks.put(me.id, i);
                touch();
            } else reveal(i);
            return;
        }
        throw new Err("Orden desconocida.");
    }

    private void reveal(int i) {
        open[i] = true;
        last = i;
        guesses++;
        marks.clear();
        L l = clue();
        l.open.add(i);
        int k = key[i];
        if (k == BLOT) { finish(1 - team, "blot"); return; }
        if (k < 2 && left(k) == 0) { finish(k, "all"); return; }
        if (k != team) { newTurn(1 - team); return; }
        if (l.num > 0 && guesses > l.num) { newTurn(1 - team); return; }
        touch();
    }

    // ------------------------------------------------------------------ lo que ve cada uno
    /** peek: con un solo móvil, la pantalla la está mirando quien da las pistas. */
    JSONObject view(P me, boolean peek) throws JSONException {
        JSONObject v = new JSONObject();
        v.put("v", version).put("phase", phase).put("turn", turn).put("local", local).put("game", gameNo).put("team", team).put("starter", starter);
        v.put("cfg", new JSONObject().put("size", size).put("limit", limit).put("builtIn", builtIn));
        v.put("wins", new JSONArray().put(wins[0]).put(wins[1])).put("notice", notice);
        JSONArray ps = new JSONArray();
        for (P p : players) ps.put(new JSONObject().put("id", p.id).put("name", p.name).put("team", p.team).put("giver", isGiver(p))
                .put("online", p.online).put("host", p.id.equals(hostId)));
        v.put("players", ps);
        boolean lobby = phase.equals("lobby"), over = phase.equals("over");
        if (lobby) {
            String m = missing();
            JSONArray w = new JSONArray();
            for (Map.Entry<String, String> e : own.entrySet()) w.put(new JSONObject().put("w", e.getKey()).put("by", e.getValue()));
            v.put("own", w).put("missing", m == null ? "" : m);
        } else {
            boolean secret = over || (local ? peek && phase.equals("clue") : me != null && isGiver(me));
            JSONArray b = new JSONArray();
            for (int i = 0; i < words.length; i++) {
                JSONObject o = new JSONObject().put("w", words[i]).put("open", open[i]);
                if (open[i] || secret) o.put("k", key[i]);
                b.put(o);
            }
            v.put("board", b).put("secret", secret).put("left", new JSONArray().put(left(0)).put(left(1))).put("last", last).put("guesses", guesses);
            JSONArray lg = new JSONArray();
            for (L l : log) {
                JSONArray w = new JSONArray();
                for (int i : l.open) w.put(new JSONObject().put("w", words[i]).put("k", key[i]));
                lg.put(new JSONObject().put("team", l.team).put("clue", l.clue).put("num", l.num).put("open", w));
            }
            v.put("log", lg);
            JSONObject mk = new JSONObject();
            for (Map.Entry<String, Integer> e : marks.entrySet()) mk.put(e.getKey(), e.getValue());
            v.put("marks", mk);
            if (limit > 0 && !over) v.put("secs", limit - (System.currentTimeMillis() - since) / 1000);
            if (over) v.put("winner", winner).put("why", why);
        }
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("host", true).put("team", TABLE).put("giver", peek);
        else m.put("id", me.id).put("name", me.name).put("host", me.id.equals(hostId)).put("team", me.team).put("giver", isGiver(me));
        v.put("me", m).put("peek", peek);
        return v;
    }
}
