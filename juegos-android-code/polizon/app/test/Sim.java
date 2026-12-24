package app.fan.polizon;
import java.util.*;
import java.nio.file.*;
import org.json.*;
/** Juega miles de rondas al azar y comprueba las reglas, los puntos y que nadie vea lo que no debe. */
public class Sim {
  static Random r = new Random(1); static int most;
  static void ok(boolean c, String m) { if (!c) throw new RuntimeException(m); }
  static JSONObject o(String a) throws Exception { return new JSONObject().put("a", a); }
  static void fails(Game g, Game.P p, JSONObject a) { try { g.act(p, a); } catch (Game.Err e) { return; } throw new RuntimeException("debía fallar: " + a); }
  static void secrecy(Game g) throws Exception {
    if (!g.playing()) return;
    for (Game.P p : g.players) {
      JSONObject v = g.view(g.local ? null : p, g.local ? p.id : "");
      ok(!v.has("place") && !v.has("spy") && !v.has("spyName"), "secreto");
      for (int i = 0; i < v.getJSONArray("players").length(); i++) { JSONObject q = v.getJSONArray("players").getJSONObject(i); ok(!q.has("role") && !q.has("spy") && !q.has("vote"), "papel ajeno"); }
      boolean may = p.in && (!g.phase.equals("deal") || g.players.get(g.dealAt) == p);
      ok(v.has("ticket") == may, "pasaje");
      if (may) { JSONObject t = v.getJSONObject("ticket"); boolean s = p.id.equals(g.spyId); ok(t.has("clue") == (s && g.clues), "pista ajena"); ok(!v.has("clue"), "pista a la vista"); ok(t.getBoolean("spy") == s && t.has("place") != s && (!s || t.getString("role").isEmpty()), "polizón"); }
    }
    if (g.local) ok(!g.view(null, "").has("ticket"), "tapado");
  }
  static int sum(Game g) { int n = 0; for (Game.P p : g.players) n += p.gained; return n; }
  public static void main(String[] x) throws Exception {
    Game.BASE = new ArrayList<Game.Place>(); Set<String> nm = new HashSet<String>();
    for (String l : Files.readAllLines(Paths.get("assets/web/lugares.txt"))) { Game.Place p = Game.parse(l); Game.BASE.add(p); ok(nm.add(Game.plain(p.name)) && p.roles.length == 9 && new HashSet<String>(Arrays.asList(p.roles)).size() == 9, p.name); for (String s : p.roles) ok(s.length() <= 36, s); }
    ok(Game.BASE.size() == 60, "60 escalas");
    for (String l : Files.readAllLines(Paths.get("assets/web/pistas.txt"))) Game.clueLine(l); for (Game.Place p : Game.BASE) { int c = 0; for (Set<String> s : Game.CLUES.values()) if (s.contains(p.id)) c++; ok(c >= 2, "pocas pistas " + p.name); }
    Map<String,Integer> ends = new TreeMap<String,Integer>(); int spies[] = new int[5];
    for (int it = 0; it < 3000; it++) {
      Game g = new Game(); g.local = it % 3 == 0; int np = 3 + it % 8;
      for (int i = 0; i < np; i++) { if (i < 3) ok(g.missing() != null, "faltan"); g.join("J" + i); } g.hostId = "p1";
      g.size = new int[]{12, 20, 30}[it % 3]; g.roles = it % 4 != 0; g.clues = it % 2 == 0;
      if (it % 5 == 0) g.addPlaces("p1", "casa de Ana\nLa playa, El bar de Pepe,el volcán"); if (it % 5 == 0) ok(g.own.size() == 3, "propias");
      Set<String> seen = new HashSet<String>();
      for (int n = 0; n < 5; n++) {
        g.start(); ok(g.list.size() == g.size && g.list.contains(g.place), "lista"); ok(new HashSet<Game.Place>(g.list).size() == g.size, "lista repetida"); ok(g.clue.isEmpty() == (!g.clues || g.place.id.equals("propia")), "pista"); if (!g.clue.isEmpty()) { int c = 0; for (Game.Place q : g.list) if (Game.CLUES.get(g.clue).contains(q.id)) c++; ok(Game.CLUES.get(g.clue).contains(g.place.id) && c >= 4 && c < g.size, "pista delatora " + g.clue + c); most = Math.max(most, c); } ok(g.size < 30 || seen.add(g.place.name), "repetida"); if (np == 5) spies[g.players.indexOf(g.byId(g.spyId))]++;
        if (g.roles && !g.place.id.equals("propia")) { Set<String> s = new HashSet<String>(); for (Game.P p : g.players) if (!p.id.equals(g.spyId)) ok(s.add(p.role) && !p.role.isEmpty(), "papeles"); }
        while (g.phase.equals("deal")) { secrecy(g); g.act(null, o("seen")); }
        int guard = 0; Map<Game.P,Integer> before = new HashMap<Game.P,Integer>(); for (Game.P p : g.players) before.put(p, p.points);
        while (g.playing()) {
          secrecy(g); ok(guard++ < 500, "bucle"); Game.P spy = g.byId(g.spyId), p = g.players.get(r.nextInt(np)), q = g.players.get(r.nextInt(np));
          if (g.phase.equals("play")) {
            fails(g, g.local ? null : p, o("final").put("id", q.id)); fails(g, g.local ? null : p, o("vote").put("yes", true));
            int c = r.nextInt(8);
            if (c == 0) { if (!g.local && p != spy) fails(g, p, o("guess").put("place", g.place.name)); fails(g, g.local ? null : spy, o("guess").put("place", "Marte"));
              String w = r.nextBoolean() ? g.place.name : g.list.get(r.nextInt(g.list.size())).name; g.act(g.local ? null : spy, o("guess").put("place", w)); ok(g.crewWins != w.equals(g.place.name), "adivina"); ok(sum(g) == (g.crewWins ? np - 1 : 4), "puntos adivinar"); }
            else if (c == 1) { g.left = 0; g.since = System.currentTimeMillis(); ok(g.tick() && g.phase.equals("final"), "tiempo"); }
            else { JSONObject a = o("accuse").put("by", p.id).put("id", q.id); if (p == q || p.accused) fails(g, g.local ? null : p, a); else { long l = g.remaining(); g.act(g.local ? null : p, a); ok(g.phase.equals("vote") && p.accused && Math.abs(l - g.remaining()) < 50, "señala"); } }
          } else if (g.phase.equals("vote")) {
            Game.P s = g.byId(g.suspect), by = g.byId(g.accuser); if (!g.local) { fails(g, s, o("vote").put("yes", false)); fails(g, by, o("vote").put("yes", true)); }
            if (!g.local && r.nextInt(10) == 0) { g.unlock(); ok(g.phase.equals("play") && !by.accused, "desatasca"); continue; }
            boolean all = r.nextInt(3) == 0; 
            if (g.local) g.act(null, o("vote").put("yes", all)); else for (Game.P v : new ArrayList<Game.P>(g.players)) if (v != s && v != by && g.phase.equals("vote")) g.act(v, o("vote").put("yes", all || r.nextInt(3) > 0));
            ok(!g.phase.equals("vote"), "resuelta"); if (g.phase.equals("over")) { ok(g.crewWins == (s == spy), "pillado"); ok(sum(g) == (g.crewWins ? np : 4) && (!g.crewWins || by.gained == 2), "puntos"); } else ok(g.phase.equals("play") && by.accused, "sigue");
          } else {
            if (g.local) g.act(null, r.nextInt(3) == 0 ? o("final") : o("final").put("id", p.id));
            else { int k = 0; for (Game.P v : new ArrayList<Game.P>(g.players)) { ok(g.phase.equals("final"), "antes de tiempo"); fails(g, v, o("final").put("id", v.id)); if (k++ == np - 1 && r.nextInt(4) == 0) { g.unlock(); break; } Game.P z; do z = r.nextInt(2) == 0 ? spy : g.players.get(r.nextInt(np)); while (z == v); g.act(v, o("final").put("id", z.id)); } }
            ok(g.phase.equals("over"), "acaba"); if (g.why.equals("escaped")) ok(sum(g) == 2 && !g.crewWins, "escapa"); if (g.why.equals("innocent")) ok(sum(g) == 4 && g.byId(g.suspect) != spy, "inocente"); if (g.crewWins) ok(spy.gained == 0, "polizón sin puntos");
          }
        }
        for (Game.P p : g.players) ok(p.points == before.get(p) + p.gained, "suma"); JSONObject v = g.view(g.local ? null : g.players.get(0), ""); ok(v.getString("place").equals(g.place.name) && v.has("spy"), "se descubre");
        Integer e = ends.get(g.why); ends.put(g.why, e == null ? 1 : e + 1);
      }
    }
    // entra y se va gente a mitad de ronda; se guarda y se recupera con el reloj
    Game g = new Game(); for (int i = 0; i < 5; i++) g.join("J" + i); g.hostId = "p1"; g.start(); Game.P late = g.join("Tarde"); ok(!g.view(late, "").has("ticket"), "tarde"); fails(g, late, o("accuse").put("id", "p1"));
    List<Game.P> inn = new ArrayList<Game.P>(); for (Game.P p : g.players) if (p.in && !p.id.equals(g.spyId)) inn.add(p);
    g.act(inn.get(0), o("accuse").put("id", inn.get(1).id)); g.act(inn.get(2), o("vote").put("yes", true)); g.act(inn.get(3), o("vote").put("yes", true)); ok(g.phase.equals("vote"), "falta uno"); g.remove(inn.get(1)); ok(g.phase.equals("play"), "se va el señalado");
    g.left = 5000; g.since = System.currentTimeMillis() - 2000; java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); new java.io.ObjectOutputStream(b).writeObject(g); Thread.sleep(300);
    Game h = (Game) new java.io.ObjectInputStream(new java.io.ByteArrayInputStream(b.toByteArray())).readObject(); ok(Math.abs(h.remaining() - 3000) < 100 && h.place.name.equals(g.place.name), "reloj guardado " + h.remaining());
    h.remove(h.byId(h.spyId)); ok(h.phase.equals("lobby") && h.notice.length() > 0, "se va el polizón"); h.start(); ok(h.byId(late.id).in, "entra en la siguiente");
    System.out.println("OK 15000 rondas " + ends + " máx. escalas por pista " + most + " polizón por asiento " + Arrays.toString(spies));
  }
}
