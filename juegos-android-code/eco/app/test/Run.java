package app.fan.eco;
import java.io.*;
/** Servidor para las pruebas: java app.fan.eco.Run puerto */
public class Run { public static void main(String[] a) throws Exception {
  final File root=new File("assets/web");
  Server s=new Server(new Server.Files(){ public InputStream open(String p) throws IOException { return new FileInputStream(new File(root,p)); }}, new File("build/save"+a[0]+".bin"), "KEY");
  s.testIp="192.168.100.123"; s.start(Integer.parseInt(a[0])); System.out.println("puerto "+s.port+" "+s.urls()+" "+Server.discover(700)); Thread.sleep(600000);
}}
