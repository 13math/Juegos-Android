package app.fan.secrethitler;

import java.io.Serializable;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reglas completas del juego. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 1L;
    public static final int MIN = 5, MAX = 10;

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 1L;
        String id, token, name;
        boolean bot, auto;                 // auto: un jugador desconectado que juega la máquina
        String role;                       // liberal | fascist | hitler
        boolean dead, investigated, cleared, ready;
        String pin;                        // un solo móvil: protege volver a ver el rol
        boolean noPin;
        int views, fails;
        transient long lockedUntil;
        Boolean vote;
        LinkedHashMap<String, String> known = new LinkedHashMap<String, String>(); // afiliaciones investigadas
        HashMap<String, Double> susp = new HashMap<String, Double>();              // solo para la máquina
        transient boolean online;
        boolean machine() { return bot || auto; }
        String party() { return "liberal".equals(role) ? "L" : "F"; }
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";
    // lobby roles nominate vote presDiscard chanEnact veto peek investigate investigated special kill over
    int version = 1, turn = 0, round = 0, nextId = 1;
    String hostId;
    int debate = 120;                      // segundos de debate tras cada ley; 0 = no hay, -1 = sin límite
    boolean ritual = true;                 // reconocerse con los ojos cerrados
    boolean hitlerKnows = false;           // regla oficial: con 5 o 6 jugadores Hitler conoce al fascista
    boolean usePin = true;
    boolean night;                         // en esta partida hay reconocimiento
    String next = "";                      // poder pendiente para después del debate
    transient long debateEnd;
    boolean local;                         // un solo móvil que se va pasando
    int pres = -1, chan = -1, seat = -1;   // seat: último puesto del turno normal
    int forced = -1;                       // presidente elegido por elección especial
    String lastPres, lastChan;
    int lib, fas, tracker, size;
    String deck = "", discard = "", hand = "";
    boolean vetoRefused;
    String target;                         // último investigado
    String winner, reason;
    final List<String> events = new ArrayList<String>();
    int eventN = 0;
    transient Random rnd = new SecureRandom();

    private void readObject(java.io.ObjectInputStream in) throws java.io.IOException, ClassNotFoundException {
        in.defaultReadObject();
        rnd = new SecureRandom();
    }

    // ------------------------------------------------------------------ utilidades
    P byId(String id) { for (P p : players) if (p.id.equals(id)) return p; return null; }
    P byToken(String t) { if (t != null) for (P p : players) if (t.equals(p.token)) return p; return null; }
    int idx(P p) { return players.indexOf(p); }
    int alive() { int n = 0; for (P p : players) if (!p.dead) n++; return n; }
    void touch() { version++; }
    static void need(boolean c, String m) throws Err { if (!c) throw new Err(m); }

    static String shuffle(String s, Random r) {
        List<Character> l = new ArrayList<Character>();
        for (char c : s.toCharArray()) l.add(c);
        Collections.shuffle(l, r);
        StringBuilder b = new StringBuilder();
        for (char c : l) b.append(c);
        return b.toString();
    }

    void event(Object... kv) {
        try {
            JSONObject o = new JSONObject();
            o.put("n", ++eventN);
            for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
            events.add(o.toString());
        } catch (JSONException e) { throw new RuntimeException(e); }
    }

    // ------------------------------------------------------------------ sala
    P join(String name, boolean bot) throws Err {
        need(phase.equals("lobby"), "La partida ya ha empezado.");
        need(players.size() < MAX, "La sala está llena (máximo 10).");
        name = clean(name);
        need(name.length() > 0, "Escribe tu nombre.");
        for (P p : players) need(!p.name.equalsIgnoreCase(name), "Ya hay alguien que se llama así.");
        P p = new P();
        p.id = "p" + (nextId++);
        p.name = name;
        p.bot = bot;
        p.token = newToken();
        players.add(p);
        if (hostId == null && !bot) hostId = p.id;
        touch();
        return p;
    }

    static String newToken() {
        byte[] b = new byte[18];
        new SecureRandom().nextBytes(b);
        StringBuilder t = new StringBuilder();
        for (byte x : b) t.append(String.format("%02x", x & 255));
        return t.toString();
    }

    static String clean(String s) {
        if (s == null) return "";
        s = s.replaceAll("[\\p{Cntrl}\\p{Cf}]", "").trim().replaceAll("\\s+", " ");
        int n = s.codePointCount(0, s.length());
        return n > 14 ? s.substring(0, s.offsetByCodePoints(0, 14)).trim() : s;
    }

    static final String[] BOTS = {"Greta", "Otto", "Klara", "Emil", "Lotte", "Bruno", "Frida", "Hugo", "Ilse", "Kurt"};

    void start() throws Err {
        need(phase.equals("lobby"), "La partida ya ha empezado.");
        size = players.size();
        need(size >= MIN, "Hacen falta al menos 5 jugadores.");
        int f = size <= 6 ? 1 : size <= 8 ? 2 : 3;
        List<String> roles = new ArrayList<String>();
        roles.add("hitler");
        for (int i = 0; i < f; i++) roles.add("fascist");
        while (roles.size() < size) roles.add("liberal");
        Collections.shuffle(roles, rnd);
        for (int i = 0; i < size; i++) {
            P p = players.get(i);
            p.role = roles.get(i);
            p.dead = p.investigated = p.cleared = p.ready = p.noPin = false;
            p.views = p.fails = 0;
            p.vote = null;
            p.known.clear();
            p.susp.clear();
        }
        deck = shuffle("LLLLLLFFFFFFFFFFF", rnd);
        discard = hand = "";
        lib = fas = tracker = round = 0;
        lastPres = lastChan = target = winner = reason = null;
        vetoRefused = false;
        forced = -1;
        chan = -1;
        pres = -1;
        seat = rnd.nextInt(size) - 1;      // el primer presidente sale al azar
        events.clear();
        event("t", "start");
        night = ritual;                    // la máquina no puede abrir los ojos: con ella, los nombres salen en la carta
        for (P p : players) if (p.machine()) night = false;
        next = "";
        phase("roles");
    }

    void phase(String p) { phase = p; turn++; touch(); }

    void nextPresident() {
        for (P p : players) p.vote = null;
        chan = -1;
        hand = "";
        vetoRefused = false;
        round++;
        if (forced >= 0) {
            pres = forced;                 // el turno normal sigue después desde quien convocó
            forced = -1;
        } else {
            do { seat = (seat + 1) % size; } while (players.get(seat).dead);
            pres = seat;
        }
        phase("nominate");
    }

    boolean eligible(P p) {
        if (p.dead || idx(p) == pres) return false;
        if (p.id.equals(lastChan)) return false;
        return !(p.id.equals(lastPres) && alive() > 5);
    }

    /** Poder presidencial que da la enésima ley fascista. */
    static String power(int size, int n) {
        String[] t = size <= 6 ? new String[]{"", "", "peek", "kill", "kill", ""}
                : size <= 8 ? new String[]{"", "investigate", "special", "kill", "kill", ""}
                : new String[]{"investigate", "investigate", "special", "kill", "kill", ""};
        return n >= 1 && n <= 6 ? t[n - 1] : "";
    }

    // ------------------------------------------------------------------ jugadas
    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        need(!me.dead || phase.equals("over"), "Has sido ejecutado: ya no puedes jugar.");
        // Evita que un toque repetido o tardío se aplique al turno siguiente
        need(!a.has("turn") || a.optInt("turn") == turn, "Esa jugada ya no vale: el turno ha cambiado.");
        boolean iPres = pres >= 0 && idx(me) == pres, iChan = chan >= 0 && idx(me) == chan;
        if (k.equals("ready")) {
            need(phase.equals("roles") || phase.equals("debate"), "Ahora no.");
            me.ready = true;
            touch();
            for (P p : players) if (!p.ready && !p.machine() && !p.dead) return;
            if (phase.equals("debate")) goOn(); else if (night) phase("night"); else nextPresident();
        } else if (k.equals("nominate")) {
            need(phase.equals("nominate") && iPres, "No te toca.");
            P c = byId(a.optString("id"));
            need(c != null && eligible(c), "Esa persona no puede ser canciller ahora.");
            chan = idx(c);
            for (P p : players) p.vote = null;
            phase("vote");
        } else if (k.equals("vote")) {
            need(phase.equals("vote"), "Ahora no se vota.");
            me.vote = a.optBoolean("ja");
            touch();
            for (P p : players) if (!p.dead && p.vote == null) return;
            tally();
        } else if (k.equals("discard")) {
            need(phase.equals("presDiscard") && iPres, "No te toca.");
            int i = a.optInt("i", -1);
            need(i >= 0 && i < 3, "Elige una ley.");
            discard += hand.charAt(i);
            hand = hand.substring(0, i) + hand.substring(i + 1);
            phase("chanEnact");
        } else if (k.equals("enact")) {
            need(phase.equals("chanEnact") && iChan, "No te toca.");
            int i = a.optInt("i", -1);
            need(i >= 0 && i < 2, "Elige una ley.");
            char c = hand.charAt(i);
            discard += hand.charAt(1 - i);
            hand = "";
            enact(c, false);
        } else if (k.equals("veto")) {
            need(phase.equals("chanEnact") && iChan && fas >= 5 && !vetoRefused, "Ahora no puedes pedir el veto.");
            phase("veto");
        } else if (k.equals("vetoReply")) {
            need(phase.equals("veto") && iPres, "No te toca.");
            boolean ok = a.optBoolean("ok");
            event("t", "veto", "ok", ok, "pres", me.id, "chan", players.get(chan).id);
            if (!ok) { vetoRefused = true; phase("chanEnact"); return; }
            discard += hand;
            hand = "";
            tracker++;
            reshuffle();                   // fin de la sesión legislativa, antes de un posible caos
            if (tracker >= 3) chaos(); else nextPresident();
        } else if (k.equals("done")) {
            need((phase.equals("peek") || phase.equals("investigated")) && iPres, "No te toca.");
            nextPresident();
        } else if (k.equals("target")) {
            need(iPres, "No te toca.");
            P t = byId(a.optString("id"));
            need(t != null && t != me && !t.dead, "Elige a otra persona.");
            if (phase.equals("investigate")) {
                need(!t.investigated, "Ya se investigó a esa persona.");
                t.investigated = true;
                target = t.id;
                me.known.put(t.id, t.party());
                event("t", "investigate", "by", me.id, "id", t.id);
                phase("investigated");
            } else if (phase.equals("special")) {
                forced = idx(t);
                event("t", "special", "by", me.id, "id", t.id);
                nextPresident();
            } else if (phase.equals("kill")) {
                t.dead = true;
                boolean h = t.role.equals("hitler");
                event("t", "kill", "by", me.id, "id", t.id, "hitler", h);
                if (h) over("L", "hitlerDead"); else nextPresident();
            } else throw new Err("Ahora no.");
        } else throw new Err("Jugada desconocida.");
    }

    void tally() {
        JSONArray ja = new JSONArray(), nein = new JSONArray();
        for (P p : players) if (!p.dead) (p.vote ? ja : nein).put(p.id);
        boolean ok = ja.length() > nein.length();
        P pr = players.get(pres), ch = players.get(chan);
        event("t", "vote", "pres", pr.id, "chan", ch.id, "ja", ja, "nein", nein, "ok", ok);
        if (!ok) {
            tracker++;
            if (tracker >= 3) chaos(); else nextPresident();
            return;
        }
        lastPres = pr.id;
        lastChan = ch.id;
        if (fas >= 3) {
            if (ch.role.equals("hitler")) { over("F", "hitlerChan"); return; }
            ch.cleared = true;
        }
        hand = deck.substring(0, 3);
        deck = deck.substring(3);
        phase("presDiscard");
    }

    void chaos() {
        char c = deck.charAt(0);
        deck = deck.substring(1);
        lastPres = lastChan = null;
        enact(c, true);
    }

    void reshuffle() {
        if (deck.length() >= 3) return;
        deck = shuffle(deck + discard, rnd);
        discard = "";
        event("t", "shuffle");
    }

    void enact(char c, boolean chaos) {
        tracker = 0;
        if (c == 'L') lib++; else fas++;
        if (chaos) event("t", "policy", "p", "" + c, "chaos", true);
        else {
            event("t", "policy", "p", "" + c, "chaos", false, "pres", players.get(pres).id, "chan", players.get(chan).id);
            learn(c);
        }
        if (lib >= 5) { over("L", "policies"); return; }
        if (fas >= 6) { over("F", "policies"); return; }
        reshuffle();
        String pw = c == 'F' && !chaos ? power(size, fas) : "";
        if (pw.equals("investigate")) {    // por si ya no queda nadie sin investigar
            boolean any = false;
            for (P p : players) if (!p.dead && !p.investigated && idx(p) != pres) any = true;
            if (!any) pw = "";
        }
        next = pw;
        if (debate == 0) { goOn(); return; }
        for (P p : players) p.ready = false;
        debateEnd = 0;                     // lo pone en marcha el servidor
        phase("debate");
    }

    /** Tras el debate: el poder del presidente, si lo hay, o la ronda siguiente. */
    void goOn() {
        String pw = next;
        next = "";
        if (pw.length() == 0) nextPresident(); else phase(pw);
    }

    void over(String w, String r) {
        winner = w;
        reason = r;
        event("t", "over", "winner", w, "reason", r);
        phase("over");
    }

    void again() throws Err {
        need(phase.equals("over"), "La partida no ha terminado.");
        for (P p : players) { p.role = null; p.dead = p.cleared = p.investigated = p.ready = false; p.vote = null; p.known.clear(); p.auto = false; }
        lib = fas = tracker = 0;
        pres = chan = -1;
        winner = reason = null;
        events.clear();
        phase("lobby");
    }

    // ------------------------------------------------------------------ lo que ve cada persona
    boolean knows(P me, P o) {
        if (phase.equals("over")) return true;
        if (me == null) return false;
        if (me == o) return true;
        if (me.role == null) return false;
        if (night && (phase.equals("roles") || phase.equals("night"))) return false;   // aún no se han reconocido
        if (me.role.equals("fascist")) return !o.role.equals("liberal");
        return me.role.equals("hitler") && hitlerKnows && size <= 6 && o.role.equals("fascist");
    }

    /** me == null: la mesa, en el modo de un solo móvil. Solo lleva lo que puede ver todo el mundo. */
    JSONObject view(P me) throws JSONException { return view(me, true); }

    JSONObject view(P me, boolean role) throws JSONException {
        JSONObject v = new JSONObject();
        v.put("local", local);
        v.put("cfg", new JSONObject().put("debate", debate).put("ritual", ritual).put("hitlerKnows", hitlerKnows).put("pin", usePin));
        if (!phase.equals("lobby")) v.put("night", night);
        if (phase.equals("debate")) v.put("next", next).put("left", debate < 0 ? -1 : debateEnd == 0 ? debate * 1000L : Math.max(0, debateEnd - System.currentTimeMillis()));
        v.put("v", version).put("turn", turn).put("phase", phase).put("round", round);
        v.put("lib", lib).put("fas", fas).put("tracker", tracker).put("deck", deck.length()).put("discard", discard.length());
        int n = phase.equals("lobby") ? players.size() : size;
        JSONArray tr = new JSONArray();
        for (int i = 1; i <= 6; i++) tr.put(power(n, i));
        v.put("powers", tr);
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("name", "").put("host", true).put("dead", false).put("ready", true).put("known", new JSONObject());
        else {
            m.put("id", me.id).put("name", me.name).put("host", local || me.id.equals(hostId)).put("dead", me.dead).put("ready", me.ready);
            if (me.role != null && role) m.put("role", me.role).put("views", me.views);
            if (me.vote != null) m.put("vote", me.vote.booleanValue());
            JSONObject kn = new JSONObject();
            for (Map.Entry<String, String> e : me.known.entrySet())
                if (role || (phase.equals("investigated") && e.getKey().equals(target))) kn.put(e.getKey(), e.getValue());
            m.put("known", kn);
        }
        v.put("me", m);
        JSONArray ps = new JSONArray();
        for (P p : players) {
            JSONObject o = new JSONObject();
            o.put("id", p.id).put("name", p.name).put("bot", p.bot).put("auto", p.auto).put("online", p.bot || p.online);
            o.put("host", !local && p.id.equals(hostId)).put("dead", p.dead).put("cleared", p.cleared).put("investigated", p.investigated);
            if (phase.equals("roles") || phase.equals("debate")) o.put("ready", p.ready || p.machine());
            if (local) o.put("pin", p.pin != null ? "set" : p.noPin ? "none" : "");
            if (phase.equals("vote")) o.put("voted", p.vote != null);
            if (phase.equals("nominate")) o.put("eligible", eligible(p));
            if (p.role != null && (role || phase.equals("over")) && knows(me, p)) o.put("role", p.role);
            ps.put(o);
        }
        v.put("players", ps);
        if (pres >= 0) v.put("pres", players.get(pres).id);
        if (chan >= 0) v.put("chan", players.get(chan).id);
        v.put("lastPres", lastPres == null ? "" : lastPres).put("lastChan", lastChan == null ? "" : lastChan);
        boolean iPres = me != null && pres >= 0 && idx(me) == pres, iChan = me != null && chan >= 0 && idx(me) == chan;
        if ((phase.equals("presDiscard") && iPres) || (phase.equals("chanEnact") && iChan)) v.put("cards", hand);
        if (phase.equals("peek") && iPres) v.put("cards", deck.substring(0, Math.min(3, deck.length())));
        if (phase.equals("chanEnact")) v.put("canVeto", fas >= 5 && !vetoRefused).put("vetoRefused", vetoRefused);
        if (phase.equals("investigated")) v.put("target", target);
        if (phase.equals("over")) v.put("winner", winner).put("reason", reason);
        JSONArray ev = new JSONArray();
        for (String s : events) ev.put(new JSONObject(s));
        v.put("events", ev);
        return v;
    }

    // ------------------------------------------------------------------ jugadores de la máquina
    private void learn(char c) {
        for (P b : players) {
            bump(b, players.get(chan), c == 'F' ? 1.0 : -0.8);
            bump(b, players.get(pres), c == 'F' ? 0.8 : -0.6);
        }
    }
    private void bump(P b, P o, double d) { Double x = b.susp.get(o.id); b.susp.put(o.id, (x == null ? 0 : x) + d); }
    private double s(P b, P o) {
        String k = b.known.get(o.id);
        if (k != null) return k.equals("F") ? 10 : -10;
        Double x = b.susp.get(o.id);
        return x == null ? 0 : x;
    }

    /** Hace una jugada de la máquina si le toca a alguna. Devuelve false si no hay nada que hacer. */
    boolean botStep() {
        try {
            if (phase.equals("roles")) {
                for (P p : players) if (p.machine() && !p.ready) { act(p, j("ready")); return true; }
            } else if (phase.equals("debate")) {
                return false;              // lo cierran las personas o el reloj
            } else if (phase.equals("vote")) {
                for (P p : players) if (p.machine() && !p.dead && p.vote == null) { act(p, j("vote").put("ja", botVote(p))); return true; }
            } else if (pres >= 0 && !phase.equals("night") && !phase.equals("over") && !phase.equals("lobby")) {
                P a = players.get(phase.equals("chanEnact") ? chan : pres);
                if (!a.machine()) return false;
                act(a, botMove(a));
                return true;
            }
        } catch (Err e) { throw new IllegalStateException(e.getMessage()); }
        catch (JSONException e) { throw new IllegalStateException(e); }
        return false;
    }
    private static JSONObject j(String a) throws JSONException { return new JSONObject().put("a", a); }

    private boolean botVote(P b) {
        P pr = players.get(pres), ch = players.get(chan);
        if (b == pr || (b == ch && rnd.nextInt(10) > 0)) return true;
        if (b.role.equals("liberal")) {
            if (tracker == 2) return true;
            double x = s(b, pr) + s(b, ch) + rnd.nextGaussian() * 0.8;
            return x < (fas >= 3 && !ch.cleared ? 0.6 : 1.3);
        }
        if (b.role.equals("fascist")) {
            if (fas >= 3 && ch.role.equals("hitler")) return true;
            return !pr.role.equals("liberal") || !ch.role.equals("liberal") ? rnd.nextInt(10) < 8 : rnd.nextInt(10) < 5;
        }
        return rnd.nextInt(10) < 6;
    }

    private JSONObject botMove(P b) throws JSONException {
        boolean evil = b.role.equals("fascist") || (b.role.equals("hitler") && rnd.nextInt(3) == 0);
        if (phase.equals("nominate")) {
            P best = null;
            double bs = 1e9;
            for (P p : players) if (eligible(p)) {
                double x = s(b, p) + rnd.nextGaussian() * 0.7;
                if (b.role.equals("fascist")) {
                    if (fas >= 3 && p.role.equals("hitler")) x -= 8;
                    else if (!p.role.equals("liberal")) x -= 1;
                }
                if (x < bs) { bs = x; best = p; }
            }
            return j("nominate").put("id", best.id);
        }
        if (phase.equals("presDiscard") || phase.equals("chanEnact")) {
            boolean pr = phase.equals("presDiscard");
            boolean wantF = evil && (fas >= 3 || rnd.nextInt(10) < 7);
            if (!pr && fas >= 5 && !vetoRefused && !wantF && hand.equals("FF")) return j("veto");
            char keep = wantF ? 'F' : 'L';
            int i = pr ? hand.indexOf(keep == 'L' ? 'F' : 'L') : hand.indexOf(keep);
            return j(pr ? "discard" : "enact").put("i", Math.max(0, i));
        }
        if (phase.equals("veto")) return j("vetoReply").put("ok", b.role.equals("liberal"));
        if (phase.equals("peek") || phase.equals("investigated")) return j("done");
        P best = null;
        double bs = -1e9;
        for (P p : players) {
            if (p == b || p.dead || (phase.equals("investigate") && p.investigated)) continue;
            double x = s(b, p) + rnd.nextGaussian() * 0.5;
            if (phase.equals("special")) x = -x;
            if (phase.equals("kill") && p.cleared) x += b.role.equals("liberal") ? -1 : 1;
            if (b.role.equals("fascist")) x += (p.role.equals("liberal") ? 1 : -1) * (phase.equals("special") ? -4 : 6);
            if (x > bs) { bs = x; best = p; }
        }
        return j("target").put("id", best.id);
    }
}
