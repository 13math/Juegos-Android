// Genera un museo a partir de una semilla y calcula el mínimo exacto de ladrones (sin contar con rescates ni con soltar cosas).
// La app lo usa compilado a WebAssembly (función museo). En el ordenador: genera semilla banderas(0-127) [n: cuántas semillas] | genera semilla banderas coteja
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <unordered_set>
#include <algorithm>
#include <chrono>
#include <string>
using namespace std;typedef unsigned char u8;
const int W=6,H=8,Z=48,DXY[4]={-W,1,W,-1};enum{SAL=1,ESC=2,ACT=4,ALA=8,CAM=16,RES=32,GIR=64};
unsigned sd;double rnd(){sd=sd*1664525u+1013904223u;unsigned z=sd;z^=z>>15;z*=0x2c1b3c6du;z^=z>>12;return z/4294967296.0;}
int ri(int a,int b){return a+int(rnd()*(b-a+1));}
struct M{int T,S,fl;u8 R[Z],D[Z];struct Bo{int c,k,t;};vector<Bo>B;vector<pair<int,int>>L,X;struct Ca{int c,f,g,i;int mira(int t)const{return((t+i)/2)%2?g:f;}};vector<Ca>K; // una cámara que gira mira dos pasos hacia f y dos hacia g
 struct Gu{vector<int>p;int i;};vector<Gu>G;vector<int>E,C,Ht;bool al;int J;
 u8 bd[Z][4],d[Z][Z];bool esc[Z],sal[Z],term[Z];int nk[4];
 void prep(){for(int c=0;c<Z;c++)for(int k=0;k<4;k++){int x=c%W,y=c/W;bool f=k==0?y==0:k==1?x==W-1:k==2?y==H-1:x==0;bd[c][k]=f?1:k==1?R[c]:k==3?R[c-1]:k==2?D[c]:D[c-W];}
  memset(d,99,sizeof d);for(int a=0;a<Z;a++){vector<int>q{a};d[a][a]=0;for(size_t i=0;i<q.size();i++)for(int k=0;k<4;k++)if(bd[q[i]][k]!=1){int n=q[i]+DXY[k];if(d[a][n]>98){d[a][n]=d[a][q[i]]+1;q.push_back(n);}}}
  memset(esc,0,Z);memset(sal,0,Z);memset(term,0,Z);for(int c:E)esc[c]=1;for(auto&x:X)sal[x.first]=1;for(int c:Ht)term[c]=1;memset(nk,0,sizeof nk);for(auto&b:B)nk[b.k]++;}};
struct St{u8 c[3],pr,pal,cam;signed char lq[4];u8 lc[4],ls;signed char cq[2];u8 cc[2],gc[2],gf[2],gm[2],go[2],gp[2],ga[2],sl[4],sc[2],pad;}; // sl, sc: quién soltó cada pieza o cebo, mientras siga encima
struct Hs{size_t operator()(const St&s)const{const u8*p=(const u8*)&s;unsigned long long h=1469598103934665603ull;for(size_t i=0;i<sizeof s;i++){h^=p[i];h*=1099511628211ull;}return h^(h>>29);}};
struct Eq{bool operator()(const St&a,const St&b)const{return!memcmp(&a,&b,sizeof a);}};
inline bool pas(const M&m,int c,int d,int ab){int b=m.bd[c][d];return b==0||(b>1&&(ab>>(b-2)&1));}
void gua(const M::Gu&g,int t,int&c,int&f){int n=g.p.size(),L=2*(n-1);auto k=[&](int i){i%=L;return i<n?i:L-i;};int a=g.p[k(g.i+t)],b=g.p[k(g.i+t+1)],e=b-a;c=a;f=e==1?1:e==-1?3:e==W?2:0;}
int abi(const M&m,const St&s,int N){int n[4]={0,0,0,0};for(size_t i=0;i<m.B.size();i++){auto&b=m.B[i];bool o=0;if(b.t)o=s.pal>>i&1;else for(int j=0;j<N;j++)if(!(s.pr>>j&1)&&s.c[j]==b.c)o=1;n[b.k]+=o;}int ab=0;for(int k=0;k<4;k++)if(m.nk[k]&&n[k]==m.nk[k])ab|=1<<k;return ab;}
int hac(const M&m,int c,int o,int f){if(c==o)return f;for(int k=0;k<4;k++)if(m.bd[c][k]!=1&&m.d[o][c+DXY[k]]<m.d[o][c])return k;return f;}
St ini(const M&m){St s;memset(&s,0,sizeof s);for(int i=0;i<3;i++)s.c[i]=m.S;for(int i=0;i<4;i++)s.lq[i]=-2;for(size_t i=0;i<m.L.size();i++){s.lq[i]=-1;s.lc[i]=m.L[i].first;s.ls|=1<<i;}for(int i=0;i<2;i++)s.cq[i]=-3;for(size_t i=0;i<m.C.size();i++){s.cq[i]=-1;s.cc[i]=m.C[i];}
 for(size_t j=0;j<m.G.size();j++){int c,f;gua(m.G[j],0,c,f);s.gc[j]=c;s.gf[j]=f;s.go[j]=255;}return s;}
