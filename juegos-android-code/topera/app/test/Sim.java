package app.fan.topera;
import java.util.*;
import org.json.*;
/** Comprueba las reglas y los secretos con partidas al azar, y mide el equilibrio con jugadores que piensan un poco. Uso: Sim [parte partes] */
public class Sim {
  static final int EACH = 160;
  static Random r = new Random(1);
  static void ok(boolean c, String m) { if (!c) throw new RuntimeException(m); }
  static JSONObject o(String a) throws Exception { return new JSONObject().put("a", a); }
  static void fails(Game g, Game.P p, JSONObject a) { int v = g.version; try { g.act(p, a); } catch (Game.Err e) { ok(v == g.version, "cambió algo: " + a); return; } throw new RuntimeException("debía fallar: " + a); }
  static Game game(int n, boolean local) throws Exception { Game g = new Game(); g.rnd = new Random(r.nextLong()); g.local = local; for (int i = 0; i < n; i++) g.join("J" + i); g.hostId = "p1"; return g; }
  static Game.P p(Game g, int i) { return g.players.get(i); }
  static void check(Game g) throws Exception {
    boolean over = g.phase.equals("over"), end = over || g.phase.equals("vote");
    for (Game.P p : g.players) {
      JSONObject v = g.view(g.local ? null : p, g.local ? p.id : ""); boolean may = p.in && !over && (!g.phase.equals("deal") || g.order.get(g.dealAt).equals(p.id));
      ok(v.has("hand") == may && v.has("bad") == may && (!may || v.getBoolean("bad") == p.bad && v.getString("of").equals(p.id)), "mano");
      for (int i = 0; i < v.getJSONArray("players").length(); i++) { JSONObject q = v.getJSONArray("players").getJSONObject(i); ok(q.has("bad") == (over && g.byId(q.getString("id")).in) && !q.has("hand"), "papel ajeno"); }
      for (int i = 0; i < 3; i++) ok((v.getJSONArray("fountains").getJSONObject(i).getString("kind").length() > 0) == (g.found[i] || end || may && p.known.contains(i)), "fuente");
      ok(!v.toString().contains(p.token) && (p.pin == null || !v.toString().contains(p.pin)), "secreto");
    }
    if (g.local) { JSONObject v = g.view(null, ""); ok(!v.has("hand") && !v.has("bad"), "tapado"); }
  }
  static void set(Game g, int i, String... c) { p(g, i).hand.clear(); p(g, i).hand.addAll(Arrays.asList(c)); }
  static JSONObject put(int i, int row, int c, int rot) throws Exception { return o("place").put("i", i).put("r", row).put("c", c).put("rot", rot); }
  static void rules() throws Exception {
    Game g = game(3, false); g.lastFirst = "p3"; g.start(); ok(g.cur.equals("p1"), "empieza"); for (int i = 0; i < 3; i++) { p(g, i).bad = i == 2; g.good[i] = i != 0; }
    set(g, 0, "I", "L", "nana", "I!", "X"); fails(g, p(g, 1), put(0, 1, 2, 0)); fails(g, p(g, 0), put(0, 1, 2, 1)); fails(g, p(g, 0), put(0, 2, 2, 0)); fails(g, p(g, 0), put(0, 0, 2, 0)); fails(g, p(g, 0), put(1, 0, 1, 2)); fails(g, p(g, 0), put(2, 1, 2, 0));
    fails(g, p(g, 0), o("trick").put("i", 2).put("id", "p1")); fails(g, p(g, 0), o("discard").put("cards", new JSONArray("[0,1]"))); fails(g, p(g, 0), o("vote").put("id", "p2")); g.act(p(g, 0), put(0, 1, 2, 0)); ok(p(g, 0).hand.size() == 5 && g.wet()[1][2], "coloca");
    set(g, 1, "I!", "nana", "olfato", "derrumbe", "cafe"); fails(g, p(g, 1), o("trick").put("i", 4).put("id", "p1")); g.act(p(g, 1), put(0, 2, 2, 0)); ok(!g.wet()[2][2], "atascada seca");
    set(g, 2, "I", "nana", "derrumbe", "L", "X"); fails(g, p(g, 2), put(0, 3, 2, 0)); fails(g, p(g, 2), put(4, 2, 1, 0)); fails(g, p(g, 2), o("trick").put("i", 2).put("r", 3).put("c", 2)); fails(g, p(g, 2), o("trick").put("i", 2).put("r", 0).put("c", 2)); g.act(p(g, 2), o("trick").put("i", 1).put("id", "p1"));
    set(g, 0, "I", "L", "derrumbe", "I!", "X"); fails(g, p(g, 0), put(1, 0, 1, 1)); g.act(p(g, 0), o("discard").put("cards", new JSONArray("[0,1]"))); ok(!p(g, 0).busy && p(g, 0).hand.size() == 5, "cuelga");
    set(g, 1, "derrumbe", "olfato", "I", "I", "I"); g.act(p(g, 1), o("trick").put("i", 0).put("r", 2).put("c", 2)); ok(g.cell[2][2] == null, "revienta");
    set(g, 2, "olfato", "I", "I", "I", "I"); fails(g, p(g, 2), o("trick").put("i", 0).put("f", 3)); g.act(p(g, 2), o("trick").put("i", 0).put("f", 0)); ok(g.phase.equals("look") && g.view(p(g, 2), "").getJSONArray("fountains").getJSONObject(0).getString("kind").equals("bota") && g.view(p(g, 1), "").getJSONArray("fountains").getJSONObject(0).getString("kind").equals(""), "olfato"); fails(g, p(g, 1), o("done")); g.act(p(g, 2), o("done"));
    int[][] way = {{2, 2}, {3, 2}, {4, 2}, {5, 2}}; for (int[] q : way) { int i = g.order.indexOf(g.cur); set(g, i, "X", "I", "I", "I", "I"); g.act(p(g, i), put(0, q[0], q[1], 0)); } ok(g.found[1] && !g.won, "una fuente");
    int i = g.order.indexOf(g.cur); set(g, i, "I", "I", "I", "I", "I"); g.act(p(g, i), put(0, 6, 3, 1)); ok(g.won && g.found[2] && g.phase.equals("vote"), "gana pasando por la fuente");
    fails(g, p(g, 0), o("vote").put("id", "p1")); g.act(p(g, 0), o("vote").put("id", "p3")); fails(g, p(g, 0), o("vote").put("id", "p2")); g.act(p(g, 1), o("vote").put("id", "p1")); g.act(p(g, 2), o("vote").put("id", "p1")); ok(g.phase.equals("over") && p(g, 0).pts == 3 && p(g, 1).pts == 2 && p(g, 2).pts == 0, "puntos");
    // asamblea
    g = game(3, false); g.lastFirst = "p3"; g.start(); g.act(p(g, 1), o("meet")); ok(g.phase.equals("meet"), "asamblea"); fails(g, p(g, 0), o("discard").put("cards", new JSONArray("[0]"))); fails(g, p(g, 0), o("ballot").put("id", "p1")); g.act(p(g, 0), o("ballot").put("id", "p2")); fails(g, p(g, 0), o("ballot").put("id", "-")); ok(!g.view(p(g, 1), "").toString().contains("ballot"), "voto secreto"); g.act(p(g, 1), o("ballot").put("id", "-")); g.act(p(g, 2), o("ballot").put("id", "p2")); ok(g.phase.equals("turn") && g.cur.equals("p1") && p(g, 1).skip && g.meetVotes == 2, "señala"); fails(g, p(g, 0), o("meet")); fails(g, p(g, 1), o("meet"));
    set(g, 0, "I", "I", "I", "I", "I"); g.act(p(g, 0), o("discard").put("cards", new JSONArray("[0]"))); ok(g.cur.equals("p3") && !p(g, 1).skip, "pierde el turno"); g.act(p(g, 2), o("meet")); g.act(p(g, 0), o("ballot").put("id", "p3")); g.act(p(g, 1), o("ballot").put("id", "p3")); g.act(p(g, 2), o("ballot").put("id", "p1")); ok(g.cur.equals("p1") && g.phase.equals("turn") && p(g, 2).hand.size() == 5, "pierde el suyo"); g.act(p(g, 0), o("meet")); for (int j = 0; j < 3; j++) g.act(p(g, j), o("ballot").put("id", p(g, (j + 1) % 3).id)); ok(g.meetWho.equals("") && g.cur.equals("p1"), "empate");
    // PIN
    g = game(3, true); g.start(); Game.P a = p(g, 0), b = p(g, 1); bad(g, a, ""); try { g.setPin(b, "1111"); throw new RuntimeException("PIN fuera de turno"); } catch (Game.Err e) { } g.setPin(a, "1234"); ok(!g.mayOpen(a, ""), "sin PIN"); g.open(a, "1234"); g.act(null, o("seen")); g.setPin(b, ""); g.open(b, ""); g.act(null, o("seen")); g.act(null, o("seen")); ok(g.phase.equals("turn"), "reparto");
    bad(g, a, "1"); bad(g, a, "0000"); bad(g, a, ""); bad(g, a, "1234"); a.lockedUntil = 0; g.open(a, "1234"); g.usePin = false; g.open(a, "");
  }
  static void bad(Game g, Game.P p, String pin) { try { g.open(p, pin); } catch (Game.Err e) { return; } throw new RuntimeException("PIN aceptado: " + pin); }

