package app.fan.caradura;
import java.io.*;
/** Servidor para las pruebas. Si aparece el fichero build/tiempo<puerto>, se acaba el tiempo para responder. */
public class Run { public static void main(String[] a) throws Exception {
  File save=new File("build/save"+a[1]+".bin"), up=new File("build/tiempo"+a[1]); final File root=new File("assets/web");
  Server s=new Server(new Server.Files(){ public InputStream open(String p) throws IOException { return new FileInputStream(new File(root,p)); }}, save, "KEY");
  if(a[0].equals("local")) s.game.local=true;
  if(a[0].equals("resume")){ Game g=Server.load(save); if(g==null){System.out.println("nada"); System.exit(2);} s.game=g; }
  s.testIp="192.168.1.23"; s.start(Integer.parseInt(a[1])); System.out.println("puerto "+s.port+" "+s.urls()+" "+Server.discover(700));
  while(true){ Thread.sleep(100); if(up.delete()) synchronized(s.game){ s.game.left=0; } }
}}
