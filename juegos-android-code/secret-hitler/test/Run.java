package app.fan.secrethitler;
import java.io.*;
public class Run { public static void main(String[] a) throws Exception {
  File save=new File("build/save.bin"); final File root=new File("assets/web");
  Server s=new Server(new Server.Files(){ public InputStream open(String p) throws IOException { return new FileInputStream(new File(root,p)); }}, save, "KEY");
  if(a.length>1){ Game g=Server.load(save); if(g==null){System.out.println("nada que reanudar"); System.exit(2);} s.game=g; }
  if(a.length>0&&System.getProperty("local")!=null) s.game.local=true;
  if(!a[0].equals("normal")){ s.botDelay=5; s.eventDelay=5; }
  s.testIp="192.168.1.23"; s.start(Server.PORT); System.out.println("puerto "+s.port+" "+s.urls()+" "+Server.discover(700)); 
  if(a[0].equals("veto")) while(true){ synchronized(s.game){ if(s.game.phase.equals("nominate")){ s.game.fas=5; s.game.touch(); break; } } Thread.sleep(20); }
  Thread.sleep(100000000L);
}}