void enronda(const M&m,St&s,int j,int k){int L=2*((int)m.G[j].p.size()-1);s.gm[j]=0;s.go[j]=255;s.gp[j]=((k-m.G[j].i)%L+L)%L;int c,f;gua(m.G[j],s.gp[j],c,f);s.gf[j]=f;}
void ronda(const M&m,St&s,int j){auto&p=m.G[j].p;int b=0;for(size_t k=1;k<p.size();k++)if(m.d[p[k]][s.gc[j]]<m.d[p[b]][s.gc[j]])b=k;if(p[b]==s.gc[j])enronda(m,s,j,b);else{s.gm[j]=5;s.go[j]=b;s.gf[j]=hac(m,s.gc[j],p[b],s.gf[j]);}}
void rescata(const M&m,St&s,int N,int c,int ab){if(m.J<0)return;bool cerca=c==m.J;for(int d=0;d<4;d++)if(pas(m,c,d,ab)&&c+DXY[d]==m.J)cerca=1;if(!cerca)return;
 int l=0;for(int i=0;i<N;i++)if((s.pr>>i&1)&&s.c[i]==m.J){bool lleva=0;for(size_t k=0;k<m.G.size();k++)lleva|=s.gm[k]==3&&s.go[k]==i;if(!lleva)l|=1<<i;}
 if(!l)return;s.pr&=~l;for(size_t j=0;j<m.G.size();j++)if(s.gm[j]==4){s.gm[j]=6;s.go[j]=3;}}
