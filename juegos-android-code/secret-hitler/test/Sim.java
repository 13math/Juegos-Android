package app.fan.secrethitler;
import java.util.*; import java.io.*; import org.json.*;
/** Miles de partidas con jugadas al azar y con la máquina, comprobando las reglas en cada paso. */
public class Sim {
  static void ok(boolean c,String m){ if(!c) throw new AssertionError(m); }
  static int debates,nights,veto,chaos,special,inv,peek,kills,shuf; static Map<String,Integer> ends=new TreeMap<>();
  public static void main(String[] a) throws Exception {
    for(int mode=0;mode<2;mode++) for(int n=5;n<=10;n++) for(int s=0;s<Integer.getInteger("n",600);s++) one(n,s*31L+n+mode*7777,mode);
    System.out.println("finales "+ends+" veto "+veto+" caos "+chaos+" especial "+special+" investigar "+inv+" ver3 "+peek+" ejecuciones "+kills+"  barajadas "+shuf+" debates "+debates+" noches "+nights);
    directed();
    System.out.println("OK");
  }
  static void one(int n,long seed,int mode) throws Exception {
    Game g=new Game(); g.rnd=new Random(seed); Random r=new Random(seed*3);
    for(int i=0;i<n;i++) g.join("J"+i,mode==1);
    g.debate=new int[]{0,120,-1}[(int)(seed%3)]; g.ritual=seed%2==0; g.hitlerKnows=seed%5<2;
    g.start(); ok(g.night==(g.ritual&&mode==0),"noche");
    int h=0,f=0; for(Game.P p:g.players){ if(p.role.equals("hitler"))h++; if(p.role.equals("fascist"))f++; }
    ok(h==1 && f==(n<=6?1:n<=8?2:3),"roles");
    int steps=0;
    while(!g.phase.equals("over")){
      ok(++steps<5000,"bucle"); inv(g);
      String ph=g.phase; int fas=g.fas;
      if(ph.equals("debate")){ debates++; if(mode==1||r.nextBoolean()) g.goOn(); else for(Game.P p:new ArrayList<>(g.players)) if(!p.dead&&g.phase.equals("debate")) g.act(p,j("ready")); ok(!g.phase.equals("debate"),"debate atascado"); continue; }
      if(ph.equals("night")){ nights++; g.nextPresident(); continue; }
      if(mode==1){ ok(g.botStep(),"bot parado en "+ph); }
      else rand(g,r);
      if(ph.equals("veto")) veto++; if(ph.equals("special")) special++; if(ph.equals("investigate")) inv++; if(ph.equals("peek")) peek++; if(ph.equals("kill")) kills++;
      if(steps%40==0){ ByteArrayOutputStream b=new ByteArrayOutputStream(); ObjectOutputStream o=new ObjectOutputStream(b); o.writeObject(g); o.close(); g=(Game)new ObjectInputStream(new ByteArrayInputStream(b.toByteArray())).readObject(); }
    }
    for(String e:g.events){ if(e.contains("\"chaos\":true")) chaos++; if(e.contains("shuffle")) shuf++; }
    ends.merge((mode==1?"bot ":"azar ")+g.winner+" "+g.reason,1,Integer::sum);
    Game.P hit=null; for(Game.P p:g.players) if(p.role.equals("hitler")) hit=p;
    switch(g.reason){ case "policies": ok(g.winner.equals("L")?g.lib==5:g.fas==6,"fin leyes"); break; case "hitlerDead": ok(hit.dead&&g.winner.equals("L"),"fin"); break; case "hitlerChan": ok(g.fas>=3&&g.players.get(g.chan)==hit&&g.winner.equals("F"),"fin"); }
  }
  static void inv(Game g) throws Exception {
    // conservación de leyes
    String all=g.deck+g.discard+g.hand; int L=0,F=0; for(char c:all.toCharArray()) if(c=='L')L++; else F++;
    ok(L+g.lib==6 && F+g.fas==11,"leyes "+all+" "+g.lib+" "+g.fas);
    ok(g.tracker<3,"contador"); ok(g.hand.length()>0||g.deck.length()>=3,"mazo corto");
    if(g.pres>=0) ok(!g.players.get(g.pres).dead,"presidente muerto");
    for(Game.P p:g.players){ JSONObject v=g.view(p); JSONArray ps=v.getJSONArray("players");
      boolean mine=(g.phase.equals("presDiscard")||g.phase.equals("peek"))&&g.pres==g.idx(p)||g.phase.equals("chanEnact")&&g.chan==g.idx(p);
      ok(v.has("cards")==mine,"cartas filtradas");
      ok(!v.toString().contains(p.token),"token");
      for(int i=0;i<ps.length();i++){ JSONObject o=ps.getJSONObject(i); Game.P q=g.players.get(i); ok(!o.has("vote"),"voto filtrado");
        boolean early=g.night&&(g.phase.equals("roles")||g.phase.equals("night"));
        boolean see=p==q||!early&&(p.role.equals("fascist")&&!q.role.equals("liberal")||p.role.equals("hitler")&&g.hitlerKnows&&g.size<=6&&q.role.equals("fascist"));
        ok(!g.view(p,false).getJSONArray("players").getJSONObject(i).has("role")&&!g.view(p,false).getJSONObject("me").has("role"),"rol sin PIN");
        ok(o.has("role")==see,"rol filtrado"); } }
  }
  static JSONObject j(String a) throws Exception { return new JSONObject().put("a",a); }
  static void rand(Game g,Random r) throws Exception {
    // una jugada ilegal no debe cambiar nada
    Game.P x=g.players.get(r.nextInt(g.size)); int ver=g.version; String[] ks={"nominate","discard","enact","veto","vetoReply","done","target"};
    if(g.pres>=0 && g.idx(x)!=g.pres && g.idx(x)!=g.chan) try{ g.act(x,j(ks[r.nextInt(ks.length)]).put("id",g.players.get(0).id).put("i",0)); throw new AssertionError("ilegal aceptada"); }catch(Game.Err e){ ok(ver==g.version,"ilegal cambió"); }
    if(g.phase.equals("roles")){ for(Game.P p:g.players) g.act(p,j("ready")); return; }
    if(g.phase.equals("vote")){ for(Game.P p:new ArrayList<>(g.players)) if(!p.dead&&g.phase.equals("vote")) g.act(p,j("vote").put("ja",r.nextInt(100)<60)); return; }
    Game.P p=g.players.get(g.phase.equals("chanEnact")?g.chan:g.pres);
    switch(g.phase){
      case "nominate": { List<Game.P> e=new ArrayList<>(); for(Game.P q:g.players) if(g.eligible(q)) e.add(q); ok(!e.isEmpty(),"sin candidatos"); g.act(p,j("nominate").put("id",e.get(r.nextInt(e.size())).id)); break; }
      case "presDiscard": g.act(p,j("discard").put("i",r.nextInt(3))); break;
      case "chanEnact": if(g.fas>=5&&!g.vetoRefused&&r.nextInt(2)==0) g.act(p,j("veto")); else g.act(p,j("enact").put("i",r.nextInt(2))); break;
      case "veto": g.act(p,j("vetoReply").put("ok",r.nextBoolean())); break;
      case "peek": case "investigated": g.act(p,j("done")); break;
      default: { List<Game.P> e=new ArrayList<>(); for(Game.P q:g.players) if(q!=p&&!q.dead&&!(g.phase.equals("investigate")&&q.investigated)) e.add(q); g.act(p,j("target").put("id",e.get(r.nextInt(e.size())).id)); }
    }
  }
  static Game fresh(int n,String deck) throws Exception { Game g=new Game(); g.debate=0; g.ritual=false; g.rnd=new Random(1); for(int i=0;i<n;i++) g.join("J"+i,false); g.start(); g.deck=deck; g.seat=-1; String[] R={"liberal","liberal","liberal","fascist","hitler","liberal","fascist","liberal","fascist","liberal"}; for(int i=0;i<n;i++) g.players.get(i).role=R[i]; for(Game.P p:g.players) g.act(p,j("ready")); return g; }
  static void gov(Game g,int c,boolean ja) throws Exception { g.act(g.players.get(g.pres),j("nominate").put("id",g.players.get(c).id)); for(Game.P p:new ArrayList<>(g.players)) if(!p.dead&&g.phase.equals("vote")) g.act(p,j("vote").put("ja",ja)); }
  static void leg(Game g) throws Exception { g.act(g.players.get(g.pres),j("discard").put("i",0)); g.act(g.players.get(g.chan),j("enact").put("i",0)); }
  static void directed() throws Exception {
    // 7 jugadores: investigar -> elección especial -> vuelve al orden normal
    Game g=fresh(7,"FFFFFFFFFFFLLLLLL");
    gov(g,1,true); leg(g); ok(g.phase.equals("nominate")&&g.pres==1&&g.fas==1,"1ª ley sin poder");
    ok(!g.eligible(g.players.get(0))&&!g.eligible(g.players.get(1))&&g.eligible(g.players.get(2)),"límite de mandato");
    gov(g,2,true); leg(g); ok(g.phase.equals("investigate"),"2ª investiga"); g.act(g.players.get(1),j("target").put("id",g.players.get(4).id));
    ok(g.players.get(1).known.get(g.players.get(4).id).equals("F"),"afiliación"); g.act(g.players.get(1),j("done"));
    ok(g.pres==2,"pres 2"); gov(g,0,true); leg(g); ok(g.phase.equals("special"),"3ª especial"); g.act(g.players.get(2),j("target").put("id",g.players.get(6).id));
    ok(g.pres==6,"especial"); gov(g,1,false); ok(g.pres==3&&g.tracker==1,"tras la especial sigue quien iba después");
    // Hitler canciller con 3 leyes
    ok(g.fas==3,"3"); gov(g,4,true); ok(g.phase.equals("over")&&g.reason.equals("hitlerChan"),"hitler canciller");
    // caos: borra límites, sin poder, reinicia contador
    g=fresh(5,"FFFFFFFFFFFLLLLLL"); gov(g,1,true); leg(g); gov(g,2,false); gov(g,3,false); ok(g.tracker==2,"t2"); gov(g,0,false); ok(g.tracker==0&&g.fas==2&&g.phase.equals("nominate"),"caos"); ok(g.lastChan==null&&g.lastPres==null,"límites borrados");
    // 5 vivos: el último presidente sí puede ser canciller
    g=fresh(5,"FFFFFFFFFFFLLLLLL"); gov(g,1,true); leg(g); ok(g.eligible(g.players.get(0)),"5 jugadores");
    // el contador NO se borra al elegir gobierno, solo al aprobar ley; veto con contador 2 -> caos
    g=fresh(5,"FFFFFFFFFFFLLLLLL"); g.fas=5; g.deck="FFFFFFLLLLLL"; gov(g,1,false); gov(g,2,false); ok(g.tracker==2,"t"); gov(g,3,true); ok(g.tracker==2&&g.phase.equals("presDiscard"),"contador tras elección");
    g.act(g.players.get(g.pres),j("discard").put("i",0)); g.act(g.players.get(g.chan),j("veto")); g.act(g.players.get(g.pres),j("vetoReply").put("ok",false));
    try{ g.act(g.players.get(g.chan),j("veto")); throw new AssertionError("segundo veto"); }catch(Game.Err e){}
    g.vetoRefused=false; g.act(g.players.get(g.chan),j("veto")); g.deck="L"+g.deck; g.act(g.players.get(g.pres),j("vetoReply").put("ok",true)); ok(g.lib==1&&g.tracker==0&&g.phase.equals("nominate"),"veto->caos");
    // empate = rechazado
    g=fresh(6,"FFFFFFFFFFFLLLLLL"); g.act(g.players.get(0),j("nominate").put("id",g.players.get(1).id)); for(int i=0;i<6;i++) g.act(g.players.get(i),j("vote").put("ja",i<3)); ok(g.tracker==1,"empate");
    // toque tardío
    try{ g.act(g.players.get(1),j("nominate").put("id",g.players.get(2).id).put("turn",g.turn-1)); throw new AssertionError("tardío"); }catch(Game.Err e){}
  }
}
