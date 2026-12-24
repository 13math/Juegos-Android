package app.fan.caradura;
import java.util.*;
import org.json.*;
/** Juega miles de partidas al azar y comprueba las reglas, que no se pierdan cartas y que nadie vea lo que no debe. */
public class Sim {
  static Random r = new Random(1);
  static void ok(boolean c, String m) { if (!c) throw new RuntimeException(m); }
  static JSONObject o(String a) throws Exception { return new JSONObject().put("a", a); }
  static void fails(Game g, Game.P p, JSONObject a) { int v = g.version; try { g.act(p, a); } catch (Game.Err e) { ok(v == g.version, "cambió algo: " + a); return; } throw new RuntimeException("debía fallar: " + a); }
  static Game game(int n, boolean local) throws Exception { Game g = new Game(); g.local = local; for (int i = 0; i < n; i++) g.join("J" + i); g.hostId = "p1"; return g; }
  static void check(Game g, int np, int gone) throws Exception {
    List<String> all = new ArrayList<String>(g.deck); all.addAll(g.drawn); for (Game.P p : g.players) { all.addAll(p.hand); all.addAll(p.lost); ok(p.cash >= 0 && p.cash <= 12, "billetes " + p.cash); if (p.in) ok(p.hand.size() + p.lost.size() == 2, "cartas"); }
    if (gone == 0) for (String a : Game.AREAS) ok(Collections.frequency(all, a) == (np > 6 ? 4 : 3), "se pierde " + a);
    for (Game.P p : g.players) {
      JSONObject v = g.view(g.local ? null : p, g.local ? p.id : ""); boolean over = g.phase.equals("over");
      for (int i = 0; i < v.getJSONArray("players").length(); i++) { JSONObject q = v.getJSONArray("players").getJSONObject(i); ok(q.has("hand") == over && q.has("lies") == over, "mano ajena"); }
      boolean may = p.alive() && !over && (!g.phase.equals("deal") || g.players.get(g.dealAt) == p);
      ok(v.has("hand") == may && (!may || v.getString("of").equals(p.id)), "mano"); ok(v.has("drawn") == (g.phase.equals("swap") && p.id.equals(g.cur)), "robadas"); ok(!v.has("shieldAs") && !v.toString().contains(p.token), "secreto");
    }
    if (g.local) ok(!g.view(null, "").has("hand"), "tapado");
  }
  /** Partida preparada: J0 empieza; manos fijas. */
  static Game set(String... hands) throws Exception { Game g = game(hands.length, false); g.lastWinner = "p1"; g.start(); for (Game.P p : g.players) { g.deck.addAll(p.hand); p.hand.clear(); } for (int i = 0; i < hands.length; i++) { Game.P p = g.players.get(i); for (String c : hands[i].split(" ")) { ok(g.deck.remove(c), c); p.hand.add(c); } p.cash = 5; } return g; }
  static Game.P p(Game g, int i) { return g.players.get(i); }
  static void play(Game g, int i, String a, int t) throws Exception { g.act(p(g, i), o("play").put("do", a).put("id", t < 0 ? "" : p(g, t).id)); }
  static void is(Game g, String ph, int... n) { ok(g.phase.equals(ph), g.phase + " en vez de " + ph + " " + g.log); for (int i = 0; i < n.length; i++) ok(p(g, i).cash == n[i], "billetes de " + i + ": " + p(g, i).cash + " " + g.log); }
  static void rules() throws Exception {
    Game g = set("direccion archivo", "personal sindicato", "ventas direccion"); play(g, 0, "direccion", -1); g.act(p(g, 1), o("ok")); is(g, "ask", 5, 5, 5); g.act(p(g, 2), o("ok")); is(g, "turn", 8, 5, 5); ok(g.cur.equals("p2"), "turno");
    // personal de verdad: el sindicato lo para y cuesta 3 igualmente; si se duda del sindicato verdadero, pierde quien duda
    play(g, 1, "personal", 2); g.act(p(g, 2), o("block").put("as", "sindicato")); is(g, "ask"); g.act(p(g, 0), o("ok")); is(g, "block", 8, 2, 5); g.act(p(g, 1), o("doubt")); is(g, "lose"); ok(g.loser.equals("p3"), "miente"); ok(!g.flashTrue, "era mentira"); g.act(p(g, 2), o("lose").put("i", 0)); is(g, "turn"); ok(!p(g, 2).alive(), "mintió y además lo cazan");
    // mentira en la jugada: se devuelve lo pagado
    g = set("direccion archivo", "personal sindicato", "ventas direccion"); play(g, 0, "personal", 1); is(g, "ask", 2, 5, 5); g.act(p(g, 2), o("doubt")); is(g, "lose", 5, 5, 5); fails(g, p(g, 1), o("lose").put("i", 0)); g.act(p(g, 0), o("lose").put("i", 1)); is(g, "turn"); ok(p(g, 0).lost.get(0).equals("archivo") && p(g, 0).lies == 1 && p(g, 0).caught == 1, "mentira");
    // duda equivocada: pierde carta quien duda, la carta enseñada se cambia y aún se puede parar
    g = set("personal archivo", "sindicato sindicato", "ventas direccion"); play(g, 0, "personal", 1); g.act(p(g, 2), o("doubt")); g.act(p(g, 2), o("lose").put("i", 0)); is(g, "shield"); fails(g, p(g, 2), o("ok")); fails(g, p(g, 1), o("doubt")); g.act(p(g, 1), o("block").put("as", "sindicato")); g.act(p(g, 0), o("ok")); is(g, "block"); g.act(p(g, 2), o("ok")); is(g, "turn", 2, 5, 5); ok(p(g, 1).hand.size() == 2, "a salvo");
    // la víctima duda mal del personal: pierde dos
    g = set("personal archivo", "direccion sindicato", "ventas direccion"); play(g, 0, "personal", 1); g.act(p(g, 1), o("doubt")); g.act(p(g, 1), o("lose").put("i", 1)); is(g, "shield"); g.act(p(g, 1), o("ok")); is(g, "turn"); ok(!p(g, 1).alive() && g.cur.equals("p3"), "dos cartas");
    // anticipo: solo lo para el direccion, y cualquiera
    g = set("personal archivo", "direccion sindicato", "ventas direccion"); play(g, 0, "anticipo", -1); fails(g, p(g, 1), o("doubt")); fails(g, p(g, 1), o("block").put("as", "sindicato")); g.act(p(g, 2), o("block").put("as", "direccion")); g.act(p(g, 0), o("doubt")); is(g, "lose"); ok(g.loser.equals("p1"), "duda mal"); g.act(p(g, 0), o("lose").put("i", 0)); is(g, "turn", 5, 5, 5);
    // ventas: roba 2 (o 1 si no hay más), la paran ventas y archivo; quien no es la víctima no puede
    g = set("ventas archivo", "direccion sindicato", "ventas direccion"); p(g, 1).cash = 1; play(g, 0, "ventas", 1); fails(g, p(g, 2), o("block").put("as", "archivo")); g.act(p(g, 1), o("ok")); g.act(p(g, 2), o("ok")); is(g, "turn", 6, 0, 5); play(g, 1, "fichar", -1); fails(g, p(g, 2), o("play").put("do", "sindicato")); play(g, 2, "ventas", 0); g.act(p(g, 0), o("block").put("as", "archivo")); g.act(p(g, 1), o("ok")); g.act(p(g, 1), o("ok")); g.act(p(g, 2), o("ok")); is(g, "turn", 6, 1, 5);
    // archivo: elige entre cuatro; chivatazo: 7, y obligatorio con 10
    play(g, 0, "archivo", -1); g.act(p(g, 1), o("ok")); g.act(p(g, 2), o("ok")); is(g, "swap"); String a = g.drawn.get(0), b = g.drawn.get(1); fails(g, p(g, 0), o("swap").put("keep", new JSONArray("[1]"))); fails(g, p(g, 0), o("swap").put("keep", new JSONArray("[1,9]"))); g.act(p(g, 0), o("swap").put("keep", new JSONArray("[2,3]"))); ok(p(g, 0).hand.equals(Arrays.asList(a, b)), "cambio"); is(g, "turn");
    fails(g, p(g, 1), o("play").put("do", "chivatazo").put("id", "p1")); p(g, 1).cash = 10; fails(g, p(g, 1), o("play").put("do", "fichar")); fails(g, p(g, 1), o("play").put("do", "chivatazo").put("id", "p2")); play(g, 1, "chivatazo", 0); is(g, "lose", 6, 3, 5); fails(g, p(g, 1), o("play").put("do", "fichar"));
    // el tiempo: quien no responde, lo deja pasar
    g = set("ventas archivo", "direccion sindicato", "ventas direccion"); play(g, 0, "direccion", -1); ok(!g.tick(), "pronto"); g.left = 0; ok(g.tick(), "tiempo"); is(g, "turn", 8, 5, 5); ok(!g.tick(), "sin prisa en el turno");
  }
  static void bad(Game g, Game.P p, String pin) { try { g.open(p, pin); } catch (Game.Err e) { return; } throw new RuntimeException("PIN aceptado: " + pin); }
  static void pins() throws Exception {
    Game g = game(3, true); g.start(); Game.P a = p(g, 0), b = p(g, 1), c = p(g, 2);
    bad(g, a, ""); for (String x : new String[]{"12", "abcd", "12345"}) try { g.setPin(a, x); throw new RuntimeException("PIN raro"); } catch (Game.Err e) { }
    try { g.setPin(b, "1111"); throw new RuntimeException("PIN fuera de turno"); } catch (Game.Err e) { }
    g.setPin(a, "1234"); ok(!g.mayOpen(a, "") && !g.mayOpen(a, "1111"), "sin PIN"); g.open(a, "1234"); ok(a.views == 1, "veces"); g.act(null, o("seen")); try { g.setPin(a, "9999"); throw new RuntimeException("cambia el PIN después"); } catch (Game.Err e) { }
    g.setPin(b, ""); g.open(b, ""); g.act(null, o("seen")); g.setPin(c, "0000"); g.act(null, o("seen")); is(g, "turn");
    bad(g, a, "1"); bad(g, a, "0000"); ok(!g.view(null, "").toString().contains("1234"), "se ve el PIN"); bad(g, a, ""); ok(g.log.get(g.log.size() - 1).contains("PIN de J0"), "aviso"); bad(g, a, "1234"); a.lockedUntil = 0; g.open(a, "1234"); g.open(c, "0000"); g.open(b, "");
    g.cur = a.id; a.cash = 7; g.act(null, o("play").put("by", a.id).put("do", "chivatazo").put("id", c.id)); is(g, "lose"); g.act(null, o("lose").put("by", c.id).put("blind", true)); is(g, "turn"); ok(c.hand.size() == 1, "a ciegas");
    g.cur = a.id; g.act(null, o("play").put("by", a.id).put("do", "archivo")); g.act(null, o("ok")); is(g, "swap"); List<String> h = new ArrayList<String>(a.hand); g.act(null, o("swap").put("by", a.id).put("blind", true)); ok(a.hand.equals(h) && g.drawn.isEmpty(), "se queda igual");
    g.toLobby(); g.start(); ok(a.pin.equals("1234") && a.views == 0 && !b.noPin, "el PIN dura toda la sala"); g.usePin = false; g.open(a, ""); g.open(b, "");
  }
  public static void main(String[] x) throws Exception {
    int part = x.length > 0 ? Integer.parseInt(x[0]) : 0, parts = x.length > 1 ? Integer.parseInt(x[1]) : 1; r = new Random(part + 1); rules(); pins();
    int turns = 0, gonetot = 0, max = 0; Map<Integer,Integer> seat = new TreeMap<Integer,Integer>();
    for (int it = 0; it < 9000; it++) { if (it % parts != part) continue;
      int np = 2 + (it / parts) % 7; boolean local = it % 3 == 0, leave = !local && it % 5 == 0; Game g = game(np, local); int gone = 0;
      g.start(); ok(g.byId(g.cur).cash == (np == 2 ? 1 : 2), "salida"); String first = g.cur; int steps = 0;
      while (g.phase.equals("deal")) { check(g, np, 0); g.act(null, o("seen")); }
      while (g.playing()) {
        check(g, np, gone); ok(steps++ < 3000, "bucle"); int tv = g.turn, al = g.alive().size();
        if (leave && r.nextInt(25) == 0) { g.remove(g.players.get(r.nextInt(g.players.size()))); gone++; if (r.nextInt(3) == 0 && g.players.size() < 8) { Game.P l = g.join("T" + steps); ok(!l.alive() && !g.view(l, "").has("hand"), "tarde"); fails(g, l, o("ok")); } continue; }
        if (r.nextInt(200) == 0) { java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); new java.io.ObjectOutputStream(b).writeObject(g); g = (Game) new java.io.ObjectInputStream(new java.io.ByteArrayInputStream(b.toByteArray())).readObject(); }
        Game.P me = g.byId(g.cur); List<Game.P> live = g.alive(); Game.P q = live.get(r.nextInt(live.size())); JSONObject a; Game.P by = me;
        if (g.phase.equals("turn")) { ok(me.alive(), "turno de alguien fuera"); if (q == me) q = live.get((live.indexOf(me) + 1) % live.size()); List<String> can = new ArrayList<String>();
          if (me.cash >= 7) can.add("chivatazo"); if (me.cash < 10) { can.addAll(Arrays.asList("fichar", "anticipo", "direccion", "archivo")); if (me.cash >= 3) can.add("personal"); if (q.cash > 0) can.add("ventas"); } a = o("play").put("do", can.get(r.nextInt(can.size()))).put("id", q.id); }
        else if (g.asking()) { List<Game.P> w = new ArrayList<Game.P>(); for (Game.P z : live) if (g.view(z, "").optBoolean("can")) w.add(z); ok(!w.isEmpty(), "nadie responde " + g.phase); by = w.get(r.nextInt(w.size())); JSONObject v = g.view(by, ""); int c = r.nextInt(6);
          a = c == 0 && v.getBoolean("doubtable") ? o("doubt") : c < 3 && v.getBoolean("mayBlock") ? o("block").put("as", v.getJSONArray("stops").getString(r.nextInt(v.getJSONArray("stops").length()))) : o("ok"); if (r.nextInt(20) == 0) { g.unlock(); continue; } }
        else if (g.phase.equals("lose")) { by = g.byId(g.loser); ok(by.hand.size() == 2, "elige entre dos"); a = o("lose").put("i", r.nextInt(2)); }
        else { int n = me.hand.size(); JSONArray k = new JSONArray(); List<Integer> ix = new ArrayList<Integer>(); for (int i = 0; i < n + 2; i++) ix.add(i); Collections.shuffle(ix, r); for (int i = 0; i < n; i++) k.put(ix.get(i)); a = o("swap").put("keep", k); }
        for (Game.P z : g.players) if (z != by && !local && (g.phase.equals("turn") || g.phase.equals("swap") || g.phase.equals("lose"))) fails(g, z, a);
        fails(g, local ? null : by, new JSONObject(a.toString()).put("by", by.id).put("turn", tv + 1)); g.act(local ? null : by, a.put("by", by.id).put("turn", tv)); ok(al - g.alive().size() <= 1, "dos fuera a la vez");
      }
      check(g, np, gone); ok(g.alive().size() == 1 && g.byId(g.winner).wins == 1, "gana"); turns += steps; max = Math.max(max, steps); gonetot += gone; if (np == 4) { int k = g.order.indexOf(g.winner) - g.order.indexOf(first); k = (k + 4) % 4; seat.merge(k, 1, Integer::sum); }
      if (g.players.size() >= 2) { String w = g.winner; g.start(); ok(g.cur.equals(w), "empieza quien ganó"); }
    }
    System.out.println("OK parte " + part + ", " + turns * parts / 9000 + " pasos de media, máx " + max + ", se fueron " + gonetot + ", victorias por asiento " + seat);
  }
}