void paso(const M&m,St&s,int N,const int*mv,int t,int ab){
 int ng=m.G.size();unsigned libres=~s.pr; // quien sale de la garita en este paso no se mueve hasta el siguiente
 for(int i=0;i<N;i++){int d=mv[i];if(!(libres>>i&1)||d==4)continue;if(d==5){if(m.term[s.c[i]])s.cam=5;rescata(m,s,N,s.c[i],ab);continue;}
  if(d==6){for(int k=0;k<4;k++)if(s.lq[k]==i){s.lq[k]=-1;s.lc[k]=s.c[i];s.sl[k]=i+1;}continue;}if(d==7){for(int k=0;k<2;k++)if(s.cq[k]==i){s.cq[k]=-1;s.cc[k]=s.c[i];s.sc[k]=i+1;}continue;}
  if(pas(m,s.c[i],d,ab))s.c[i]+=DXY[d];}
 for(int j=0;j<ng;j++){u8&g=s.gm[j],&o=s.go[j];if(g==0){if(s.ga[j])s.ga[j]--;int L=2*((int)m.G[j].p.size()-1);s.gp[j]=(s.gp[j]+1)%L;int c,f;gua(m.G[j],s.gp[j],c,f);s.gc[j]=c;s.gf[j]=f;}
  else if(g==1){if(s.gc[j]==o)s.gf[j]=(s.gf[j]+1)%4;else{s.gc[j]+=DXY[s.gf[j]];s.gf[j]=hac(m,s.gc[j],o,s.gf[j]);}}
  else if(g==3){if(s.gc[j]!=m.J)s.gc[j]+=DXY[hac(m,s.gc[j],m.J,0)];s.c[o]=s.gc[j];s.gf[j]=hac(m,s.gc[j],m.J,s.gf[j]);if(s.gc[j]==m.J){g=4;o=0;}}
  else if(g==4){s.ga[j]=2*((int)m.G[j].p.size()-1)+1;ronda(m,s,j);} // tras encerrarlo, una ronda entera de alerta
  else if(g==6){if(--o==0)ronda(m,s,j);}
  else if(g==5){s.gc[j]+=DXY[s.gf[j]];int k=o,c=m.G[j].p[k];if(s.gc[j]==c)enronda(m,s,j,k);else s.gf[j]=hac(m,s.gc[j],c,s.gf[j]);}}
 auto quien=[&](int c){for(int i=0;i<N;i++)if(!(s.pr>>i&1)&&s.c[i]==c)return i;return-1;};
 for(size_t i=0;i<m.B.size();i++)if(m.B[i].t&&quien(m.B[i].c)>=0)s.pal|=1<<i;
 ab=abi(m,s,N);
 auto avisa=[&](int c){int b=-1,bd=99;for(int j=0;j<ng;j++)if((s.gm[j]<2||s.gm[j]==5)&&m.d[c][s.gc[j]]<bd){bd=m.d[c][s.gc[j]];b=j;}if(b>=0){s.gm[b]=1;s.gp[b]=s.ga[b]=0;s.go[b]=c;s.gf[b]=hac(m,s.gc[b],c,s.gf[b]);}};
 // lo que un guardia encuentra por el suelo vuelve a su sitio, y quien suelta algo no lo recoge hasta que se aparte
 auto halla=[&](int c){for(int j=0;j<ng;j++)if((s.gm[j]<2||s.gm[j]==5)&&s.gc[j]==c)return true;return false;};
 auto coge=[&](int c,u8&de){if(de&&((s.pr>>(de-1)&1)||s.c[de-1]!=c))de=0;for(int i=0;i<N;i++)if(!(s.pr>>i&1)&&s.c[i]==c&&i+1!=de){de=0;return i;}return-1;};
 for(size_t k=0;k<m.C.size();k++)if(s.cq[k]==-1&&s.cc[k]!=m.C[k]&&halla(s.cc[k])){s.cc[k]=m.C[k];s.sc[k]=0;}
 for(size_t k=0;k<m.L.size();k++)if(s.lq[k]==-1&&s.lc[k]!=m.L[k].first&&halla(s.lc[k])){s.lc[k]=m.L[k].first;s.sl[k]=0;s.ls|=1<<k;}
 for(size_t k=0;k<m.C.size();k++)if(s.cq[k]==-1){int i=coge(s.cc[k],s.sc[k]);if(i>=0)s.cq[k]=i;}
 for(size_t k=0;k<m.L.size();k++)if(s.lq[k]==-1){int i=coge(s.lc[k],s.sl[k]);if(i<0)continue;s.lq[k]=i;if(s.ls>>k&1){s.ls&=~(1<<k);if(m.al){bool u=0;for(size_t x=0;x<m.C.size()&&!u;x++)if(s.cq[x]>=0&&s.c[(int)s.cq[x]]==s.lc[k]){s.cq[x]=-3;s.cc[x]=0;u=1;}if(!u)avisa(s.lc[k]);}}}
 for(size_t k=0;k<m.L.size();k++)if(s.lq[k]>=0&&m.sal[s.c[(int)s.lq[k]]]){s.lq[k]=-2;}
 if(!s.cam)for(auto&k:m.K){int c=k.c,f=k.mira(t);for(int i=0;;i++){if(quien(c)>=0&&!m.esc[c]){avisa(c);break;}if(i==3||!pas(m,c,f,ab))break;c+=DXY[f];}}
 if(s.cam)s.cam--;
 auto suelta=[&](int i,int c){s.pr|=1<<i;for(int k=0;k<4;k++)if(s.lq[k]==i){s.lq[k]=-1;s.lc[k]=c;}for(int k=0;k<2;k++)if(s.cq[k]==i){s.cq[k]=-1;s.cc[k]=c;}};
 for(int j=0;j<ng;j++){
  if(s.gm[j]>1&&s.gm[j]!=5)continue;int c=s.gc[j],f=s.gf[j];for(int n=0;;n++){int i=m.esc[c]?-1:quien(c);if(i>=0){suelta(i,c);s.gp[j]=s.ga[j]=0;if(m.J<0){s.gm[j]=2;s.go[j]=0;}else{s.gm[j]=3;s.go[j]=i;if(s.gc[j]==m.J){s.gm[j]=4;s.go[j]=0;s.c[i]=m.J;}}break;}if(n==(s.ga[j]?3:2)||!pas(m,c,f,ab))break;c+=DXY[f];}}
 for(int k=0;k<4;k++){if(s.lq[k]>=0)s.lc[k]=s.c[(int)s.lq[k]];else if(s.lq[k]==-2)s.lc[k]=0;}for(int k=0;k<2;k++)if(s.cq[k]>=0)s.cc[k]=s.c[(int)s.cq[k]];
}
bool listo(const M&m,const St&s,int t){if(m.fl&SAL){for(size_t k=0;k<m.L.size();k++)if(s.lq[k]!=-2)return 0;return 1;}for(size_t k=0;k<m.L.size();k++)if(s.lq[k]<0)return 0;return 1;}
int cota(const M&m,const St&s,int N){ // pasos que faltan como poco; 99 imposible
 int r=0;for(size_t k=0;k<m.L.size();k++){int q=s.lq[k],b=99;if(q==-2)continue;auto sale=[&](int c){int z=99;for(auto&x:m.X)z=min(z,(int)m.d[c][x.first]);return m.X.empty()?0:z;};
  if(q>=0)b=sale(s.c[q]);else for(int i=0;i<N;i++)if(!(s.pr>>i&1))b=min(b,m.d[s.lc[k]][s.c[i]]+sale(s.lc[k]));r=max(r,b);}return r;}
