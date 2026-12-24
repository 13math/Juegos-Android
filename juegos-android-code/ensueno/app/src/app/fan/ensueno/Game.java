package app.fan.ensueno;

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

/** Reglas de Ensueño. No depende de Android. Todos los métodos se llaman con el objeto bloqueado. */
public class Game implements Serializable {
    private static final long serialVersionUID = 1L;
    public static final int MIN = 3, MAX = 8, CARDS = 101, PHOTO0 = 1000, MAX_PHOTOS = 80;

    public static class Err extends Exception {
        public Err(String m) { super(m); }
    }

    public static class P implements Serializable {
        private static final long serialVersionUID = 1L;
        String id, token, name;
        int score, gain, color;
        final List<Integer> hand = new ArrayList<Integer>();
        final List<Integer> played = new ArrayList<Integer>();   // cartas que ha puesto en la mesa esta ronda
        int vote = -1;
        transient boolean online;
    }

    /** Una carta de la mesa y quién la puso. */
    public static class T implements Serializable {
        private static final long serialVersionUID = 1L;
        int card;
        String owner;
        T(int c, String o) { card = c; owner = o; }
    }

    final List<P> players = new ArrayList<P>();
    String phase = "lobby";                // lobby clue play vote reveal over
    int version = 1, round = 0, nextId = 1, st = -1, turn = 0;
    String hostId;
    boolean local;                         // un solo móvil que se va pasando
    int goal = 30;                         // puntos para ganar
    boolean builtIn = true;                // usar las cartas dibujadas (además de las fotos)
    String clue = "";
    int stCard = -1;
    final List<Integer> deck = new ArrayList<Integer>(), discard = new ArrayList<Integer>();
    final List<T> table = new ArrayList<T>();
    final LinkedHashMap<Integer, byte[]> photos = new LinkedHashMap<Integer, byte[]>();
    final HashMap<Integer, String> photoBy = new HashMap<Integer, String>();
    int nextPhoto = PHOTO0;
    String result = "";                    // all | none | some: cuántos encontraron la carta del narrador
    String winner = "";
    transient Random rnd = new SecureRandom();

    private void readObject(java.io.ObjectInputStream in) throws java.io.IOException, ClassNotFoundException {
        in.defaultReadObject();
        rnd = new SecureRandom();
    }

