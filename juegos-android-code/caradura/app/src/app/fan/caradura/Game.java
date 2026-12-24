package app.fan.caradura;

import java.io.Serializable;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reglas de Caradura. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 1L;
    public static final int MIN = 2, MAX = 8, FIRE = 3, TIP = 7, FULL = 10, LOG = 40;
    static final long FLASH = 3500;        // lo que tarda la animación de una duda: no cuenta para responder
    static final List<String> AREAS = Arrays.asList("direccion", "personal", "ventas", "archivo", "sindicato");
    static final Map<String, String> NAME = new LinkedHashMap<String, String>();
    static {
        NAME.put("direccion", "Dirección");
        NAME.put("personal", "Personal");
        NAME.put("ventas", "Ventas");
        NAME.put("archivo", "Archivo");
        NAME.put("sindicato", "Sindicato");
    }

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 1L;
        String id, token, name;
        int color, wins, cash, lies, caught;
        boolean in;                        // juega esta partida (aunque ya no le queden cartas)
        final List<String> hand = new ArrayList<String>(), lost = new ArrayList<String>();
        String pin;                        // un solo móvil: protege volver a ver las cartas
        boolean noPin;                     // prefiere jugar sin PIN
        int views, fails;                  // veces que se han abierto sus cartas en esta partida; fallos seguidos
        long lockedUntil;
        transient boolean online;
        boolean alive() { return in && !hand.isEmpty(); }
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";                // lobby deal turn ask shield block lose swap over
    int version = 1, nextId = 1, turn = 0, round = 0;
    String hostId;
    boolean local;                         // un solo móvil que se va pasando
    boolean usePin = true;
    int secs = 30;                         // segundos para responder; 0 = sin límite
    final List<String> deck = new ArrayList<String>(), order = new ArrayList<String>(), drawn = new ArrayList<String>();
    int dealAt = 0;
    // la jugada en curso
    String cur = "", action = "", target = "", blocker = "", blockAs = "", shieldAs = "", loser = "", after = "";
    final Set<String> said = new HashSet<String>();    // quienes ya han respondido
    final List<String> log = new ArrayList<String>();
    int flashN = 0;                        // última duda resuelta: quién, de qué iba, si era verdad y quién dudó
    String flashWho = "", flashAs = "", flashBy = "";
    boolean flashTrue;
    String winner = "", winnerName = "", notice = "", lastWinner = "";
    long left = 0;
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

    boolean asking() { return phase.equals("ask") || phase.equals("shield") || phase.equals("block"); }
    boolean timed() { return asking() && secs > 0 && !local; }
    long remaining() { return timed() ? Math.max(0, left - (System.currentTimeMillis() - since)) : 0; }

    private void go(String ph) {
        phase = ph;
        said.clear();
        left = secs * 1000L;
        since = System.currentTimeMillis();
        turn++;
        touch();
    }

    List<P> alive() { List<P> l = new ArrayList<P>(); for (P p : players) if (p.alive()) l.add(p); return l; }
    private String name(String id) { P p = byId(id); return p == null ? "alguien" : p.name; }
    private void say(String s) { log.add(s); if (log.size() > LOG) log.remove(0); }

    P join(String name) throws Err {
        name = name == null ? "" : name.trim().replaceAll("\\s+", " ");
        if (name.length() > 14) name = name.substring(0, 14).trim();
        need(name.length() > 0, "Escribe un nombre.");
        need(players.size() < MAX, "La oficina está llena (máximo " + MAX + ").");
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
        boolean was = playing() && p.alive();
        if (!players.remove(p)) return;
        if (p.id.equals(hostId) && !players.isEmpty()) hostId = players.get(0).id;
        touch();
        if (!was) {
            if (playing() && phase.equals("deal") && dealAt >= players.size()) next();
            return;
        }
        deck.addAll(p.hand);
        say(p.name + " deja la partida.");
        if (alive().size() < 2) { finish(); return; }
        boolean key = p.id.equals(cur) || p.id.equals(target);
        if (phase.equals("deal")) { cur = order.get(0); if (byId(cur) == null) cur = alive().get(0).id; dealAt = 0; go("deal"); return; }
        if (phase.equals("swap") && p.id.equals(cur)) { deck.addAll(drawn); drawn.clear(); }
        if (phase.equals("lose") && !loser.equals(p.id)) { if (key) after = "next"; return; }   // alguien tiene que perder su carta igualmente
        if (key) { if (asking()) refund(); next(); }
        else if (phase.equals("lose")) resolve();
        else if (phase.equals("block") && blocker.equals(p.id)) apply();
        else { said.remove(p.id); check(); }
    }

    String missing() {
        int n = players.size();
        return n < MIN ? "Hacen falta al menos " + MIN + " personas." : null;
    }

    // ------------------------------------------------------------------ partida
    void start() throws Err {
        need(!playing(), "La partida ya ha empezado.");
        String m = missing();
        need(m == null, m);
        deck.clear();
        drawn.clear();
        log.clear();
        order.clear();
        for (String a : AREAS) for (int i = 0; i < (players.size() > 6 ? 4 : 3); i++) deck.add(a);
        Collections.shuffle(deck, rnd);
        for (P p : players) {
            p.in = true;
            p.hand.clear();
            p.lost.clear();
            p.lies = p.caught = p.views = p.fails = 0;
            p.noPin = false;
            p.cash = 2;
            for (int i = 0; i < 2; i++) p.hand.add(draw());
            order.add(p.id);
        }
        P first = byId(lastWinner);
        if (first == null) first = players.get(rnd.nextInt(players.size()));
        cur = first.id;
        if (players.size() == 2) first.cash = 1;       // entre dos, empezar es ventaja
        clearPlay();
        winner = winnerName = notice = "";
        flashWho = "";
        dealAt = 0;
        round++;
        say("Empieza " + first.name + ".");
        go(local ? "deal" : "turn");
    }

    private String draw() { return deck.remove(deck.size() - 1); }
    private void clearPlay() { action = target = blocker = blockAs = shieldAs = loser = after = ""; }

    void toLobby() throws Err {
        need(!phase.equals("lobby"), "Ya están en la sala.");
        phase = "lobby";
        notice = "";
        for (P p : players) p.in = false;
        turn++;
        touch();
    }

    void resetPoints() throws Err {
        need(!playing(), "Ahora no se puede.");
        for (P p : players) p.wins = 0;
        round = 0;
        touch();
    }

    /** Pasa el turno a la siguiente persona con cartas. */
    private void next() {
        clearPlay();
        if (phase.equals("deal")) { go("turn"); return; }
        int i = order.indexOf(cur);
        for (int k = 1; k <= order.size(); k++) {
            P p = byId(order.get((i + k) % order.size()));
            if (p != null && p.alive()) { cur = p.id; break; }
        }
        go("turn");
    }

    private void finish() {
        P w = alive().get(0);
        w.wins++;
        winner = lastWinner = w.id;
        winnerName = w.name;
        say("Gana " + w.name + ".");
        go("over");
    }

    /** El área con el que se hace cada jugada; null si no hace falta ninguno. */
    static String claim(String a) { return AREAS.contains(a) && !a.equals("sindicato") ? a : null; }

    /** Áreas que pueden parar una jugada. */
    static List<String> stops(String a) {
        return a.equals("anticipo") ? Arrays.asList("direccion") : a.equals("ventas") ? Arrays.asList("ventas", "archivo")
                : a.equals("personal") ? Arrays.asList("sindicato") : new ArrayList<String>();
    }

    private boolean mayBlock(P p) { return !stops(action).isEmpty() && (target.equals("") ? !p.id.equals(cur) : p.id.equals(target)); }

    /** Quienes tienen que responder ahora. */
    private List<P> asked() {
        List<P> l = new ArrayList<P>();
        for (P p : alive()) {
            if (phase.equals("ask") && !p.id.equals(cur)) l.add(p);
            if (phase.equals("shield") && p.id.equals(target)) l.add(p);
            if (phase.equals("block") && !p.id.equals(blocker)) l.add(p);
        }
        return l;
    }

    // ------------------------------------------------------------------ PIN (un solo móvil)
    /** Elegir PIN (vacío = sin PIN) la primera vez que alguien ve sus cartas en la partida. */
    void setPin(P t, String pin) throws Err {
        need(t != null && phase.equals("deal") && players.get(dealAt) == t, "El PIN solo se puede poner al repartir.");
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
        need(t != null && playing() && t.alive(), "Ahora no.");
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

    private void play(P me, String a, P t) throws Err {
        need(phase.equals("turn") && me != null && me.id.equals(cur), "No es tu turno.");
        need(me.cash < FULL || a.equals("chivatazo"), "Con " + FULL + " billetes o más hay que dar un chivatazo.");
        boolean aim = a.equals("chivatazo") || a.equals("personal") || a.equals("ventas");
        need(aim || a.equals("fichar") || a.equals("anticipo") || claim(a) != null, "Jugada desconocida.");
        if (aim) {
            need(t != null && t != me && t.alive(), "Elige a alguien que siga en juego.");
            need(!a.equals("ventas") || t.cash > 0, t.name + " no tiene billetes.");
        }
        int cost = a.equals("chivatazo") ? TIP : a.equals("personal") ? FIRE : 0;
        need(me.cash >= cost, "Te faltan billetes: cuesta " + cost + ".");
        clearPlay();
        me.cash -= cost;
        action = a;
        target = aim ? t.id : "";
        if (claim(a) != null && !me.hand.contains(a)) me.lies++;
        if (a.equals("fichar")) { me.cash++; say(me.name + " ficha y cobra 1."); next(); }
        else if (a.equals("chivatazo")) { say(me.name + " le da el chivatazo a la jefatura sobre " + t.name + "."); lose(t, "next"); }
        else {
            say(me.name + (a.equals("anticipo") ? " pide un anticipo." : a.equals("direccion") ? " dice que es de Dirección y cobra 3." : a.equals("archivo") ? " dice que es de Archivo y quiere cambiar cartas."
                    : a.equals("ventas") ? " dice que es de Ventas y quiere quitarle 2 a " + t.name + "." : " dice que es de Personal y quiere despedir a " + t.name + "."));
            go("ask");
        }
    }

    private void refund() {
        P p = byId(cur);
        if (action.equals("personal") && p != null) p.cash += FIRE;
    }

    /** Si ya ha respondido todo el mundo, sigue la jugada. */
    private void check() {
        if (!asking()) return;
        for (P p : asked()) if (!said.contains(p.id)) return;
        if (phase.equals("block")) { say("La jugada queda parada."); next(); }
        else if (phase.equals("ask") && !shieldAs.isEmpty()) block(byId(target), shieldAs);
        else apply();
    }

    private void block(P p, String as) {
        blocker = p.id;
        blockAs = as;
        if (!p.hand.contains(as)) p.lies++;
        say(p.name + " dice que es de " + NAME.get(as) + " y lo impide.");
        go("block");
    }

    /** Alguien dice «mentira»: se comprueba en el acto. */
    private void doubt(P by) {
        boolean onBlock = phase.equals("block");
        P who = byId(onBlock ? blocker : cur);
        String as = onBlock ? blockAs : claim(action);
        boolean ok = who.hand.contains(as);
        flashN++;
        flashWho = who.id;
        flashAs = as;
        flashBy = by.id;
        flashTrue = ok;
        say(by.name + " no se lo cree: " + (ok ? "era verdad." : "era mentira."));
        if (ok) {                                       // enseña la carta, la devuelve y coge otra
            who.hand.remove(as);
            deck.add(as);
            Collections.shuffle(deck, rnd);
            who.hand.add(draw());
            lose(by, onBlock ? "next" : "shield");
        } else {
            who.caught++;
            if (!onBlock) refund();
            lose(who, onBlock ? "apply" : "next");
        }
    }

    private void lose(P p, String then) {
        loser = p.id;
        after = then;
        if (p.hand.size() == 1) drop(p, 0); else go("lose");
    }

    private void drop(P p, int i) {
        String c = p.hand.remove(i);
        p.lost.add(c);
        say(p.name + " pierde " + NAME.get(c) + (p.hand.isEmpty() ? " y se va a la calle." : "."));
        if (p.hand.isEmpty()) p.cash = 0;
        if (alive().size() < 2) finish(); else resolve();
    }

    /** Sigue la jugada después de que alguien haya perdido una carta. */
    private void resolve() {
        String then = after;
        loser = after = "";
        P t = byId(target);
        if (then.equals("next") || (!target.isEmpty() && (t == null || !t.alive()))) next();
        else if (then.equals("shield") && !stops(action).isEmpty()) { if (shieldAs.isEmpty()) go("shield"); else block(t, shieldAs); }
        else apply();
    }

    private void apply() {
        P me = byId(cur), t = byId(target);
        if (action.equals("anticipo")) { me.cash += 2; say(me.name + " cobra 2."); next(); }
        else if (action.equals("direccion")) { me.cash += 3; say(me.name + " cobra 3."); next(); }
        else if (action.equals("ventas")) {
            int n = Math.min(2, t.cash);
            t.cash -= n;
            me.cash += n;
            say(me.name + " le quita " + n + " a " + t.name + ".");
            next();
        } else if (action.equals("personal")) lose(t, "next");
        else {
            drawn.clear();
            drawn.add(draw());
            drawn.add(draw());
            go("swap");
        }
    }

    /** Lo llama el servidor cada poco: quien no responde a tiempo, lo deja pasar. */
    boolean tick() {
        if (!timed() || remaining() > 0) return false;
        for (P p : asked()) said.add(p.id);
        check();
        return true;
    }

    /** El anfitrión desatasca una respuesta si alguien no contesta. */
    void unlock() throws Err {
        need(asking(), "Ahora no se espera ninguna respuesta.");
        for (P p : asked()) said.add(p.id);
        check();
    }

    /** me es null cuando se juega con un solo móvil: entonces `by` dice quién actúa. */
    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        need(playing(), "La partida no está en marcha.");
        need(!a.has("turn") || a.optInt("turn") == turn, "Ya ha pasado ese momento.");
        boolean one = me == null;
        if (k.equals("seen")) {
            need(one && phase.equals("deal"), "Ahora no se reparte.");
            if (++dealAt >= players.size()) next(); else { turn++; touch(); }
            return;
        }
        P by = one ? byId(a.optString("by")) : me;
        need(k.equals("ok") && one || by != null && by.alive(), "Esta partida la ves desde fuera.");
        if (k.equals("play")) play(by, a.optString("do"), byId(a.optString("id")));
        else if (k.equals("ok") || k.equals("doubt") || k.equals("block")) {
            need(asking(), "Ahora no hay nada que responder.");
            if (one && k.equals("ok")) { unlock(); return; }
            need(asked().contains(by), "Ahora no te toca responder.");
            need(!said.contains(by.id), "Ya has respondido.");
            if (k.equals("doubt")) {
                need(phase.equals("block") || phase.equals("ask") && claim(action) != null, "Aquí no hay nada que dudar.");
                doubt(by);
                left += FLASH;
            } else if (k.equals("block")) {
                String as = a.optString("as");
                need(!phase.equals("block") && mayBlock(by) && stops(action).contains(as), "Eso no lo puedes impedir.");
                if (one || phase.equals("shield") || target.isEmpty()) block(by, as);
                else { shieldAs = as; said.add(by.id); touch(); check(); }     // el resto todavía puede dudar de la jugada
            } else { said.add(by.id); touch(); check(); }
        } else if (k.equals("lose")) {
            need(phase.equals("lose") && by.id.equals(loser), "No te toca perder una carta.");
            int i = one && a.optBoolean("blind") ? rnd.nextInt(by.hand.size()) : a.optInt("i", -1);      // a ciegas: ha olvidado su PIN
            need(i >= 0 && i < by.hand.size(), "Elige una de tus cartas.");
            drop(by, i);
        } else if (k.equals("swap")) {
            need(phase.equals("swap") && by.id.equals(cur), "No te toca cambiar cartas.");
            JSONArray l = a.optJSONArray("keep");
            List<String> all = new ArrayList<String>(by.hand), keep = new ArrayList<String>();
            all.addAll(drawn);
            Set<Integer> ix = new HashSet<Integer>();
            for (int i = 0; l != null && i < l.length(); i++) ix.add(l.optInt(i, -1));
            if (one && a.optBoolean("blind")) for (int i = 0; i < by.hand.size(); i++) ix.add(i);
            need(ix.size() == by.hand.size(), "Tienes que quedarte con " + by.hand.size() + (by.hand.size() == 1 ? " carta." : " cartas."));
            for (int i : ix) { need(i >= 0 && i < all.size(), "Esa carta no está."); keep.add(all.get(i)); }
            for (int i = 0; i < all.size(); i++) if (!ix.contains(i)) deck.add(all.get(i));
            Collections.shuffle(deck, rnd);
            by.hand.clear();
            by.hand.addAll(keep);
            drawn.clear();
            say(by.name + " cambia cartas.");
            next();
        } else throw new Err("Orden desconocida.");
    }

    // ------------------------------------------------------------------ lo que ve cada uno
    /** peek: con un solo móvil, de quién son las cartas que están destapadas (vacío si de nadie). */
    JSONObject view(P me, String peek) throws JSONException {
        JSONObject v = new JSONObject();
        boolean over = phase.equals("over");
        v.put("v", version).put("phase", phase).put("turn", turn).put("local", local).put("round", round).put("notice", notice);
        v.put("cfg", new JSONObject().put("secs", secs).put("pin", usePin));
        List<P> asked = asked();
        JSONArray ps = new JSONArray();
        for (P p : players) {
            JSONObject o = new JSONObject().put("id", p.id).put("name", p.name).put("color", p.color).put("wins", p.wins)
                    .put("online", p.online).put("host", p.id.equals(hostId)).put("in", p.in).put("alive", p.alive())
                    .put("cash", p.cash).put("n", p.hand.size()).put("lost", new JSONArray(p.lost));
            if (local) o.put("pin", p.pin != null ? "set" : p.noPin ? "none" : "");
            if (asking()) o.put("wait", asked.contains(p) && !said.contains(p.id));
            if (over) o.put("hand", new JSONArray(p.hand)).put("lies", p.lies).put("caught", p.caught);
            ps.put(o);
        }
        v.put("players", ps);
        if (!playing()) { String m = missing(); v.put("missing", m == null ? "" : m); }
        if (!phase.equals("lobby")) {
            v.put("cur", cur).put("action", action).put("target", target).put("blocker", blocker).put("blockAs", blockAs).put("loser", loser);
            v.put("ms", remaining()).put("timed", timed()).put("log", new JSONArray(log));
            if (!flashWho.isEmpty()) v.put("flash", new JSONObject().put("n", flashN).put("who", flashWho).put("as", flashAs).put("by", flashBy).put("ok", flashTrue));
            if (over) v.put("winner", winner).put("winnerName", winnerName);
            if (phase.equals("deal")) v.put("deal", players.get(dealAt).id).put("dealN", dealAt + 1);
            P who = me != null ? me : local ? byId(peek) : null;
            if (who != null && phase.equals("deal") && who != players.get(dealAt)) who = null;
            if (who != null && who.alive() && !over) {
                v.put("hand", new JSONArray(who.hand)).put("of", who.id).put("views", who.views);
                if (phase.equals("swap") && who.id.equals(cur)) v.put("drawn", new JSONArray(drawn));
            }
            if (asking() && me != null) v.put("can", asked.contains(me) && !said.contains(me.id)).put("mayBlock", !phase.equals("block") && mayBlock(me));
        }
        if (asking()) v.put("stops", new JSONArray(stops(action))).put("doubtable", phase.equals("block") || phase.equals("ask") && claim(action) != null);
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("host", true).put("in", true);
        else m.put("id", me.id).put("name", me.name).put("host", me.id.equals(hostId)).put("in", me.in);
        v.put("me", m);
        return v;
    }
}