struct No{St s;int pa;short a;};
// 1 resuelto, 0 imposible (búsqueda completa), -1 se pasó del límite. haz>0: búsqueda parcial que solo sirve para encontrar
int resuelve(const M&m,int N,size_t tope,int haz,vector<vector<int>>*sol,bool sab=true,bool ceb=true){
 M const&q=m;vector<vector<No>>cp(1);St s0=ini(m);if(!ceb)s0.cq[0]=s0.cq[1]=-3;cp[0].push_back({s0,-1,0});size_t tot=0;int A=1;for(int i=0;i<N;i++)A*=6;
 for(int t=1;t<=m.T;t++){vector<No>nx;unordered_set<St,Hs,Eq>vi;auto&ca=cp.back();
  for(size_t e=0;e<ca.size();e++){const St&s=ca[e].s;int ab=abi(m,s,N);int op[3][6],no[3]={1,1,1};for(int i=0;i<3;i++)op[i][0]=4;
   for(int i=0;i<N;i++)if(!(s.pr>>i&1)){for(int d=0;d<4;d++)if(pas(m,s.c[i],d,ab))op[i][no[i]++]=d;if(sab&&m.term[s.c[i]])op[i][no[i]++]=5;}
   for(int a=0;a<no[0];a++)for(int b=0;b<no[1];b++)for(int c=0;c<no[2];c++){int mv[3]={op[0][a],op[1][b],op[2][c]};St n=s;paso(q,n,N,mv,t,ab);if(cota(m,n,N)>m.T-t)continue;
    if(!vi.insert(n).second)continue;nx.push_back({n,(int)e,(short)(mv[0]+6*mv[1]+36*mv[2])});
    if(listo(m,n,t)){if(sol){sol->assign(N,{});No x=nx.back();for(int u=t;u>0;u--){int k=x.a;for(int i=0;i<N;i++){(*sol)[i].insert((*sol)[i].begin(),k%6);k/=6;}x=cp[u-1][x.pa];}}return 1;}
    if(!haz&&tot+nx.size()>tope)return-1;}}
  tot+=nx.size();if(nx.empty())return 0;
  if(haz&&(int)nx.size()>haz){vector<pair<int,int>>o;for(size_t i=0;i<nx.size();i++){auto&s=nx[i].s;int v=0;for(size_t k=0;k<m.L.size();k++){int q=s.lq[k];if(q==-2)v-=9;else if(q>=0)v+=-5+(m.X.empty()?0:m.d[s.c[q]][m.X[0].first]/2);else{int b=30;for(int j=0;j<N;j++)if(!(s.pr>>j&1))b=min(b,(int)m.d[s.lc[k]][s.c[j]]);v+=b;}}v-=2*__builtin_popcount(s.pal);v+=4*__builtin_popcount(s.pr);v-=3*__builtin_popcount(abi(m,s,N));o.push_back({v*8+ri(0,40),(int)i});}
   sort(o.begin(),o.end());vector<No>y;for(int i=0;i<haz;i++)y.push_back(nx[o[i].second]);nx.swap(y);}
  cp.push_back(move(nx));}
 return 0;}
