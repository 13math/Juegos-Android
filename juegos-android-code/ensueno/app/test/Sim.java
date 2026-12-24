package app.fan.ensueno;
import java.util.*;
import org.json.*;
/** Juega miles de partidas al azar y comprueba que no se pierden cartas ni se rompen las reglas. */
public class Sim {
  static Random r = new Random(1);
  static void check(Game g) {
    Set<Integer> all = new HashSet<Integer>(); int n = 0;
    for (Game.P p : g.players) { for (int c : p.hand) { all.add(c); n++; } }
    for (Game.T t : g.table) { all.add(t.card); n++; }
    for (int c : g.deck) { all.add(c); n++; }
    for (int c : g.discard) { all.add(c); n++; }
    int expect = (g.builtIn ? Game.CARDS : 0) + g.photos.size();
    if (all.size() != n || n != expect) throw new RuntimeException("cartas " + n + " distintas " + all.size() + " esperadas " + expect + " fase " + g.phase);
  }
  public static void main(String[] a) throws Exception {
    int games = 0, rounds = 0; long pts = 0;
    for (int it = 0; it < 3000; it++) {
      Game g = new Game();
      int np = 3 + it % 6;
      for (int i = 0; i < np; i++) g.join("J" + i, false);
      g.hostId = g.players.get(0).id;
      g.goal = 10 + r.nextInt(30);
      g.start();
      int guard = 0;
      while (!g.phase.equals("over") && guard++ < 5000) {
        check(g);
        Game.P t = g.teller();
        if (g.phase.equals("clue")) g.act(t, new JSONObject().put("a", "clue").put("card", t.hand.get(r.nextInt(t.hand.size()))).put("text", "pista"));
        else if (g.phase.equals("play")) {
          for (Game.P p : new ArrayList<Game.P>(g.players)) if (p != t && p.played.isEmpty()) {
            JSONArray cs = new JSONArray(); List<Integer> h = new ArrayList<Integer>(p.hand); Collections.shuffle(h, r);
            for (int k = 0; k < g.perPlayer(); k++) cs.put(h.get(k));
            g.act(p, new JSONObject().put("a", "play").put("cards", cs));
            if (r.nextInt(400) == 0 && it % 7 == 0 && g.players.size() > 3) { g.remove(g.players.get(r.nextInt(g.players.size()))); break; }
          }
        } else if (g.phase.equals("vote")) {
          for (Game.P p : new ArrayList<Game.P>(g.players)) if (p != g.teller() && p.vote < 0 && g.phase.equals("vote")) {
            List<Integer> opts = new ArrayList<Integer>();
            for (Game.T x : g.table) if (!x.owner.equals(p.id)) opts.add(x.card);
            try { g.act(p, new JSONObject().put("a", "vote").put("card", p.hand.isEmpty() ? -1 : opts.get(r.nextInt(opts.size())))); } catch (Game.Err e) { throw e; }
          }
        } else if (g.phase.equals("reveal")) {
          int sum = 0; for (Game.P p : g.players) { sum += p.gain; if (p.gain < 0 || p.gain > 6) throw new RuntimeException("gain " + p.gain); }
          pts += sum; rounds++;
          g.view(g.players.get(0)).toString();
          g.act(t, new JSONObject().put("a", "next"));
        }
      }
      if (!g.phase.equals("over")) throw new RuntimeException("no termina");
      check(g); games++;
    }
    // reglas concretas: todos aciertan -> narrador 0, resto 2
    Game g = new Game(); for (int i = 0; i < 4; i++) g.join("J" + i, false); g.start();
    Game.P t = g.teller(); int sc = t.hand.get(0); g.act(t, new JSONObject().put("a", "clue").put("card", sc));
    for (Game.P p : g.players) if (p != t) g.act(p, new JSONObject().put("a", "play").put("cards", new JSONArray().put(p.hand.get(0))));
    for (Game.P p : g.players) if (p != t) g.act(p, new JSONObject().put("a", "vote").put("card", sc));
    for (Game.P p : g.players) if (p.gain != (p == t ? 0 : 2)) throw new RuntimeException("todos aciertan");
    // uno acierta, dos votan la carta de un tercero
    g.act(t, new JSONObject().put("a", "next")); t = g.teller(); sc = t.hand.get(0); g.act(t, new JSONObject().put("a", "clue").put("card", sc));
    List<Game.P> o = new ArrayList<Game.P>(); for (Game.P p : g.players) if (p != t) o.add(p);
    for (Game.P p : o) g.act(p, new JSONObject().put("a", "play").put("cards", new JSONArray().put(p.hand.get(0))));
    int c0 = o.get(0).played.get(0);
    g.act(o.get(0), new JSONObject().put("a", "vote").put("card", sc));
    g.act(o.get(1), new JSONObject().put("a", "vote").put("card", c0));
    g.act(o.get(2), new JSONObject().put("a", "vote").put("card", c0));
    if (t.gain != 3 || o.get(0).gain != 5 || o.get(1).gain != 0 || o.get(2).gain != 0) throw new RuntimeException("puntos " + t.gain + " " + o.get(0).gain + " " + o.get(1).gain + " " + o.get(2).gain);
    try { g.act(o.get(1), new JSONObject().put("a", "vote").put("card", sc)); throw new RuntimeException("votó dos veces"); } catch (Game.Err e) { }
    System.out.println("OK " + games + " partidas, " + rounds + " rondas, media " + (pts * 1.0 / rounds) + " puntos por ronda");
  }
}
