package app.fan.topera;

import java.io.Serializable;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reglas de Topera. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 2L;
    public static final int MIN = 3, MAX = 8, LOG = 40, GOAL = 2;
    static final int N = 1, E = 2, S = 4, W = 8;
    static final int[] DR = {-1, 0, 1, 0}, DC = {0, 1, 0, -1};
    static final String[] SIDE = {"izquierda", "centro", "derecha"};

    /** Túneles (con «!» si llevan pedrusco) y trucos, con cuántas hay de cada una en el mazo completo. */
    static final Object[][] CARDS = {{"I", 10}, {"L", 13}, {"T", 9}, {"X", 5}, {"I!", 2}, {"L!", 3}, {"T!", 3}, {"X!", 2},
            {"nana", 6}, {"cafe", 5}, {"derrumbe", 4}, {"olfato", 4}};
    /** Tamaños de tablero: filas y columnas. */
    static final int[][] SIZES = {{7, 5}, {9, 7}, {11, 9}};
    /** Cartas que se juegan (por tamaño y personas) y topillos que hay. */
    static final int[][] DECK = {{42, 38, 52, 52, 60, 56}, {52, 48, 66, 62, 76, 70}, {64, 58, 80, 74, 92, 86}};
    static final int[] BAD = {0, 0, 0, 1, 1, 2, 2, 3, 3};

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 2L;
        String id, token, name;
        int color, pts, gain;              // puntos en total y los de la última partida
        boolean in, bad, busy;             // juega esta partida; es topillo; está de siesta
        String vote = "", ballot = "";     // votación final; asamblea («-» es abstenerse)
        boolean called, skip;              // ya ha convocado su asamblea; pierde su próximo turno
        final List<String> hand = new ArrayList<String>();
        final Set<Integer> known = new TreeSet<Integer>();         // escondites que ha olisqueado
        String pin;                        // un solo móvil: protege la mano y el papel
        boolean noPin;
        int views, fails;
        long lockedUntil;
        transient boolean online;
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";                // lobby deal turn look meet vote over
    int version = 1, nextId = 1, turn = 0, round = 0;
    String hostId;
    boolean local, usePin = true;
    final List<String> deck = new ArrayList<String>(), order = new ArrayList<String>(), log = new ArrayList<String>();
    int dealAt = 0, lookAt = -1;
    String cur = "", notice = "", lastFirst = "";
    int size = 0, ROWS = 7, COLS = 5, TANK = 2;
    String[][] cell = new String[ROWS][COLS];
    int[][] rot = new int[ROWS][COLS];
    final boolean[] good = new boolean[3], found = new boolean[3];
    boolean won;                           // han ganado los topos
    boolean met;                           // ya ha habido asamblea en este turno
    int meetN = 0;                         // última asamblea: quién la convocó, a quién señaló y con cuántos votos
    String meetBy = "", meetWho = "";
    int meetVotes = 0;
    int lastR = -1, lastC = -1;            // último túnel cavado
    transient Random rnd = new SecureRandom();

    private void readObject(java.io.ObjectInputStream in) throws java.io.IOException, ClassNotFoundException {
        in.defaultReadObject();
        rnd = new SecureRandom();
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

    private void go(String ph) { phase = ph; turn++; touch(); }
    private void say(String s) { log.add(s); if (log.size() > LOG) log.remove(0); }
    List<P> crew() { List<P> l = new ArrayList<P>(); for (P p : players) if (p.in) l.add(p); return l; }
    static int handSize(int n) { return n < 6 ? 5 : 4; }

    P join(String name) throws Err {
        name = name == null ? "" : name.trim().replaceAll("\\s+", " ");
        if (name.length() > 14) name = name.substring(0, 14).trim();
        need(name.length() > 0, "Escribe un nombre.");
        need(players.size() < MAX, "La madriguera está llena (máximo " + MAX + ").");
        for (P p : players) need(!p.name.equalsIgnoreCase(name), "Ya hay alguien que se llama " + p.name + ".");
        P p = new P();
        p.id = "p" + nextId++;
        p.token = newToken();
        p.name = name;
        Set<Integer> f = new HashSet<Integer>();
        for (P q : players) f.add(q.color);
        while (f.contains(p.color)) p.color++;
        players.add(p);
        touch();
        return p;
    }

    void remove(P p) {
        boolean was = playing() && p.in;
        int at = order.indexOf(p.id);
        if (!players.remove(p)) return;
        if (p.id.equals(hostId) && !players.isEmpty()) hostId = players.get(0).id;
        touch();
        if (!was) return;
        order.remove(p.id);
        for (P q : players) if (q.vote.equals(p.id)) q.vote = "";
        say(p.name + " deja la partida.");
        int b = 0, g = 0;
        for (P q : crew()) if (q.bad) b++; else g++;
        if (phase.equals("vote")) { if (crew().size() < 2) stop("Ya no queda gente para votar."); else votes(); return; }
        if (b == 0 || g == 0 || b + g < MIN) { stop("Con " + p.name + " fuera no se puede seguir. Esta partida no cuenta."); return; }
        if (phase.equals("deal")) { if (p.id.equals(cur)) cur = order.get(0); if (at < dealAt) dealAt--; if (dealAt >= order.size()) begin(); else turn++; return; }
        if (phase.equals("meet")) { for (P q : players) q.ballot = ""; say("La asamblea se suspende."); if (!p.id.equals(cur)) { go("turn"); return; } }
        if (p.id.equals(cur)) { cur = order.get((at + order.size() - 1) % order.size()); next(); }
    }

    private void stop(String why) {
        phase = "lobby";
        notice = why;
        for (P p : players) p.in = false;
        turn++;
        touch();
    }

    String missing() { return players.size() < MIN ? "Hacen falta al menos " + MIN + " personas." : null; }

    // ------------------------------------------------------------------ tablero
    static boolean piece(String c) { return "ILTX".indexOf(c.charAt(0)) >= 0; }
    static boolean stuck(String c) { return c.endsWith("!"); }
    static int open(String c, int r) {
        int m = c.charAt(0) == 'I' ? N | S : c.charAt(0) == 'L' ? N | E : c.charAt(0) == 'T' ? N | E | W : 15;
        return ((m << r) | (m >> (4 - r))) & 15;
    }
    /** Número de escondite en esa casilla, o -1. */
    int fountain(int r, int c) { return r == ROWS - 1 && c % TANK == 0 ? c / TANK : -1; }
    boolean tank(int r, int c) { return r == 0 && c == TANK; }
    boolean inside(int r, int c) { return r >= 0 && c >= 0 && r < ROWS && c < COLS; }

    /** Por dónde sigue el camino desde una casilla con luz. */
    private int out(int r, int c) {
        if (tank(r, c)) return E | S | W;
        int f = fountain(r, c);
        if (f >= 0) return good[f] ? 15 : 0;
        return cell[r][c] == null || stuck(cell[r][c]) ? 0 : open(cell[r][c], rot[r][c]);
    }

    /** Hasta dónde se puede llegar ahora mismo desde la madriguera. */
    boolean[][] wet() {
        boolean[][] w = new boolean[ROWS][COLS];
        ArrayDeque<int[]> q = new ArrayDeque<int[]>();
        w[0][TANK] = true;
        q.add(new int[]{0, TANK});
        while (!q.isEmpty()) {
            int[] a = q.poll();
            for (int d = 0; d < 4; d++) {
                int r = a[0] + DR[d], c = a[1] + DC[d];
                if ((out(a[0], a[1]) >> d & 1) == 0 || !inside(r, c) || w[r][c]) continue;
                boolean in = fountain(r, c) >= 0 || cell[r][c] != null && !stuck(cell[r][c]) && (open(cell[r][c], rot[r][c]) >> (d ^ 2) & 1) == 1;
                if (in) { w[r][c] = true; q.add(new int[]{r, c}); }
            }
        }
        return w;
    }

    /** Un túnel cabe si casa con todo lo que toca y al menos una boca comunica con la madriguera. */
    boolean fits(boolean[][] w, String card, int r, int c, int ro) {
        if (!inside(r, c) || cell[r][c] != null || tank(r, c) || fountain(r, c) >= 0) return false;
        int m = open(card, ro);
        boolean joined = false;
        for (int d = 0; d < 4; d++) {
            int a = r + DR[d], b = c + DC[d];
            if (!inside(a, b)) continue;
            boolean mine = (m >> d & 1) == 1, solid = tank(a, b) || cell[a][b] != null;
            boolean its = tank(a, b) || cell[a][b] != null && (open(cell[a][b], rot[a][b]) >> (d ^ 2) & 1) == 1;
            if (solid && mine != its) return false;
            if (mine && w[a][b] && (out(a, b) >> (d ^ 2) & 1) == 1) joined = true;
        }
        return joined;
    }

    static int turns(String card) { return card.charAt(0) == 'X' ? 1 : card.charAt(0) == 'I' ? 2 : 4; }

    // ------------------------------------------------------------------ partida
    void start() throws Err {
        need(!playing(), "La partida ya ha empezado.");
        String m = missing();
        need(m == null, m);
        int n = players.size();
        deck.clear();
        log.clear();
        order.clear();
        ROWS = SIZES[size][0];
        COLS = SIZES[size][1];
        TANK = COLS / 2;
        cell = new String[ROWS][COLS];
        rot = new int[ROWS][COLS];
        int want = DECK[size][n - MIN];
        List<String> extra = new ArrayList<String>();                 // los tableros mayores añaden túneles limpios
        for (Object[] c : CARDS) for (int i = 0; i < (Integer) c[1]; i++) deck.add((String) c[0]);
        for (int i = 0; i < size * 5; i++) extra.addAll(java.util.Arrays.asList("I", "L", "T"));
        deck.addAll(extra);
        Collections.shuffle(deck, rnd);
        while (deck.size() > want) deck.remove(deck.size() - 1);
        int dry = rnd.nextInt(3);
        for (int i = 0; i < 3; i++) { good[i] = i != dry; found[i] = false; }
        List<Boolean> roles = new ArrayList<Boolean>();
        for (int i = 0; i < n; i++) roles.add(i < BAD[n]);
        Collections.shuffle(roles, rnd);
        for (int i = 0; i < n; i++) {
            P p = players.get(i);
            p.in = true;
            p.bad = roles.get(i);
            p.busy = p.noPin = false;
            p.vote = p.ballot = "";
            p.called = p.skip = false;
            p.views = p.fails = p.gain = 0;
            p.known.clear();
            p.hand.clear();
            while (p.hand.size() < handSize(n)) p.hand.add(deck.remove(deck.size() - 1));
            order.add(p.id);
        }
        int f = order.indexOf(lastFirst);
        cur = lastFirst = order.get(f < 0 ? rnd.nextInt(n) : (f + 1) % n);
        notice = "";
        won = met = false;
        meetN = 0;
        meetWho = meetBy = "";
        lookAt = lastR = lastC = -1;
        dealAt = 0;
        round++;
        say("Empieza " + byId(cur).name + ".");
        go(local ? "deal" : "turn");
    }

    private void begin() { go("turn"); }

    void toLobby() throws Err {
        need(!phase.equals("lobby"), "Ya están en la sala.");
        stop("");
    }

    void resetPoints() throws Err {
        need(!playing(), "Ahora no se puede.");
        for (P p : players) p.pts = p.gain = 0;
        round = 0;
        touch();
    }

    /** Repone la mano de quien ha jugado y pasa el turno. */
    private void next() {
        P me = byId(cur);
        int full = handSize(order.size());
        if (me != null) while (me.hand.size() < full && !deck.isEmpty()) me.hand.add(deck.remove(deck.size() - 1));
        lookAt = -1;
        met = false;
        int i = order.indexOf(cur);
        for (int k = 1; k <= 2 * order.size(); k++) {
            P p = byId(order.get((i + k) % order.size()));
            if (p.skip && !p.hand.isEmpty()) { p.skip = false; say(p.name + " pierde el turno por la asamblea."); continue; }
            if (!p.hand.isEmpty()) { cur = p.id; go("turn"); return; }
        }
        say("Se han acabado las cartas.");
        go("vote");
    }

    private void flow() {
        boolean[][] w = wet();
        int n = 0;
        for (int i = 0; i < 3; i++) {
            if (w[ROWS - 1][i * TANK] && !found[i]) {
                found[i] = true;
                say("El túnel llega al escondite de " + at(i) + (good[i] ? ". ¡Trufas!" : ": era la bota vieja."));
            }
            if (found[i] && good[i]) n++;
        }
        won = n >= GOAL;
    }
    static String at(int i) { return i == 1 ? "el centro" : "la " + SIDE[i]; }

    // ------------------------------------------------------------------ PIN (un solo móvil)
    /** Elegir PIN (vacío = sin PIN) la primera vez que alguien ve sus cartas en la partida. */
    void setPin(P t, String pin) throws Err {
        need(t != null && phase.equals("deal") && order.get(dealAt).equals(t.id), "El PIN solo se puede poner al repartir.");
        need(pin.length() == 0 || pin.matches("[0-9]{4}"), "El PIN son 4 números.");
        t.pin = pin.length() == 0 ? null : pin;
        t.noPin = pin.length() == 0;
        t.fails = 0;
        t.lockedUntil = 0;
        touch();
    }

    boolean mayOpen(P t, String pin) { return !usePin || (t.pin != null ? t.pin.equals(pin) : t.noPin); }

    /** Comprueba el PIN antes de destapar unas cartas. Tres fallos seguidos bloquean un minuto. */
    void open(P t, String pin) throws Err {
        need(t != null && playing() && t.in, "Ahora no.");
        long now = System.currentTimeMillis();
        need(!usePin || now >= t.lockedUntil, "Demasiados intentos. Espera un minuto.");
        if (!mayOpen(t, pin)) {
            need(t.pin != null, "Primero elige un PIN.");
            if (++t.fails >= 3) {
                t.fails = 0;
                t.lockedUntil = now + 60000;
                say("Han fallado tres veces el PIN de " + t.name + ".");
            }
            touch();
            throw new Err("Ese no es el PIN de " + t.name + ".");
        }
        t.fails = 0;
        t.views++;
        touch();
    }

    // ------------------------------------------------------------------ jugadas
    private String take(P me, JSONObject a) throws Err {
        int i = a.optInt("i", -1);
        need(i >= 0 && i < me.hand.size(), "Elige una de tus cartas.");
        return me.hand.get(i);
    }

    private void place(P me, JSONObject a) throws Err {
        String c = take(me, a);
        int r = a.optInt("r", -1), k = a.optInt("c", -1), ro = a.optInt("rot", -1);
        need(piece(c), "Eso no es un túnel.");
        need(!me.busy, "Estás de siesta: no puedes cavar.");
        need(ro >= 0 && ro < 4 && fits(wet(), c, r, k, ro), "Ahí no encaja.");
        me.hand.remove(a.optInt("i"));
        cell[r][k] = c;
        rot[r][k] = ro;
        lastR = r;
        lastC = k;
        say(me.name + (stuck(c) ? " cava un túnel con un pedrusco." : " cava un túnel."));
        flow();
        if (won) { say("Ya tienen todas las trufas: ganan los topos honrados."); go("vote"); }
        else next();
    }

    private void trick(P me, JSONObject a) throws Err {
        String c = take(me, a);
        need(!piece(c), "Eso es un túnel: elige dónde va.");
        if (c.equals("nana") || c.equals("cafe")) {
            P t = byId(a.optString("id"));
            boolean call = c.equals("nana");
            need(t != null && t.in, "Elige a alguien de la madriguera.");
            need(!call || t != me, "A ti no.");
            need(t.busy != call, call ? t.name + " ya duerme." : t.name + " no está de siesta.");
            t.busy = call;
            say(call ? me.name + " le canta una nana a " + t.name + ", que no puede cavar." : t == me ? me.name + " se despierta." : me.name + " despierta a " + t.name + ".");
        } else if (c.equals("derrumbe")) {
            int r = a.optInt("r", -1), k = a.optInt("c", -1);
            need(inside(r, k) && cell[r][k] != null, "Elige un túnel ya cavado.");
            say(me.name + " derrumba un túnel" + (stuck(cell[r][k]) ? " con pedrusco." : "."));
            cell[r][k] = null;
            lastR = lastC = -1;
        } else {
            int f = a.optInt("f", -1);
            need(f >= 0 && f < 3 && !found[f], "Elige un escondite tapado.");
            me.known.add(f);
            say(me.name + " olisquea el escondite de " + at(f) + ".");
            me.hand.remove(a.optInt("i"));
            lookAt = f;
            go("look");
            return;
        }
        me.hand.remove(a.optInt("i"));
        next();
    }

    private void discard(P me, JSONObject a) throws Err {
        JSONArray l = a.optJSONArray("cards");
        TreeSet<Integer> ix = new TreeSet<Integer>(Collections.reverseOrder());
        for (int i = 0; l != null && i < l.length(); i++) ix.add(l.optInt(i, -1));
        need(ix.size() == 1 || ix.size() == 2 && me.busy, me.busy ? "Descarta una carta, o dos para despertarte." : "Descarta una sola carta.");
        for (int i : ix) need(i >= 0 && i < me.hand.size(), "Esa carta no está.");
        for (int i : ix) me.hand.remove(i);
        if (ix.size() == 2) { me.busy = false; say(me.name + " tira dos cartas y se despierta."); }
        else say(me.name + " tira una carta.");
        next();
    }

    /** Cualquiera puede convocar una asamblea por partida: quien más votos se lleve pierde su próximo turno. */
    private void call(P by) throws Err {
        need(phase.equals("turn"), "Ahora no se puede convocar una asamblea.");
        need(!by.called, "Ya has convocado tu asamblea en esta partida.");
        need(!met, "Ya ha habido una asamblea en este turno.");
        by.called = met = true;
        meetBy = by.id;
        for (P p : players) p.ballot = "";
        say(by.name + " convoca una asamblea.");
        go("meet");
    }

    private void ballots(boolean force) {
        if (!force) for (P p : crew()) if (p.ballot.isEmpty()) return;
        P top = null;
        int best = 0;
        for (P p : crew()) {
            int n = 0;
            for (P q : crew()) if (q.ballot.equals(p.id)) n++;
            if (n > best) { best = n; top = p; } else if (n == best) top = null;
        }
        if (best < 2) top = null;                                    // un solo voto no basta
        for (P p : players) p.ballot = "";
        meetN++;
        meetWho = top == null ? "" : top.id;
        meetVotes = best;
        say(top == null ? "La asamblea no se pone de acuerdo." : "La asamblea señala a " + top.name + ", con " + best + " votos.");
        if (top != null && top.id.equals(cur)) { say(top.name + " pierde este turno."); next(); }
        else { if (top != null) top.skip = true; go("turn"); }
    }

    private void votes() {
        for (P p : crew()) if (p.vote.isEmpty()) return;
        finish();
    }

    private void finish() {
        for (P p : crew()) {
            int seen = 0;
            for (P q : crew()) if (q.vote.equals(p.id)) seen++;
            P v = byId(p.vote);
            p.gain = p.bad ? (won ? 0 : 3) + (seen == 0 ? 1 : 0) : (won ? 2 : 0) + (v != null && v.bad ? 1 : 0);
            p.pts += p.gain;
        }
        go("over");
    }

    /** El anfitrión desatasca la partida si alguien no contesta: tira una carta al azar o cierra la votación. */
    void unlock() throws Err {
        need(phase.equals("turn") || phase.equals("look") || phase.equals("meet") || phase.equals("vote"), "Ahora no se espera a nadie.");
        if (phase.equals("vote")) { finish(); return; }
        if (phase.equals("meet")) { ballots(true); return; }
        P me = byId(cur);
        if (phase.equals("turn")) { me.hand.remove(rnd.nextInt(me.hand.size())); say("Se salta el turno de " + me.name + "."); }
        next();
    }

    /** me es null cuando se juega con un solo móvil: entonces `by` dice quién actúa. */
    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        need(playing(), "La partida no está en marcha.");
        need(!a.has("turn") || a.optInt("turn") == turn, "Ya ha pasado ese momento.");
        boolean one = me == null;
        if (k.equals("seen")) {
            need(one && phase.equals("deal"), "Ahora no se reparte.");
            if (++dealAt >= order.size()) begin(); else { turn++; touch(); }
            return;
        }
        P by = one ? byId(a.optString("by")) : me;
        need(by != null && by.in, "Esta partida la ves desde fuera.");
        if (k.equals("vote")) {
            need(phase.equals("vote") && by.vote.isEmpty(), "Ahora no toca votar.");
            P t = byId(a.optString("id"));
            need(t != null && t.in && t != by, "Elige a otra persona.");
            by.vote = t.id;
            touch();
            votes();
            return;
        }
        if (k.equals("meet")) { call(by); return; }
        if (k.equals("ballot")) {
            need(phase.equals("meet") && by.ballot.isEmpty(), "Ahora no toca votar.");
            String id = a.optString("id");
            P t = byId(id);
            need(id.equals("-") || t != null && t.in && t != by, "Elige a otra persona.");
            by.ballot = id;
            touch();
            ballots(false);
            return;
        }
        need(by.id.equals(cur), "No es tu turno.");
        if (k.equals("done")) { need(phase.equals("look"), "Ahora no olisqueas nada."); next(); return; }
        need(phase.equals("turn"), "Ahora no.");
        if (k.equals("place")) place(by, a);
        else if (k.equals("trick")) trick(by, a);
        else if (k.equals("discard")) discard(by, a);
        else throw new Err("Orden desconocida.");
    }

    // ------------------------------------------------------------------ lo que ve cada uno
    /** peek: con un solo móvil, de quién son las cartas que están destapadas (vacío si de nadie). */
    JSONObject view(P me, String peek) throws JSONException {
        JSONObject v = new JSONObject();
        boolean over = phase.equals("over");
        v.put("v", version).put("phase", phase).put("turn", turn).put("local", local).put("round", round).put("notice", notice);
        v.put("cfg", new JSONObject().put("pin", usePin).put("size", size));
        JSONArray ps = new JSONArray();
        for (P p : players) {
            JSONObject o = new JSONObject().put("id", p.id).put("name", p.name).put("color", p.color).put("pts", p.pts)
                    .put("online", p.online).put("host", p.id.equals(hostId)).put("in", p.in).put("busy", p.busy).put("n", p.hand.size()).put("called", p.called).put("skip", p.skip);
            if (local) o.put("pin", p.pin != null ? "set" : p.noPin ? "none" : "");
            if (phase.equals("vote")) o.put("voted", !p.vote.isEmpty());
            if (phase.equals("meet")) o.put("voted", !p.ballot.isEmpty());
            if (over && p.in) o.put("bad", p.bad).put("vote", p.vote).put("gain", p.gain);
            ps.put(o);
        }
        v.put("players", ps);
        if (!playing()) { String m = missing(); v.put("missing", m == null ? "" : m); }
        if (!phase.equals("lobby")) {
            P who = me != null ? me : local ? byId(peek) : null;
            if (who != null && (!who.in || phase.equals("deal") && !order.get(dealAt).equals(who.id))) who = null;
            boolean[][] w = wet();
            JSONArray b = new JSONArray(), f = new JSONArray();
            for (int r = 0; r < ROWS; r++) for (int c = 0; c < COLS; c++)
                if (cell[r][c] != null) b.put(new JSONArray().put(r).put(c).put(cell[r][c]).put(rot[r][c]).put(w[r][c]));
            for (int i = 0; i < 3; i++) {
                boolean kn = found[i] || phase.equals("vote") || over || who != null && who.known.contains(i);
                f.put(new JSONObject().put("found", found[i]).put("kind", kn ? good[i] ? "trufas" : "bota" : ""));
            }
            v.put("rows", ROWS).put("cols", COLS).put("board", b).put("fountains", f).put("deck", deck.size()).put("cur", cur).put("log", new JSONArray(log)).put("last", new JSONArray().put(lastR).put(lastC));
            v.put("bads", BAD[Math.max(MIN, order.size())]);
            if (phase.equals("vote") || over) v.put("won", won);
            if (phase.equals("deal")) v.put("deal", order.get(dealAt)).put("dealN", dealAt + 1).put("dealOf", order.size());
            v.put("met", met).put("meetBy", meetBy).put("meet", new JSONObject().put("n", meetN).put("who", meetWho).put("votes", meetVotes));
            if (phase.equals("look")) v.put("look", lookAt);
            if (who != null && !over) {
                v.put("hand", new JSONArray(who.hand)).put("of", who.id).put("views", who.views).put("bad", who.bad);
                if (phase.equals("vote") && !local) v.put("vote", who.vote);
                if (phase.equals("meet") && !local) v.put("vote", who.ballot);
                if (phase.equals("turn") && who.id.equals(cur)) {
                    JSONArray all = new JSONArray();                      // dónde cabe cada carta: [fila, columna, giros]
                    for (String c : who.hand) {
                        JSONArray l = new JSONArray();
                        if (piece(c) && !who.busy) for (int r = 0; r < ROWS; r++) for (int k = 0; k < COLS; k++) {
                            JSONArray t = new JSONArray();
                            for (int ro = 0; ro < turns(c); ro++) if (fits(w, c, r, k, ro)) t.put(ro);
                            if (t.length() > 0) l.put(new JSONArray().put(r).put(k).put(t));
                        }
                        all.put(l);
                    }
                    v.put("fits", all);
                }
            }
        }
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("host", true).put("in", true);
        else m.put("id", me.id).put("name", me.name).put("host", me.id.equals(hostId)).put("in", me.in);
        v.put("me", m);
        return v;
    }
}