bool crea(M&m,int fl,int par){m=M();m.fl=fl;m.T=fl&SAL?14:10;memset(m.R,0,Z);memset(m.D,0,Z);m.S=W*(H-1)+ri(2,3);m.al=fl&ALA;
 int tipos[4],nd=0,mx=par==1?(fl&ACT?2:0):(fl&ACT?4:ri(1,3));for(int k=0;k<4;k++)tipos[k]=par==1?1:fl&ACT?(k==0?ri(1,2):ri(0,2)):0; // 0 placa, 1 palanca, 2 doble placa
 int nc=fl&ACT?4:2;struct F{static void corta(M&m,int x,int y,int w,int h,int&nd,int mx,int nc){if(w*h<=6||(w<4&&h<4))return;bool v=w>=4&&(h<4||rnd()<double(w)/(w+h));int n=v?h:w,k=ri(2,(v?w:h)-2);vector<int>g{ri(0,n-1)};if(n>3&&rnd()<.5)g.push_back(ri(0,n-1));u8*P=v?m.R:m.D;auto at=[&](int i)->u8&{return v?P[(y+i)*W+x+k-1]:P[(y+k-1)*W+x+i];};for(int i=0;i<n;i++)at(i)=1;bool p=rnd()<.6&&nd<mx;if(p)g.resize(1);for(int i:g)at(i)=p?2+(nd++%nc):0;
  if(v){corta(m,x,y,k,h,nd,mx,nc);corta(m,x+k,y,w-k,h,nd,mx,nc);}else{corta(m,x,y,w,k,nd,mx,nc);corta(m,x,y+k,w,h-k,nd,mx,nc);}}};
 F::corta(m,0,0,W,H,nd,mx,nc);if(par>1&&!nd)return 0;if(par==1&&(fl&ACT)&&!nd)return 0;
 bool us[Z]={0};us[m.S]=1;auto lib=[&]{int c;do c=ri(0,Z-1);while(us[c]);us[c]=1;return c;};
 for(int k=0;k<min(nd,nc);k++)for(int i=0;i<(tipos[k]==2?2:1);i++)m.B.push_back({lib(),k,tipos[k]==1});
 if(fl&SAL){m.X.push_back({m.S,2});for(int i=0;i<50&&m.X.size()<2;i++){int c=ri(0,Z-1),d=c%W==0?3:c%W==W-1?1:c<W?0:-1;if(d<0||us[c]||c/W>5)continue;us[c]=1;m.X.push_back({c,d});}}
 m.prep();
 // ninguna sala con el activador inaccesible: todo debe poder alcanzarse abriendo puertas en algún orden
 int ab=0;bool al[Z];for(int r=0;r<6;r++){memset(al,0,Z);vector<int>q{m.S};al[m.S]=1;for(size_t i=0;i<q.size();i++)for(int k=0;k<4;k++)if(pas(m,q[i],k,ab)){int n=q[i]+DXY[k];if(!al[n]){al[n]=1;q.push_back(n);}}
  if(!r&&nd){int f=0;for(int c=0;c<Z;c++)f+=!al[c];if(f<4)return 0;}
  int a2=0;for(int k=0;k<4;k++){bool o=m.nk[k]>0;for(auto&b:m.B)if(b.k==k&&!al[b.c])o=0;if(o)a2|=1<<k;}ab=a2;}
 for(int c=0;c<Z;c++)if(!al[c])return 0;
 bool cer[Z];{memset(al,0,Z);vector<int>q{m.S};al[m.S]=1;for(size_t i=0;i<q.size();i++)for(int k=0;k<4;k++)if(pas(m,q[i],k,0)){int n=q[i]+DXY[k];if(!al[n]){al[n]=1;q.push_back(n);}}for(int c=0;c<Z;c++)cer[c]=!al[c];}
 int nl=fl&SAL?3:4,lim=fl&SAL?8:10;static const int V3[3]={5,3,1},V4[4]={5,3,2,1};
 for(int i=0;i<nl;i++){int c=-1;for(int n=0;n<80;n++){int x=ri(0,Z-1);if(us[x]||m.d[m.S][x]<3||m.d[m.S][x]>lim)continue;if(nd&&i<2&&!cer[x])continue;c=x;break;}if(c<0)return 0;us[c]=1;m.L.push_back({c,nl==3?V3[i]:V4[i]});}
 // cada zona que solo se abre con puerta contiene algo útil
 {bool v[Z]={0};for(int a=0;a<Z;a++)if(cer[a]&&!v[a]){vector<int>q{a};v[a]=1;bool u=us[a];for(size_t i=0;i<q.size();i++)for(int k=0;k<4;k++)if(pas(m,q[i],k,0)){int n=q[i]+DXY[k];if(!v[n]){v[n]=1;u|=us[n];q.push_back(n);}}if(!u)return 0;}}
 int ng=ri(1,2);bool vis[Z]={0};for(int n=0;n<60&&(int)m.G.size()<ng;n++){int c=ri(0,Z-1),d=ri(1,2);vector<int>p{c};while(p.size()<5&&m.bd[c][d]==0){c+=DXY[d];p.push_back(c);}if(p.size()<3)continue;bool mal=0;for(int x:p){mal|=x==m.S;for(auto&g:m.G)for(int y:g.p)mal|=x==y;}if(mal)continue;M::Gu g{p,ri(0,2*(int)p.size()-3)};int gc,gf;gua(g,0,gc,gf);for(int i=0;i<3;i++){mal|=gc==m.S;if(!pas(m,gc,gf,15))break;gc+=DXY[gf];}if(mal)continue;m.G.push_back(g);for(int x:p)vis[x]=1;}
 if((int)m.G.size()<ng)return 0;
 if(fl&CAM){int nk=ri(1,2);for(int n=0;n<200&&(int)m.K.size()<nk;n++){int c=ri(0,Z-1),f=ri(0,3);if(us[c]||m.bd[c][(f+2)%4]!=1)continue;vector<int>v{c};int x=c;for(int i=0;i<3&&pas(m,x,f,0);i++){x+=DXY[f];v.push_back(x);}if(v.size()<3)continue;bool mal=0,ut=0;for(int y:v){mal|=y==m.S;for(auto&l:m.L)ut|=l.first==y;for(int k=0;k<4;k++)ut|=m.bd[y][k]>1;for(auto&k:m.K)mal|=k.c==y;}if(mal||(!ut&&n<150))continue;
   M::Ca q{c,f,f,0};if((fl&GIR)&&(m.K.empty()||rnd()<.5)){int g=(f+(rnd()<.5?1:3))%4;vector<int>w;for(int i=0,x=c;i<3&&pas(m,x,g,0);i++){x+=DXY[g];w.push_back(x);}for(int y:w)mal|=y==m.S;if(w.size()<2||mal)continue;q.g=g;q.i=ri(0,3);v.insert(v.end(),w.begin(),w.end());}
   m.K.push_back(q);us[c]=1;for(int y:v)vis[y]=1;}if(m.K.empty())return 0;m.Ht.push_back(lib());}
 if(fl&ALA){ // cada cebo tiene que servir: se llega sin abrir puertas y sobran dos pasos para llevarlo a alguna pieza y salir
  int d0[Z];fill(d0,d0+Z,99);vector<int>q{m.S};d0[m.S]=0;for(size_t i=0;i<q.size();i++)for(int k=0;k<4;k++)if(pas(m,q[i],k,0)){int n=q[i]+DXY[k];if(d0[n]>98){d0[n]=d0[q[i]]+1;q.push_back(n);}}
  auto sirve=[&](int c){for(auto&l:m.L){int s=m.X.empty()?0:99;for(auto&x:m.X)s=min(s,(int)m.d[l.first][x.first]);if(d0[c]+m.d[c][l.first]+s+2<=m.T)return true;}return false;};
  vector<int>v,w;for(int c=0;c<Z;c++)if(!us[c]&&sirve(c))v.push_back(c);int n=ri(1,2);
  // en Difícil, a veces, uno de los dos está demasiado lejos y solo sirve para tentar
  if((fl|SAL)==127&&rnd()<.4){for(int c=0;c<Z;c++)if(!us[c]&&!sirve(c)&&d0[c]<=m.T-2)w.push_back(c);if(w.size())n=1;}if((int)v.size()<n)return 0;for(int i=0;i<n;i++){int k=ri(0,(int)v.size()-1);us[v[k]]=1;m.C.push_back(v[k]);v.erase(v.begin()+k);}if(w.size()){int c=w[ri(0,(int)w.size()-1)];us[c]=1;m.C.push_back(c);}}
 if(fl&ESC){int n=ri(2,3);for(int k=0;k<200&&(int)m.E.size()<n;k++){int c=ri(0,Z-1);bool g0=0;for(auto&g:m.G){int gc,gf;gua(g,0,gc,gf);g0|=gc==c;}if(us[c]||g0||(!vis[c]&&k<120&&m.E.size()<2))continue;us[c]=1;m.E.push_back(c);}} // ninguna planta donde empieza un guardia
 m.J=-1;if(fl&RES){for(int k=0;k<200&&m.J<0;k++){int c=ri(0,Z-1),n=0;for(int d=0;d<4;d++)n+=m.bd[c][d]==1;if(us[c]||n<2||m.d[m.S][c]<4||cer[c])continue;bool mal=0;for(auto&g:m.G)for(int x:g.p)mal|=x==c;if(mal)continue;m.J=c;us[c]=1;}if(m.J<0)return 0;}
 m.prep();return 1;}
