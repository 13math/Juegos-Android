package app.fan.borron;
import java.io.*;
public class Run { public static void main(String[] a) throws Exception {
  File save=new File("build/save"+a[1]+".bin"); final File root=new File("assets/web");
  Server s=new Server(new Server.Files(){ public InputStream open(String p) throws IOException { return new FileInputStream(new File(root,p)); }}, save, "KEY");
  if(a[0].equals("local")) s.game.local=true;
  if(a[0].equals("resume")){ Game g=Server.load(save); if(g==null){System.out.println("nada"); System.exit(2);} s.game=g; }
  s.testIp="192.168.1.23"; s.start(Integer.parseInt(a[1])); System.out.println("puerto "+s.port+" "+s.urls()+" "+Server.discover(700));
  Thread.sleep(100000000L);
}}
