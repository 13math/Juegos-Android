package app.fan.topera;
import java.io.*;
import java.util.*;
/** Servidor para las pruebas. Si aparece build/fin<puerto>, deja la partida a una jugada del final: «ganar» (falta un túnel) o «cartas» (una carta por persona y sin mazo). */
public class Run { public static void main(String[] a) throws Exception {
  File save=new File("build/save"+a[1]+".bin"); final File root=new File("assets/web");
  Server s=new Server(new Server.Files(){ public InputStream open(String p) throws IOException { return new FileInputStream(new File(root,p)); }}, save, "KEY");
  if(a[0].equals("local")) s.game.local=true;
  if(a[0].equals("resume")){ Game g=Server.load(save); if(g==null){System.out.println("nada"); System.exit(2);} s.game=g; }
  s.testIp="192.168.1.23"; s.start(Integer.parseInt(a[1])); System.out.println("puerto "+s.port+" "+s.urls()+" "+Server.discover(700));
  File f=new File("build/fin"+a[1]);
  while(true){ Thread.sleep(50); if(!f.exists()||f.length()==0) continue; Scanner c=new Scanner(f); String w=c.next(); c.close(); f.delete();
    synchronized(s.game){ Game g=s.game; for(String[] x:g.cell) Arrays.fill(x,null); g.deck.clear(); for(Game.P p:g.players){ p.busy=false; p.hand.clear(); p.hand.add("I"); }
      if(w.equals("ganar")){ for(int r=1;r<g.ROWS-1;r++) g.cell[r][g.TANK]="X"; for(int i=0;i<3;i++){ g.good[i]=i>0; g.found[i]=i==1; } g.cell[g.ROWS-1][g.TANK+1]=null; }
      g.turn++; g.touch(); g.notifyAll(); } }
}}