string js(const M&m,int par,const vector<vector<int>>&sol){string o="{";auto n=[](int x){return to_string(x);};auto arr=[&](const char*k,auto&v,auto f){o+=string("\"")+k+"\":[";for(size_t i=0;i<v.size();i++)o+=(i?",":"")+f(v[i]);o+="],";};
 o+="\"T\":"+n(m.T)+",\"S\":"+n(m.S)+",\"fl\":"+n(m.fl)+",\"al\":"+n(m.al)+",\"par\":"+n(par)+",\"J\":"+n(m.J)+",";vector<int>r(m.R,m.R+Z),d(m.D,m.D+Z);arr("R",r,n);arr("D",d,n);
 arr("B",m.B,[&](const M::Bo&b){return"{\"c\":"+n(b.c)+",\"k\":"+n(b.k)+",\"t\":"+n(b.t)+"}";});arr("L",m.L,[&](const pair<int,int>&b){return"{\"c\":"+n(b.first)+",\"v\":"+n(b.second)+"}";});arr("X",m.X,[&](const pair<int,int>&b){return"{\"c\":"+n(b.first)+",\"d\":"+n(b.second)+"}";});arr("K",m.K,[&](const M::Ca&b){return"{\"c\":"+n(b.c)+",\"f\":"+n(b.f)+(b.g!=b.f?",\"g\":"+n(b.g)+",\"i\":"+n(b.i):"")+"}";});
 arr("G",m.G,[&](const M::Gu&g){string s="{\"p\":[";for(size_t i=0;i<g.p.size();i++)s+=(i?",":"")+n(g.p[i]);return s+"],\"i\":"+n(g.i)+"}";});arr("E",m.E,n);arr("C",m.C,n);arr("H",m.Ht,n);arr("sol",sol,[&](const vector<int>&v){string s="[";for(size_t i=0;i<v.size();i++)s+=(i?",":"")+n(v[i]);return s+"]";});o.pop_back();return o+"}";}
