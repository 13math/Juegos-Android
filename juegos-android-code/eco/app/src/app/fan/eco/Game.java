package app.fan.eco;

import java.io.Serializable;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Sala de una partida por wifi. Reparte turnos, y guarda los pasos de cada ladrón.
 * Las reglas del museo (motor.js) corren igual en todos los móviles a partir de esos pasos.
 */
public class Game implements Serializable {
    private static final long serialVersionUID = 5;
    public static final int MIN = 2, MAX = 6, STEPS = 14;
    private static final SecureRandom RND = new SecureRandom();

    public static class Err extends Exception { public Err(String m) { super(m); } }
    static void need(boolean ok, String m) throws Err { if (!ok) throw new Err(m); }

    public static class P implements Serializable {
        private static final long serialVersionUID = 2;
        String id, name, token;
        boolean online = true;
        /** Duelo: resultado de cada persona. */
        boolean done, ok;
        int n, steps, caught, pieces;
        /** Duelo: pasos de sus ladrones, para la repetición. Los demás los reciben cuando acaba. */
        final ArrayList<String> mov = new ArrayList<String>();
    }
    static class Thief implements Serializable {
        private static final long serialVersionUID = 1;
        String who, mov = "";
        int from;                          // paso desde el que mueve: 0, o cuando lo liberaron
        Thief(String w) { who = w; }
    }

    int version = 1, ids = 0;
    String hostId;
    final List<P> players = new ArrayList<P>();
    /** lobby · play (alguien mueve) · res (acabó un ladrón) · race (duelo en marcha) · over */
    String phase = "lobby";
    /** equipo: un atraco entre todos · reto: el duelo, cada quien el mismo museo por su cuenta */
    String mode = "equipo";
    String level = "facil", museum = "";
    int custom = 8191, act, pend = -1, pendFrom;   // act: ladrón que mueve; pend: ladrón liberado que aún debe jugar
    boolean exit = true;                         // hay que salir con el botín
    boolean sol, seen;                           // se está viendo la solución; ya se vio en este museo
    int max, first, round, turn;   // turn cambia con cada intento de ladrón
    final List<Thief> thieves = new ArrayList<Thief>();

    void touch() { version++; }
    boolean race() { return mode.equals("reto"); }
    P byId(String id) { for (P p : players) if (p.id.equals(id)) return p; return null; }
    P byToken(String t) { for (P p : players) if (p.token.equals(t)) return p; return null; }
    boolean playing() { return !phase.equals("lobby") && !phase.equals("over"); }
    Thief cur() { return act < 0 || act >= thieves.size() ? null : thieves.get(act); }

    P join(String name) throws Err {
        name = name == null ? "" : name.replaceAll("[\\p{Cntrl}]", "").trim();
        if (name.length() > 14) name = name.substring(0, 14).trim();
        need(name.length() > 0, "Escribe tu nombre.");
        for (P p : players) if (p.name.equalsIgnoreCase(name)) {
            need(!p.online, "Ya hay alguien con ese nombre.");     // vuelve a entrar quien perdió la conexión
            p.online = true; touch(); return p;
        }
        need(!playing(), "La partida ya empezó. Podrás entrar cuando acabe este museo.");
        need(players.size() < MAX, "La sala está llena.");
        P p = new P();
        p.id = "p" + ids++;
        p.name = name;
        p.token = Long.toHexString(RND.nextLong()) + Long.toHexString(RND.nextLong());
        players.add(p);
        touch();
        return p;
    }

    void remove(P p) throws Err {
        if (playing()) {
            need(race() || players.size() > MIN, "Durante la partida no se puede salir de la sala.");
            if (cur() != null && cur().who.equals(p.id) && phase.equals("play")) skip();
        }
        players.remove(p);
        if (phase.equals("race")) checkRace();
        touch();
    }

    // ------------------------------------------------------------------ turnos
    private String owner(int n) { return players.get((n + first) % players.size()).id; }
    private void enter() { thieves.add(new Thief(owner(thieves.size()))); act = thieves.size() - 1; pend = -1; sol = false; turn++; phase = "play"; touch(); }

    void start(String museum, int max) throws Err {
        need(!playing(), "Ya hay una partida en marcha.");
        need(players.size() >= MIN, "Hacen falta al menos dos personas.");
        need(museum.length() > 2 && max > 0 && max <= 8, "Museo no válido.");
        if (round > 0 && !race()) first = (first + thieves.size()) % players.size();   // sigue la ronda donde quedó
        this.museum = museum;
        this.max = max;
        for (P p : players) { p.n = p.steps = p.caught = p.pieces = 0; p.done = p.ok = false; p.mov.clear(); }
        seen = sol = false;
        round++;
        thieves.clear();
        if (race()) { turn++; phase = "race"; touch(); } else enter();
    }