  /** Piezas que faltan para llegar a una fuente: camino más corto desde las bocas con agua. sure: fuentes que se dan por secas. */
  static int dist(Game g, int dry) {
    boolean[][] w = g.wet(); int[][] d = new int[g.ROWS][g.COLS]; for (int[] x : d) Arrays.fill(x, 99); ArrayDeque<int[]> q = new ArrayDeque<int[]>();
    for (int y = 0; y < g.ROWS; y++) for (int x = 0; x < g.COLS; x++) if (g.cell[y][x] == null && !g.tank(y, x) && g.fountain(y, x) < 0) for (int ro = 0; ro < 4; ro++) if (g.fits(w, "T", y, x, ro) || g.fits(w, "L", y, x, ro) || g.fits(w, "X", y, x, 0) || g.fits(w, "I", y, x, ro)) { if (d[y][x] == 99) { d[y][x] = 1; q.add(new int[]{y, x}); } }
    int best = 60; while (!q.isEmpty()) { int[] a = q.poll(); for (int k = 0; k < 4; k++) { int y = a[0] + Game.DR[k], x = a[1] + Game.DC[k]; if (!g.inside(y, x) || g.tank(y, x)) continue; int f = g.fountain(y, x); if (f >= 0) { if (!g.found[f] && f != dry) best = Math.min(best, d[a[0]][a[1]]); continue; } if (g.cell[y][x] == null && d[y][x] == 99) { d[y][x] = d[a[0]][a[1]] + 1; q.add(new int[]{y, x}); } } }
    int n = 0; for (int i = 0; i < 3; i++) if (g.found[i] && g.good[i]) n++; return best + (n == 0 ? 3 : n == 1 ? 0 : -40);
  }
  static JSONObject think(Game g, Game.P me, Map<String, Double> sus) throws Exception {
    int dry = -1; for (int f : me.known) if (!g.good[f]) dry = f; boolean hurry = g.deck.size() < 15; boolean evil = me.bad && (hurry || r.nextInt(10) < 6); int now = dist(g, dry); JSONObject best = null; double top = -1e9; boolean[][] w = g.wet();
    for (int i = 0; i < me.hand.size(); i++) { String c = me.hand.get(i);
      if (Game.piece(c)) { double keep = Game.stuck(c) ? me.bad ? 2 : -1 : me.bad ? -1 : 1; double s = -3 - keep; if (s > top) { top = s; best = o("discard").put("cards", new JSONArray().put(i)); }
        if (!me.busy) for (int y = 0; y < g.ROWS; y++) for (int x = 0; x < g.COLS; x++) for (int ro = 0; ro < Game.turns(c); ro++) if (g.fits(w, c, y, x, ro)) { g.cell[y][x] = c; g.rot[y][x] = ro; int d = dist(g, dry); boolean hit = false; boolean[][] w2 = g.wet(); for (int f = 0; f < 3; f++) if (w2[g.ROWS - 1][f * g.TANK] && !g.found[f] && f != dry) hit = true; g.cell[y][x] = null; double v = (now - d) * 2 + (hit ? 6 : 0) + r.nextDouble(); if (evil) v = Game.stuck(c) || hurry ? -v * 1.5 : hit ? -5 : -v; else if (Game.stuck(c)) v -= 5; if (v > top) { top = v; best = put(i, y, x, ro); } } }
      else { double s = -2.5; if (s > top) { top = s; best = o("discard").put("cards", new JSONArray().put(i)); }
        if (c.equals("cafe") && me.busy) { top = 9; best = o("trick").put("i", i).put("id", me.id); }
        if (c.equals("cafe") && !me.bad) for (Game.P t : g.crew()) if (t.busy && t != me && sus.get(t.id) < .5 && 1.5 > top) { top = 1.5; best = o("trick").put("i", i).put("id", t.id); }
        if (c.equals("nana")) for (Game.P t : g.crew()) if (t != me && !t.busy) { double v = me.bad ? 2.2 + r.nextDouble() - sus.get(t.id) : sus.get(t.id) * 1.6 - .4; if (v > top) { top = v; best = o("trick").put("i", i).put("id", t.id); } }
        if (c.equals("olfato") && me.known.size() < 2 && !me.bad) { int f = r.nextInt(3); if (!g.found[f] && !me.known.contains(f) && 1.9 > top) { top = 1.9; best = o("trick").put("i", i).put("f", f); } }
        if (c.equals("derrumbe")) for (int y = 0; y < g.ROWS; y++) for (int x = 0; x < g.COLS; x++) if (g.cell[y][x] != null) { String z = g.cell[y][x]; g.cell[y][x] = null; int d = dist(g, dry); g.cell[y][x] = z; double v = (me.bad ? hurry || r.nextInt(3) == 0 ? d - now : -9 : now - d) * 1.5; if (v > top) { top = v; best = o("trick").put("i", i).put("r", y).put("c", x); } } } }
    if (me.busy && top < 1.4 && me.hand.size() > 2) best = o("discard").put("cards", new JSONArray("[0,1]"));
    return best;
  }
  static void bots(int size, int each) throws Exception {
    StringBuilder s = new StringBuilder("tablero " + size);
    for (int np = 3; np <= 8; np++) { int win = 0, turns = 0, hit = 0, vot = 0;
      for (int it = 0; it < each; it++) { Game g = game(np, false); g.size = size; g.start(); Map<String, Double> sus = new HashMap<String, Double>(); for (Game.P p : g.players) sus.put(p.id, .3);
        while (g.phase.equals("turn") || g.phase.equals("look")) { Game.P me = g.byId(g.cur); if (g.phase.equals("look")) { g.act(me, o("done")); continue; } int d = dist(g, -1); JSONObject a = think(g, me, sus); boolean st = a.has("rot") && Game.stuck(me.hand.get(a.getInt("i"))); g.act(me, a); turns++; int e = g.won ? 0 : dist(g, -1); double q = sus.get(me.id); if (st) q += .35; if (e > d) q += .2; else if (e < d) q -= .08; sus.put(me.id, Math.max(0, Math.min(1, q))); }
        if (g.won) win++;
        for (Game.P p : g.players) { Game.P t = null; for (Game.P q : g.players) if (q != p && (t == null || sus.get(q.id) + r.nextDouble() * .01 > sus.get(t.id))) t = q; if (!p.bad) { vot++; if (t.bad) hit++; } g.act(p, o("vote").put("id", t.id)); } }
      s.append(String.format(" | %d: ganan honrados %d%%, %d turnos, aciertan %d%%", np, 100 * win / each, turns / each, 100 * hit / vot)); }
    System.out.println(s);
  }
  public static void main(String[] x) throws Exception {
    int part = x.length > 0 ? Integer.parseInt(x[0]) : 0, parts = x.length > 1 ? Integer.parseInt(x[1]) : 1; r = new Random(part + 1); rules(); int left = 0, wins = 0, n = 0, meets = 0;
    for (int it = 0; it < 6000; it++) { if (it % parts != part) continue; int np = 3 + (it / parts) % 6; boolean local = it % 3 == 0, leave = it % 5 == 0; Game g = game(np, local); g.size = (it / 7) % 3; g.start(); int steps = 0, b = 0; for (Game.P p : g.players) if (p.bad) b++; ok(b == Game.BAD[np], "topos dobles");
      while (g.playing()) { check(g); ok(steps++ < 400, "bucle"); if (leave && r.nextInt(30) == 0) { g.remove(g.players.get(r.nextInt(g.players.size()))); left++; if (g.playing() && r.nextBoolean() && g.players.size() < 8) { Game.P l = g.join("T" + steps); fails(g, local ? null : l, o("discard").put("by", l.id)); } continue; }
        if (r.nextInt(100) == 0) { java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); new java.io.ObjectOutputStream(bo).writeObject(g); g = (Game) new java.io.ObjectInputStream(new java.io.ByteArrayInputStream(bo.toByteArray())).readObject(); }
        if (g.phase.equals("deal")) { g.act(null, o("seen")); continue; } if (r.nextInt(60) == 0) { g.unlock(); continue; }
        if (g.phase.equals("vote")) { for (Game.P p : new ArrayList<Game.P>(g.crew())) if (g.phase.equals("vote")) { Game.P t = g.crew().get(r.nextInt(g.crew().size())); if (t == p) t = g.crew().get((g.crew().indexOf(p) + 1) % g.crew().size()); g.act(local ? null : p, o("vote").put("by", p.id).put("id", t.id)); } continue; }
        if (g.phase.equals("meet")) { for (Game.P p : new ArrayList<Game.P>(g.crew())) if (g.phase.equals("meet")) { Game.P t = g.crew().get(r.nextInt(g.crew().size())); g.act(local ? null : p, o("ballot").put("by", p.id).put("id", t == p ? "-" : t.id)); } meets++; continue; }
        if (g.phase.equals("turn") && !g.met && r.nextInt(8) == 0) { Game.P c = g.crew().get(r.nextInt(g.crew().size())); if (!c.called) { g.act(local ? null : c, o("meet").put("by", c.id)); continue; } }
        Game.P me = g.byId(g.cur); ok(g.phase.equals("look") || !me.hand.isEmpty(), "sin cartas"); if (g.phase.equals("look")) { g.act(local ? null : me, o("done").put("by", me.id)); continue; }
        JSONObject v = g.view(local ? null : me, me.id), a = null; List<JSONObject> can = new ArrayList<JSONObject>(); for (int i = 0; i < me.hand.size(); i++) { can.add(o("discard").put("cards", new JSONArray().put(i))); String c = me.hand.get(i); JSONArray f = v.getJSONArray("fits").getJSONArray(i); for (int k = 0; k < f.length(); k++) can.add(put(i, f.getJSONArray(k).getInt(0), f.getJSONArray(k).getInt(1), f.getJSONArray(k).getJSONArray(2).getInt(0))); Game.P t = g.crew().get(r.nextInt(g.crew().size())); if (c.equals("nana") && t != me && !t.busy || c.equals("cafe") && t.busy) can.add(o("trick").put("i", i).put("id", t.id)); int q = r.nextInt(3); if (c.equals("olfato") && !g.found[q]) can.add(o("trick").put("i", i).put("f", q)); if (c.equals("derrumbe") && v.getJSONArray("board").length() > 0) { JSONArray z = v.getJSONArray("board").getJSONArray(0); can.add(o("trick").put("i", i).put("r", z.getInt(0)).put("c", z.getInt(1))); } }
        a = can.get(r.nextInt(can.size())); for (Game.P z : g.players) if (z != me) fails(g, local ? null : z, new JSONObject(a.toString()).put("by", z.id)); fails(g, local ? null : me, new JSONObject(a.toString()).put("by", me.id).put("turn", g.turn + 1)); g.act(local ? null : me, a.put("by", me.id)); }
      if (!g.phase.equals("lobby")) check(g); n++; if (g.won) wins++; }
    System.out.println("al azar: " + n + " partidas, se van " + left + ", ganan " + wins + ", asambleas " + meets); for (int z = 0; z < 3; z++) bots(z, EACH / parts);
  }
}