// orden en que cada ladrón ya puede hacer su camino con los que entraron antes
bool enOrden(const M&m,vector<vector<int>>&sol){int N=sol.size();for(auto&v:sol)v.resize(m.T,4);auto ruta=[&](const vector<int>&o,int i,bool*ok){string r;bool ya=0;St s=ini(m);for(int t=1;t<=m.T;t++){int mv[3];for(size_t j=0;j<o.size();j++)mv[j]=sol[o[j]][t-1];paso(m,s,o.size(),mv,t,abi(m,s,o.size()));r+=char('0'+s.c[i]);r+=s.pr>>i&1?'!':'.';ya|=listo(m,s,t);}if(ok)*ok=ya;return r;};
 vector<int>o(N);for(int i=0;i<N;i++)o[i]=i;vector<string>meta;for(int i=0;i<N;i++)meta.push_back(ruta(o,i,0));
 do{bool ok=1,g=0;for(int k=0;k<N&&ok;k++){vector<int>q(o.begin(),o.begin()+k+1);ok=ruta(q,k,&g)==meta[o[k]];}if(ok&&g){vector<vector<int>>r;for(int i:o)r.push_back(sol[i]);sol=r;return 1;}}while(next_permutation(o.begin(),o.end()));return 0;}
// misma semilla, mismo museo en cualquier móvil: aquí no entra el reloj ni nada del aparato
string hazlo(unsigned semilla,int fl,bool varios){sd=semilla*2654435761u^(fl*7919u+varios*104729u);for(int i=0;i<4;i++)rnd();double x=rnd();int par=varios?(x<.82?2:3):x<.45?1:x<.88?2:3;
 for(int n=0,caros=0;;n++){if(par==3&&(n>4000||caros>10))par=2;M m;if(!crea(m,fl,par))continue;vector<vector<int>>sol;const size_t TP=250000;int r1=resuelve(m,1,TP,0,par==1?&sol:0);
  if(par==1){if(r1!=1||(int)sol[0].size()<m.T-(m.fl&SAL?4:3))continue;}
  else{if(r1!=0)continue;int r2=resuelve(m,2,TP,0,&sol);if(par==3&&r2<=0)caros++;if(r2!=(par==2))continue;if(par==3&&resuelve(m,3,0,6000,&sol)!=1)continue;}
  if(par<3&&(fl&(CAM|ALA))&&rnd()<.8&&resuelve(m,par,TP,0,0,!(fl&CAM),(fl&CAM)>0)!=0)continue; // casi siempre hace falta el sabotaje o el cebo
  if(!enOrden(m,sol))continue;return js(m,par,sol);}}