    private void checkRace() { for (P p : players) if (!p.done) return; phase = "over"; }

    /** Quien mueve vuelve a su primer paso. */
    private void back() { Thief t = cur(); t.mov = t.mov.substring(0, Math.min(t.from, t.mov.length())); }

    private void skip() {
        int i = players.indexOf(byId(cur().who));
        cur().who = players.get((i + 1) % players.size()).id;
        back();
        turn++;
        touch();
    }

    void toLobby() { phase = "lobby"; thieves.clear(); touch(); }

    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        if (k.equals("skip")) {
            need(phase.equals("play") || phase.equals("res"), "Ahora no se puede.");
            need(cur() != null && byId(cur().who) != null && !byId(cur().who).online, "Esa persona sigue conectada.");
            phase = "play";
            skip();
            return;
        }
        if (k.equals("race")) {
            need(phase.equals("race") && a.optInt("round") == round, "El duelo ya acabó.");
            JSONArray l = a.optJSONArray("mov");
            ArrayList<String> mov = new ArrayList<String>();
            for (int i = 0; l != null && i < l.length(); i++) {
                need(i < 8 && l.optString(i).matches("[0-9a-z]{0," + STEPS + "}"), "Movimiento no válido.");
                mov.add(l.optString(i));
            }
            me.mov.clear(); me.mov.addAll(mov);
            me.n = a.optInt("n"); me.steps = a.optInt("steps"); me.caught = a.optInt("caught"); me.pieces = a.optInt("pieces");
            me.ok = a.optBoolean("ok"); me.done = true;
            checkRace(); touch();
            return;
        }
        if (k.equals("close")) {
            need(phase.equals("race") && me.id.equals(hostId), "Ahora no se puede.");
            phase = "over"; touch();
            return;
        }
        need(a.optInt("turn") == turn, "La partida ya avanzó.");
        boolean mine = cur() != null && cur().who.equals(me.id), host = me.id.equals(hostId);
        if (k.equals("mov") || k.equals("fin")) {
            need(phase.equals("play") && mine, "No es tu turno.");
            String m = a.optString("mov");
            need(m.matches("[0-9a-z]{0," + STEPS + "}"), "Movimiento no válido.");
            cur().mov = m;
            if (k.equals("fin")) {
                phase = a.optBoolean("all") ? "over" : "res";
                int i = a.optInt("free", -1), t = a.optInt("from");
                pend = i >= 0 && i < thieves.size() && t > 0 && t < STEPS ? i : -1;
                pendFrom = t;
            }
            touch();
        } else if (k.equals("next")) {
            need(phase.equals("res") && (mine || host), "Ahora no se puede.");
            if (pend >= 0) {                       // el liberado juega los pasos que le quedan
                act = pend; pend = -1;
                Thief t = cur();
                while (t.mov.length() < pendFrom) t.mov += "4";
                t.mov = t.mov.substring(0, pendFrom); t.from = pendFrom;
                turn++; phase = "play"; touch();
                return;
            }
            need(thieves.size() < max, "No quedan más ladrones.");
            enter();
        } else if (k.equals("redo")) {
            need(phase.equals("res") && (mine || host), "Ahora no se puede.");
            back(); pend = -1; turn++; phase = "play"; touch();
        } else if (k.equals("again")) {
            need((phase.equals("res") || phase.equals("over")) && (mine || host), "Ahora no se puede.");
            round++; thieves.clear(); enter();
        } else if (k.equals("sol")) {
            need(phase.equals("res") && (mine || host) && pend < 0 && thieves.size() >= max, "Ahora no se puede.");
            sol = seen = true; phase = "over"; touch();
        } else throw new Err("Orden desconocida.");
    }

    JSONObject view(P me) throws JSONException {
        JSONObject o = new JSONObject().put("v", version).put("me", me.id).put("host", hostId).put("phase", phase).put("mode", mode).put("level", level).put("custom", custom).put("exit", exit)
                .put("museum", playing() || phase.equals("over") ? new JSONObject(museum) : JSONObject.NULL).put("act", act).put("pend", pend).put("pendFrom", pendFrom).put("sol", sol).put("seen", seen).put("max", max).put("round", round).put("turn", turn);
        JSONArray p = new JSONArray(), t = new JSONArray();
        for (P x : players) p.put(new JSONObject().put("id", x.id).put("name", x.name).put("on", x.online).put("done", x.done).put("ok", x.ok).put("n", x.n).put("steps", x.steps).put("caught", x.caught).put("pieces", x.pieces).put("mov", phase.equals("over") ? new JSONArray(x.mov) : JSONObject.NULL));
        for (Thief x : thieves) t.put(new JSONObject().put("who", x.who).put("mov", x.mov).put("from", x.from));
        return o.put("players", p).put("thieves", t);
    }
}
