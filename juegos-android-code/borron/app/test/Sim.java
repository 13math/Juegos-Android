package app.fan.borron;
import java.util.*;
import java.nio.file.*;
import org.json.*;
/** Juega miles de partidas al azar y comprueba las reglas y que los colores solo los ve quien debe. */
public class Sim {
  static Random r = new Random(1);
  static void ok(boolean c, String m) { if (!c) throw new RuntimeException(m); }
  static JSONObject o(String a) throws Exception { return new JSONObject().put("a", a); }
  static void fails(Game g, Game.P p, JSONObject a) { try { g.act(p, a); } catch (Game.Err e) { return; } throw new RuntimeException("debía fallar: " + a); }
  static void secrecy(Game g) throws Exception {
    for (Game.P p : g.players) {
      JSONArray b = g.view(p, true).getJSONArray("board");
      for (int i = 0; i < b.length(); i++) ok(b.getJSONObject(i).has("k") == (g.open[i] || g.isGiver(p) || g.phase.equals("over")), "secreto");
    }
    if (g.local) { JSONArray b = g.view(null, false).getJSONArray("board"); for (int i = 0; i < b.length(); i++) ok(b.getJSONObject(i).has("k") == (g.open[i] || g.phase.equals("over")), "secreto local"); }
  }
  public static void main(String[] x) throws Exception {
    Game.BASE = new ArrayList<String>();
    for (String w : new String(Files.readAllBytes(Paths.get("assets/web/palabras.txt")), "UTF-8").split("[,\\n]")) if (w.trim().length() > 0) Game.BASE.add(Game.clean(w));
    ok(new HashSet<String>(Game.BASE).size() == Game.BASE.size(), "palabras repetidas");
    int blot = 0, all = 0, turns = 0, first = 0;
    for (int it = 0; it < 4000; it++) {
      Game g = new Game(); g.local = it % 4 == 0; g.size = it % 3 == 0 ? 20 : 25;
      int np = g.local ? 0 : 3 + it % 7;
      for (int i = 0; i < np; i++) g.join("J" + i);
      if (np > 0) g.hostId = g.players.get(0).id;
      if (np == 3) { ok(g.missing() != null, "faltan"); g.setTeam(g.players.get(2), -1); }
      if (it % 5 == 0) g.addWords("p1", "Abuela, teide\nkaraoke,Mi casa,a1,b2,c3,d4,e5,f6");
      Set<String> seen = new HashSet<String>();
      for (int n = 0; n < 2; n++) {
        String g0 = g.giver[0]; int s0 = g.starter;
        if (n == 0) g.start(); else { g.again(); ok(g.starter == 1 - s0, "alterna"); if (g.count(0) > 1) ok(!g.giver[0].equals(g0), "rota pistas"); }
        ok(new HashSet<String>(Arrays.asList(g.words)).size() == g.size, "tablero");
        for (String w : g.words) if (!g.own.containsKey(w)) ok(seen.add(w), "repetida entre partidas " + w);
        int a = g.size == 25 ? 9 : 7; ok(g.left(g.starter) == a && g.left(1 - g.starter) == a - 1 && g.left(3) == 1, "reparto");
        while (!g.phase.equals("over")) {
          secrecy(g);
          int t = g.team; Game.P gv = g.local ? null : g.byId(g.giver[t]); List<Game.P> can = new ArrayList<Game.P>();
          for (Game.P p : g.players) if (p.team == -1 || (p.team == t && p != gv)) can.add(p);
          if (g.phase.equals("clue")) {
            turns++;
            for (Game.P p : g.players) if (p != gv) fails(g, p, o("clue").put("num", 1));
            fails(g, gv, o("clue").put("num", 1).put("word", "dos palabras")); fails(g, gv, o("clue").put("num", 12));
            int c = 0; while (g.open[c]) c++; fails(g, gv, o("clue").put("num", 1).put("word", g.words[c].split(" ")[0].toLowerCase()));
            fails(g, can.isEmpty() ? null : can.get(0), o("open").put("i", c));
            g.act(gv, o("clue").put("num", r.nextInt(11) - 1).put("word", "xilófono"));
          } else {
            for (Game.P p : g.players) if (!can.contains(p)) fails(g, p, o("open").put("i", 0));
            Game.P p = g.local ? null : can.get(r.nextInt(can.size()));
            if (g.guesses == 0) fails(g, p, o("pass")); else if (r.nextInt(5) == 0) { g.act(p, o("pass")); ok(g.team == 1 - t, "pasa"); continue; }
            int i; do i = r.nextInt(g.size); while (g.open[i]);
            if (g.key[i] == 3 && r.nextInt(3) > 0) continue;
            int num = g.clue().num, before = g.guesses, k = g.key[i];
            g.act(p, o("mark").put("i", i)); g.act(p, o("open").put("i", i));
            if (g.phase.equals("over")) { if (k == 3) { blot++; ok(g.winner == 1 - t, "borrón"); } else { all++; ok(g.left(g.winner) == 0, "gana"); } }
            else ok((g.team == t) == (k == t && !(num > 0 && before + 1 > num)), "cambio de turno");
          }
        }
        if (g.winner == g.starter) first++;
        secrecy(g); ok(g.wins[0] + g.wins[1] == n + 1, "victorias");
      }
    }
    ok(Game.same("Árboles", "ÁRBOL") && Game.same("gatos", "GATO") && !Game.same("puerto", "PUERTA") && !Game.same("cana", "CAÑA") && Game.same("coches", "COCHE"), "comparar");
    // se va gente en mitad de la partida
    Game g = new Game(); for (int i = 0; i < 5; i++) g.join("J" + i); g.hostId = "p1"; g.start();
    Game.P big = null; for (Game.P p : g.players) if (g.count(p.team) == 3 && g.isGiver(p)) big = p; g.remove(big); ok(g.playing() && g.byId(g.giver[big.team]) != null, "sigue"); g.join("Nuevo"); ok(g.playing(), "entra a media partida");
    g.remove(g.players.get(0)); g.remove(g.players.get(0)); g.remove(g.players.get(0)); ok(g.phase.equals("lobby") && g.notice.length() > 0, "vuelve a la sala");
    System.out.println("OK 8000 partidas, media " + turns / 8000.0 + " turnos, borrón " + blot + ", completas " + all + ", gana quien empieza " + first);
  }
}