extern "C" __attribute__((export_name("museo"))) const char*museo(unsigned semilla,int fl,int varios){static string r;r=hazlo(semilla,fl,varios);return r.c_str();}
#ifdef __wasm__
extern "C"{void*__cxa_allocate_exception(size_t){__builtin_trap();}void __cxa_throw(void*,void*,void(*)(void*)){__builtin_trap();}}
#else
int main(int c,char**v){sd=atoi(v[1]);int fl=atoi(v[2]);
 if(c>3&&string(v[3])=="coteja"){ // partidas al azar para comparar con el motor de JavaScript
  for(int i=0;i<150;){M m;if(!crea(m,fl,ri(2,3)))continue;i++;int N=ri(1,3);vector<vector<int>>s(N);St e=ini(m);string h;for(int t=1;t<=m.T;t++){int mv[3];for(int j=0;j<N;j++){int d=rnd()<.7?ri(0,3):ri(0,7);if(m.term[e.c[j]]&&rnd()<.5)d=5;
     if(m.J>=0&&e.pr&&!(e.pr>>j&1)){int q=e.c[j];if(m.d[q][m.J]>1||rnd()<.3){for(int k=0;k<4;k++)if(m.bd[q][k]!=1&&m.d[m.J][q+DXY[k]]<m.d[m.J][q])d=k;}else d=5;}
     mv[j]=d;s[j].push_back(d);}paso(m,e,N,mv,t,abi(m,e,N));h+="|";for(int j=0;j<N;j++)h+=to_string(e.c[j])+",";h+=to_string(e.pr)+","+to_string(e.pal)+","+to_string(e.cam);for(size_t k=0;k<m.L.size();k++)h+=","+to_string(e.lq[k]);for(size_t k=0;k<m.C.size();k++)h+=","+to_string(e.cq[k]);for(size_t k=0;k<m.G.size();k++)h+=","+to_string(e.gc[k])+"."+to_string(e.gf[k])+"."+to_string(e.gm[k])+"."+to_string(e.ga[k]);}printf("%s\t%s\n",js(m,0,s).c_str(),h.c_str());}return 0;}
 int n=c>3?atoi(v[3]):1;bool va=c>4;for(int i=0;i<n;i++){auto t=chrono::steady_clock::now();string r=hazlo(atoi(v[1])+i,fl,va);printf("%s\n",r.c_str());fprintf(stderr,"%d %.2f\n",r[r.find("par")+5]-'0',chrono::duration<double>(chrono::steady_clock::now()-t).count());}}
#endif