    // ------------------------------------------------------------------ utilidades
    P byId(String id) { for (P p : players) if (p.id.equals(id)) return p; return null; }
    P byToken(String t) { if (t != null) for (P p : players) if (t.equals(p.token)) return p; return null; }
    P teller() { return st >= 0 && st < players.size() ? players.get(st) : null; }
    void touch() { version++; }
    static void need(boolean c, String m) throws Err { if (!c) throw new Err(m); }
    static String newToken() {
        byte[] b = new byte[18];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    int handSize() { return players.size() == 3 ? 7 : 6; }
    int perPlayer() { return players.size() == 3 ? 2 : 1; }      // con 3 jugadores cada uno pone dos cartas

    P join(String name, boolean force) throws Err {
        name = name == null ? "" : name.trim().replaceAll("\\s+", " ");
        if (name.length() > 14) name = name.substring(0, 14);
        need(name.length() > 0, "Escribe un nombre.");
        need(phase.equals("lobby"), "La partida ya ha empezado.");
        need(players.size() < MAX, "La sala está llena (máximo " + MAX + ").");
        for (P p : players) need(!p.name.equalsIgnoreCase(name), "Ya hay alguien llamado " + p.name + ".");
        P p = new P();
        p.id = "p" + nextId++;
        p.token = newToken();
        p.name = name;
        boolean[] used = new boolean[MAX];
        for (P q : players) if (q.color < MAX) used[q.color] = true;
        for (int i = 0; i < MAX; i++) if (!used[i]) { p.color = i; break; }
        players.add(p);
        touch();
        return p;
    }

    void remove(P p) {
        int i = players.indexOf(p);
        if (i < 0) return;
        if (!phase.equals("lobby") && !phase.equals("over")) {
            boolean wasTeller = i == st;
            if (wasTeller || players.size() - 1 < MIN) cancelRound();
            discard.addAll(p.hand);
            p.hand.clear();
            if (!wasTeller && players.size() - 1 >= MIN) {
                for (int k = table.size() - 1; k >= 0; k--) if (table.get(k).owner.equals(p.id)) { discard.add(table.get(k).card); table.remove(k); }
                for (P q : players) if (q.vote >= 0 && byCard(q.vote) == null) q.vote = -1;
            }
            players.remove(i);
            if (i < st) st--;
            else if (wasTeller) st--;      // el siguiente narrador es quien venía detrás
            if (players.size() < MIN) { phase = "over"; winner = best(); }
            else if (wasTeller) newRound();
            else advance();
        } else players.remove(i);
        if (p.id.equals(hostId) && !players.isEmpty()) hostId = players.get(0).id;
        touch();
    }

    /** Devuelve a cada uno las cartas que había puesto y deja la ronda sin jugar. */
    private void cancelRound() {
        for (T t : table) { P o = byId(t.owner); if (o != null) o.hand.add(t.card); else discard.add(t.card); }
        table.clear();
        for (P q : players) { q.played.clear(); q.vote = -1; }
    }

    T byCard(int c) { for (T t : table) if (t.card == c) return t; return null; }

    // ------------------------------------------------------------------ partida
    void start() throws Err {
        need(phase.equals("lobby"), "La partida ya ha empezado.");
        need(players.size() >= MIN, "Hacen falta al menos " + MIN + " jugadores.");
        List<Integer> all = new ArrayList<Integer>();
        if (builtIn) for (int i = 1; i <= CARDS; i++) all.add(i);
        all.addAll(photos.keySet());
        int need = players.size() * handSize() + players.size() * perPlayer() * 2;
        need(all.size() >= need, "Hacen falta al menos " + need + " cartas. Añadan más fotos o usen también las cartas de Ensueño.");
        deck.clear(); discard.clear(); table.clear();
        Collections.shuffle(all, rnd);
        deck.addAll(all);
        for (P p : players) { p.score = 0; p.gain = 0; p.hand.clear(); p.played.clear(); p.vote = -1; }
        Collections.shuffle(players, rnd);
        round = 0;
        st = -1;
        winner = "";
        refill();
        newRound();
    }

    void again() throws Err {
        need(phase.equals("over"), "La partida no ha terminado.");
        phase = "lobby";
        st = -1;
        table.clear();
        for (P p : players) { p.hand.clear(); p.played.clear(); p.vote = -1; p.gain = 0; }
        touch();
    }

    private int draw() {
        if (deck.isEmpty()) { Collections.shuffle(discard, rnd); deck.addAll(discard); discard.clear(); }
        return deck.isEmpty() ? -1 : deck.remove(deck.size() - 1);
    }

    private void refill() {
        for (P p : players) while (p.hand.size() < handSize()) { int c = draw(); if (c < 0) return; p.hand.add(c); }
    }

    private void newRound() {
        st = (st + 1) % players.size();
        round++;
        turn++;
        clue = "";
        stCard = -1;
        result = "";
        table.clear();
        for (P p : players) { p.played.clear(); p.vote = -1; p.gain = 0; }
        phase = "clue";
        touch();
    }

    void act(P me, JSONObject a) throws Err {
        String k = a.optString("a");
        if (a.has("turn")) need(a.optInt("turn") == turn, "Esa ronda ya ha pasado.");
        boolean isSt = players.indexOf(me) == st;
        if (k.equals("clue")) {
            need(phase.equals("clue"), "Ahora no toca dar la pista.");
            need(isSt, "La pista la da quien narra.");
            int c = a.optInt("card", -1);
            need(me.hand.contains(c), "Esa carta no está en tu mano.");
            String t = a.optString("text").trim().replaceAll("\\s+", " ");
            if (t.length() > 80) t = t.substring(0, 80);
            clue = t;
            stCard = c;
            me.hand.remove(Integer.valueOf(c));
            me.played.add(c);
            table.add(new T(c, me.id));
            phase = "play";
            touch();
        } else if (k.equals("play")) {
            need(phase.equals("play"), "Ahora no toca poner cartas.");
            need(!isSt, "Ya has puesto tu carta.");
            need(me.played.isEmpty(), "Ya has puesto tu carta.");
            JSONArray cs = a.optJSONArray("cards");
            need(cs != null && cs.length() == perPlayer(), perPlayer() == 1 ? "Elige una carta." : "Elige dos cartas.");
            List<Integer> l = new ArrayList<Integer>();
            for (int i = 0; i < cs.length(); i++) {
                int c = cs.optInt(i, -1);
                need(me.hand.contains(c) && !l.contains(c), "Esa carta no está en tu mano.");
                l.add(c);
            }
            for (int c : l) { me.hand.remove(Integer.valueOf(c)); me.played.add(c); table.add(new T(c, me.id)); }
            advance();
            touch();
        } else if (k.equals("vote")) {
            need(phase.equals("vote"), "Ahora no toca votar.");
            need(!isSt, "Quien narra no vota.");
            need(me.vote < 0, "Ya has votado.");
            int c = a.optInt("card", -1);
            T t = byCard(c);
            need(t != null, "Esa carta no está en la mesa.");
            need(!t.owner.equals(me.id), "No puedes votar tu propia carta.");
            me.vote = c;
            advance();
            touch();
        } else if (k.equals("next")) {
            need(phase.equals("reveal"), "Ahora no.");
            need(isSt || me.id.equals(hostId) || local, "Pasa de ronda quien ha narrado.");
            nextRound();
        } else throw new Err("Orden desconocida.");
    }

    /** Pasa de fase cuando ya han actuado todos. */
    void advance() {
        if (phase.equals("play")) {
            for (int i = 0; i < players.size(); i++) if (i != st && players.get(i).played.isEmpty()) return;
            Collections.shuffle(table, rnd);
            phase = "vote";
            touch();
        } else if (phase.equals("vote")) {
            for (int i = 0; i < players.size(); i++) if (i != st && players.get(i).vote < 0) return;
            score();
        }
    }

    private void score() {
        P t = teller();
        int voters = players.size() - 1, found = 0;
        for (P p : players) if (p != t && p.vote == stCard) found++;
        for (P p : players) p.gain = 0;
        if (found == 0 || found == voters) {
            result = found == 0 ? "none" : "all";
            for (P p : players) if (p != t) p.gain += 2;
        } else {
            result = "some";
            t.gain += 3;
            for (P p : players) if (p != t && p.vote == stCard) p.gain += 3;
        }
        Map<String, Integer> bonus = new HashMap<String, Integer>();
        for (P p : players) if (p != t && p.vote >= 0) {
            T c = byCard(p.vote);
            if (c != null && !c.owner.equals(t.id)) { Integer b = bonus.get(c.owner); bonus.put(c.owner, b == null ? 1 : b + 1); }
        }
        for (Map.Entry<String, Integer> e : bonus.entrySet()) { P o = byId(e.getKey()); if (o != null) o.gain += Math.min(3, e.getValue()); }
        for (P p : players) p.score += p.gain;
        phase = "reveal";
        touch();
    }

    private String best() {
        int m = -1;
        for (P p : players) m = Math.max(m, p.score);
        StringBuilder b = new StringBuilder();
        for (P p : players) if (p.score == m) b.append(b.length() > 0 ? "," : "").append(p.id);
        return b.toString();
    }

    /** El anfitrión da la partida por terminada; gana quien más puntos tenga. */
    void finish() {
        cancelRound();
        phase = "over";
        winner = best();
        turn++;
        touch();
    }

    void nextRound() {
        for (T x : table) discard.add(x.card);
        table.clear();
        boolean end = false;
        for (P p : players) if (p.score >= goal) end = true;
        if (!end) {
            refill();
            for (P p : players) if (p.hand.size() < handSize()) end = true;   // no quedan cartas para seguir
        }
        if (end) { phase = "over"; winner = best(); turn++; touch(); }
        else newRound();
    }

    // ------------------------------------------------------------------ fotos
    int addPhoto(String by, byte[] jpg) throws Err {
        need(phase.equals("lobby"), "Las fotos se añaden antes de empezar.");
        need(photos.size() < MAX_PHOTOS, "Ya hay " + MAX_PHOTOS + " fotos, que es el máximo.");
        need(jpg.length > 100 && jpg.length < 400000 && (jpg[0] & 0xff) == 0xFF && (jpg[1] & 0xff) == 0xD8, "Esa imagen no vale.");
        int id = nextPhoto++;
        photos.put(id, jpg);
        photoBy.put(id, by);
        touch();
        return id;
    }

    void removePhoto(int id) throws Err {
        need(phase.equals("lobby"), "Las fotos se quitan antes de empezar.");
        need(photos.remove(id) != null, "Esa foto ya no está.");
        photoBy.remove(id);
        touch();
    }

    // ------------------------------------------------------------------ lo que ve cada uno
    JSONObject view(P me) throws JSONException {
        JSONObject v = new JSONObject();
        v.put("v", version).put("phase", phase).put("round", round).put("turn", turn).put("local", local);
        v.put("cfg", new JSONObject().put("goal", goal).put("builtIn", builtIn));
        v.put("deck", deck.size()).put("clue", phase.equals("lobby") ? "" : clue).put("per", perPlayer()).put("hand", handSize());
        P t = teller();
        v.put("st", t == null ? "" : t.id);
        JSONArray ph = new JSONArray();
        for (Map.Entry<Integer, byte[]> e : photos.entrySet()) ph.put(new JSONObject().put("id", e.getKey()).put("by", photoBy.get(e.getKey())));
        v.put("photos", ph);
        boolean open = phase.equals("reveal") || phase.equals("over");
        JSONArray ps = new JSONArray();
        for (P p : players) {
            JSONObject o = new JSONObject().put("id", p.id).put("name", p.name).put("score", p.score).put("color", p.color)
                    .put("online", local || p.online).put("host", !local && p.id.equals(hostId));
            if (phase.equals("play")) o.put("done", !p.played.isEmpty());
            if (phase.equals("vote")) o.put("done", p.vote >= 0);
            if (open) o.put("gain", p.gain).put("vote", p.vote);
            ps.put(o);
        }
        v.put("players", ps);
        if (phase.equals("vote") || open) {
            JSONArray tb = new JSONArray();
            for (T x : table) {
                JSONObject o = new JSONObject().put("card", x.card);
                if (open || (me != null && x.owner.equals(me.id))) o.put("owner", x.owner);
                tb.put(o);
            }
            v.put("table", tb);
            if (open) v.put("stCard", stCard).put("result", result);
        }
        if (phase.equals("over")) v.put("winner", winner);
        JSONObject m = new JSONObject();
        if (me == null) m.put("id", "").put("host", true);
        else {
            m.put("id", me.id).put("name", me.name).put("host", local || me.id.equals(hostId));
            m.put("hand", new JSONArray(me.hand)).put("played", new JSONArray(me.played)).put("vote", me.vote);
        }
        v.put("me", m);
        return v;
    }
}
