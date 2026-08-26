var yr=Object.create;var Lt=Object.defineProperty;var wr=Object.getOwnPropertyDescriptor;var kr=Object.getOwnPropertyNames;var $r=Object.getPrototypeOf,Mr=Object.prototype.hasOwnProperty;var Er=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(r){throw t=0,r}};var Ar=(e,t,r,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of kr(t))!Mr.call(e,n)&&n!==r&&Lt(e,n,{get:()=>t[n],enumerable:!(i=wr(t,n))||i.enumerable});return e};var Lr=(e,t,r)=>(r=e!=null?yr($r(e)):{},Ar(t||!e||!e.__esModule?Lt(r,"default",{value:e,enumerable:!0}):r,e));var Dt=Er((Bt,zt)=>{var It=(function(){var e=function(L,C){var k=236,M=17,u=L,y=r[C],c=null,s=0,w=null,h=[],b={},D=function(m,g){s=u*4+17,c=(function(p){for(var f=new Array(p),v=0;v<p;v+=1){f[v]=new Array(p);for(var A=0;A<p;A+=1)f[v][A]=null}return f})(s),q(0,0),q(s-7,0),q(0,s-7),Q(),G(),ge(m,g),u>=7&&ue(m),w==null&&(w=br(u,y,h)),he(w,g)},q=function(m,g){for(var p=-1;p<=7;p+=1)if(!(m+p<=-1||s<=m+p))for(var f=-1;f<=7;f+=1)g+f<=-1||s<=g+f||(0<=p&&p<=6&&(f==0||f==6)||0<=f&&f<=6&&(p==0||p==6)||2<=p&&p<=4&&2<=f&&f<=4?c[m+p][g+f]=!0:c[m+p][g+f]=!1)},V=function(){for(var m=0,g=0,p=0;p<8;p+=1){D(!0,p);var f=n.getLostPoint(b);(p==0||m>f)&&(m=f,g=p)}return g},G=function(){for(var m=8;m<s-8;m+=1)c[m][6]==null&&(c[m][6]=m%2==0);for(var g=8;g<s-8;g+=1)c[6][g]==null&&(c[6][g]=g%2==0)},Q=function(){for(var m=n.getPatternPosition(u),g=0;g<m.length;g+=1)for(var p=0;p<m.length;p+=1){var f=m[g],v=m[p];if(c[f][v]==null)for(var A=-2;A<=2;A+=1)for(var P=-2;P<=2;P+=1)A==-2||A==2||P==-2||P==2||A==0&&P==0?c[f+A][v+P]=!0:c[f+A][v+P]=!1}},ue=function(m){for(var g=n.getBCHTypeNumber(u),p=0;p<18;p+=1){var f=!m&&(g>>p&1)==1;c[Math.floor(p/3)][p%3+s-8-3]=f}for(var p=0;p<18;p+=1){var f=!m&&(g>>p&1)==1;c[p%3+s-8-3][Math.floor(p/3)]=f}},ge=function(m,g){for(var p=y<<3|g,f=n.getBCHTypeInfo(p),v=0;v<15;v+=1){var A=!m&&(f>>v&1)==1;v<6?c[v][8]=A:v<8?c[v+1][8]=A:c[s-15+v][8]=A}for(var v=0;v<15;v+=1){var A=!m&&(f>>v&1)==1;v<8?c[8][s-v-1]=A:v<9?c[8][15-v-1+1]=A:c[8][15-v-1]=A}c[s-8][8]=!m},he=function(m,g){for(var p=-1,f=s-1,v=7,A=0,P=n.getMaskFunction(g),S=s-1;S>0;S-=2)for(S==6&&(S-=1);;){for(var U=0;U<2;U+=1)if(c[f][S-U]==null){var W=!1;A<m.length&&(W=(m[A]>>>v&1)==1);var B=P(f,S-U);B&&(W=!W),c[f][S-U]=W,v-=1,v==-1&&(A+=1,v=7)}if(f+=p,f<0||s<=f){f-=p,p=-p;break}}},Ee=function(m,g){for(var p=0,f=0,v=0,A=new Array(g.length),P=new Array(g.length),S=0;S<g.length;S+=1){var U=g[S].dataCount,W=g[S].totalCount-U;f=Math.max(f,U),v=Math.max(v,W),A[S]=new Array(U);for(var B=0;B<A[S].length;B+=1)A[S][B]=255&m.getBuffer()[B+p];p+=U;var oe=n.getErrorCorrectPolynomial(W),se=o(A[S],oe.getLength()-1),Mt=se.mod(oe);P[S]=new Array(oe.getLength()-1);for(var B=0;B<P[S].length;B+=1){var Et=B+Mt.getLength()-P[S].length;P[S][B]=Et>=0?Mt.getAt(Et):0}}for(var At=0,B=0;B<g.length;B+=1)At+=g[B].totalCount;for(var ot=new Array(At),Ze=0,B=0;B<f;B+=1)for(var S=0;S<g.length;S+=1)B<A[S].length&&(ot[Ze]=A[S][B],Ze+=1);for(var B=0;B<v;B+=1)for(var S=0;S<g.length;S+=1)B<P[S].length&&(ot[Ze]=P[S][B],Ze+=1);return ot},br=function(m,g,p){for(var f=l.getRSBlocks(m,g),v=d(),A=0;A<p.length;A+=1){var P=p[A];v.put(P.getMode(),4),v.put(P.getLength(),n.getLengthInBits(P.getMode(),m)),P.write(v)}for(var S=0,A=0;A<f.length;A+=1)S+=f[A].dataCount;if(v.getLengthInBits()>S*8)throw"code length overflow. ("+v.getLengthInBits()+">"+S*8+")";for(v.getLengthInBits()+4<=S*8&&v.put(0,4);v.getLengthInBits()%8!=0;)v.putBit(!1);for(;!(v.getLengthInBits()>=S*8||(v.put(k,8),v.getLengthInBits()>=S*8));)v.put(M,8);return Ee(v,f)};b.addData=function(m,g){g=g||"Byte";var p=null;switch(g){case"Numeric":p=x(m);break;case"Alphanumeric":p=T(m);break;case"Byte":p=I(m);break;case"Kanji":p=z(m);break;default:throw"mode:"+g}h.push(p),w=null},b.isDark=function(m,g){if(m<0||s<=m||g<0||s<=g)throw m+","+g;return c[m][g]},b.getModuleCount=function(){return s},b.make=function(){if(u<1){for(var m=1;m<40;m++){for(var g=l.getRSBlocks(m,y),p=d(),f=0;f<h.length;f++){var v=h[f];p.put(v.getMode(),4),p.put(v.getLength(),n.getLengthInBits(v.getMode(),m)),v.write(p)}for(var A=0,f=0;f<g.length;f++)A+=g[f].dataCount;if(p.getLengthInBits()<=A*8)break}u=m}D(!1,V())},b.createTableTag=function(m,g){m=m||2,g=typeof g>"u"?m*4:g;var p="";p+='<table style="',p+=" border-width: 0px; border-style: none;",p+=" border-collapse: collapse;",p+=" padding: 0px; margin: "+g+"px;",p+='">',p+="<tbody>";for(var f=0;f<b.getModuleCount();f+=1){p+="<tr>";for(var v=0;v<b.getModuleCount();v+=1)p+='<td style="',p+=" border-width: 0px; border-style: none;",p+=" border-collapse: collapse;",p+=" padding: 0px; margin: 0px;",p+=" width: "+m+"px;",p+=" height: "+m+"px;",p+=" background-color: ",p+=b.isDark(f,v)?"#000000":"#ffffff",p+=";",p+='"/>';p+="</tr>"}return p+="</tbody>",p+="</table>",p},b.createSvgTag=function(m,g,p,f){var v={};typeof arguments[0]=="object"&&(v=arguments[0],m=v.cellSize,g=v.margin,p=v.alt,f=v.title),m=m||2,g=typeof g>"u"?m*4:g,p=typeof p=="string"?{text:p}:p||{},p.text=p.text||null,p.id=p.text?p.id||"qrcode-description":null,f=typeof f=="string"?{text:f}:f||{},f.text=f.text||null,f.id=f.text?f.id||"qrcode-title":null;var A=b.getModuleCount()*m+g*2,P,S,U,W,B="",oe;for(oe="l"+m+",0 0,"+m+" -"+m+",0 0,-"+m+"z ",B+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',B+=v.scalable?"":' width="'+A+'px" height="'+A+'px"',B+=' viewBox="0 0 '+A+" "+A+'" ',B+=' preserveAspectRatio="xMinYMin meet"',B+=f.text||p.text?' role="img" aria-labelledby="'+Ae([f.id,p.id].join(" ").trim())+'"':"",B+=">",B+=f.text?'<title id="'+Ae(f.id)+'">'+Ae(f.text)+"</title>":"",B+=p.text?'<description id="'+Ae(p.id)+'">'+Ae(p.text)+"</description>":"",B+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',B+='<path d="',U=0;U<b.getModuleCount();U+=1)for(W=U*m+g,P=0;P<b.getModuleCount();P+=1)b.isDark(U,P)&&(S=P*m+g,B+="M"+S+","+W+oe);return B+='" stroke="transparent" fill="black"/>',B+="</svg>",B},b.createDataURL=function(m,g){m=m||2,g=typeof g>"u"?m*4:g;var p=b.getModuleCount()*m+g*2,f=g,v=p-g;return vr(p,p,function(A,P){if(f<=A&&A<v&&f<=P&&P<v){var S=Math.floor((A-f)/m),U=Math.floor((P-f)/m);return b.isDark(U,S)?0:1}else return 1})},b.createImgTag=function(m,g,p){m=m||2,g=typeof g>"u"?m*4:g;var f=b.getModuleCount()*m+g*2,v="";return v+="<img",v+=' src="',v+=b.createDataURL(m,g),v+='"',v+=' width="',v+=f,v+='"',v+=' height="',v+=f,v+='"',p&&(v+=' alt="',v+=Ae(p),v+='"'),v+="/>",v};var Ae=function(m){for(var g="",p=0;p<m.length;p+=1){var f=m.charAt(p);switch(f){case"<":g+="&lt;";break;case">":g+="&gt;";break;case"&":g+="&amp;";break;case'"':g+="&quot;";break;default:g+=f;break}}return g},xr=function(m){var g=1;m=typeof m>"u"?g*2:m;var p=b.getModuleCount()*g+m*2,f=m,v=p-m,A,P,S,U,W,B={"██":"█","█ ":"▀"," █":"▄","  ":" "},oe={"██":"▀","█ ":"▀"," █":" ","  ":" "},se="";for(A=0;A<p;A+=2){for(S=Math.floor((A-f)/g),U=Math.floor((A+1-f)/g),P=0;P<p;P+=1)W="█",f<=P&&P<v&&f<=A&&A<v&&b.isDark(S,Math.floor((P-f)/g))&&(W=" "),f<=P&&P<v&&f<=A+1&&A+1<v&&b.isDark(U,Math.floor((P-f)/g))?W+=" ":W+="█",se+=m<1&&A+1>=v?oe[W]:B[W];se+=`
`}return p%2&&m>0?se.substring(0,se.length-p-1)+Array(p+1).join("▀"):se.substring(0,se.length-1)};return b.createASCII=function(m,g){if(m=m||1,m<2)return xr(g);m-=1,g=typeof g>"u"?m*2:g;var p=b.getModuleCount()*m+g*2,f=g,v=p-g,A,P,S,U,W=Array(m+1).join("██"),B=Array(m+1).join("  "),oe="",se="";for(A=0;A<p;A+=1){for(S=Math.floor((A-f)/m),se="",P=0;P<p;P+=1)U=1,f<=P&&P<v&&f<=A&&A<v&&b.isDark(S,Math.floor((P-f)/m))&&(U=0),se+=U?W:B;for(S=0;S<m;S+=1)oe+=se+`
`}return oe.substring(0,oe.length-1)},b.renderTo2dContext=function(m,g){g=g||2;for(var p=b.getModuleCount(),f=0;f<p;f++)for(var v=0;v<p;v++)m.fillStyle=b.isDark(f,v)?"black":"white",m.fillRect(f*g,v*g,g,g)},b};e.stringToBytesFuncs={default:function(L){for(var C=[],k=0;k<L.length;k+=1){var M=L.charCodeAt(k);C.push(M&255)}return C}},e.stringToBytes=e.stringToBytesFuncs.default,e.createStringToBytes=function(L,C){var k=(function(){for(var u=Xe(L),y=function(){var G=u.read();if(G==-1)throw"eof";return G},c=0,s={};;){var w=u.read();if(w==-1)break;var h=y(),b=y(),D=y(),q=String.fromCharCode(w<<8|h),V=b<<8|D;s[q]=V,c+=1}if(c!=C)throw c+" != "+C;return s})(),M=63;return function(u){for(var y=[],c=0;c<u.length;c+=1){var s=u.charCodeAt(c);if(s<128)y.push(s);else{var w=k[u.charAt(c)];typeof w=="number"?(w&255)==w?y.push(w):(y.push(w>>>8),y.push(w&255)):y.push(M)}}return y}};var t={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},r={L:1,M:0,Q:3,H:2},i={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},n=(function(){var L=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],C=1335,k=7973,M=21522,u={},y=function(c){for(var s=0;c!=0;)s+=1,c>>>=1;return s};return u.getBCHTypeInfo=function(c){for(var s=c<<10;y(s)-y(C)>=0;)s^=C<<y(s)-y(C);return(c<<10|s)^M},u.getBCHTypeNumber=function(c){for(var s=c<<12;y(s)-y(k)>=0;)s^=k<<y(s)-y(k);return c<<12|s},u.getPatternPosition=function(c){return L[c-1]},u.getMaskFunction=function(c){switch(c){case i.PATTERN000:return function(s,w){return(s+w)%2==0};case i.PATTERN001:return function(s,w){return s%2==0};case i.PATTERN010:return function(s,w){return w%3==0};case i.PATTERN011:return function(s,w){return(s+w)%3==0};case i.PATTERN100:return function(s,w){return(Math.floor(s/2)+Math.floor(w/3))%2==0};case i.PATTERN101:return function(s,w){return s*w%2+s*w%3==0};case i.PATTERN110:return function(s,w){return(s*w%2+s*w%3)%2==0};case i.PATTERN111:return function(s,w){return(s*w%3+(s+w)%2)%2==0};default:throw"bad maskPattern:"+c}},u.getErrorCorrectPolynomial=function(c){for(var s=o([1],0),w=0;w<c;w+=1)s=s.multiply(o([1,a.gexp(w)],0));return s},u.getLengthInBits=function(c,s){if(1<=s&&s<10)switch(c){case t.MODE_NUMBER:return 10;case t.MODE_ALPHA_NUM:return 9;case t.MODE_8BIT_BYTE:return 8;case t.MODE_KANJI:return 8;default:throw"mode:"+c}else if(s<27)switch(c){case t.MODE_NUMBER:return 12;case t.MODE_ALPHA_NUM:return 11;case t.MODE_8BIT_BYTE:return 16;case t.MODE_KANJI:return 10;default:throw"mode:"+c}else if(s<41)switch(c){case t.MODE_NUMBER:return 14;case t.MODE_ALPHA_NUM:return 13;case t.MODE_8BIT_BYTE:return 16;case t.MODE_KANJI:return 12;default:throw"mode:"+c}else throw"type:"+s},u.getLostPoint=function(c){for(var s=c.getModuleCount(),w=0,h=0;h<s;h+=1)for(var b=0;b<s;b+=1){for(var D=0,q=c.isDark(h,b),V=-1;V<=1;V+=1)if(!(h+V<0||s<=h+V))for(var G=-1;G<=1;G+=1)b+G<0||s<=b+G||V==0&&G==0||q==c.isDark(h+V,b+G)&&(D+=1);D>5&&(w+=3+D-5)}for(var h=0;h<s-1;h+=1)for(var b=0;b<s-1;b+=1){var Q=0;c.isDark(h,b)&&(Q+=1),c.isDark(h+1,b)&&(Q+=1),c.isDark(h,b+1)&&(Q+=1),c.isDark(h+1,b+1)&&(Q+=1),(Q==0||Q==4)&&(w+=3)}for(var h=0;h<s;h+=1)for(var b=0;b<s-6;b+=1)c.isDark(h,b)&&!c.isDark(h,b+1)&&c.isDark(h,b+2)&&c.isDark(h,b+3)&&c.isDark(h,b+4)&&!c.isDark(h,b+5)&&c.isDark(h,b+6)&&(w+=40);for(var b=0;b<s;b+=1)for(var h=0;h<s-6;h+=1)c.isDark(h,b)&&!c.isDark(h+1,b)&&c.isDark(h+2,b)&&c.isDark(h+3,b)&&c.isDark(h+4,b)&&!c.isDark(h+5,b)&&c.isDark(h+6,b)&&(w+=40);for(var ue=0,b=0;b<s;b+=1)for(var h=0;h<s;h+=1)c.isDark(h,b)&&(ue+=1);var ge=Math.abs(100*ue/s/s-50)/5;return w+=ge*10,w},u})(),a=(function(){for(var L=new Array(256),C=new Array(256),k=0;k<8;k+=1)L[k]=1<<k;for(var k=8;k<256;k+=1)L[k]=L[k-4]^L[k-5]^L[k-6]^L[k-8];for(var k=0;k<255;k+=1)C[L[k]]=k;var M={};return M.glog=function(u){if(u<1)throw"glog("+u+")";return C[u]},M.gexp=function(u){for(;u<0;)u+=255;for(;u>=256;)u-=255;return L[u]},M})();function o(L,C){if(typeof L.length>"u")throw L.length+"/"+C;var k=(function(){for(var u=0;u<L.length&&L[u]==0;)u+=1;for(var y=new Array(L.length-u+C),c=0;c<L.length-u;c+=1)y[c]=L[c+u];return y})(),M={};return M.getAt=function(u){return k[u]},M.getLength=function(){return k.length},M.multiply=function(u){for(var y=new Array(M.getLength()+u.getLength()-1),c=0;c<M.getLength();c+=1)for(var s=0;s<u.getLength();s+=1)y[c+s]^=a.gexp(a.glog(M.getAt(c))+a.glog(u.getAt(s)));return o(y,0)},M.mod=function(u){if(M.getLength()-u.getLength()<0)return M;for(var y=a.glog(M.getAt(0))-a.glog(u.getAt(0)),c=new Array(M.getLength()),s=0;s<M.getLength();s+=1)c[s]=M.getAt(s);for(var s=0;s<u.getLength();s+=1)c[s]^=a.gexp(a.glog(u.getAt(s))+y);return o(c,0).mod(u)},M}var l=(function(){var L=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],C=function(u,y){var c={};return c.totalCount=u,c.dataCount=y,c},k={},M=function(u,y){switch(y){case r.L:return L[(u-1)*4+0];case r.M:return L[(u-1)*4+1];case r.Q:return L[(u-1)*4+2];case r.H:return L[(u-1)*4+3];default:return}};return k.getRSBlocks=function(u,y){var c=M(u,y);if(typeof c>"u")throw"bad rs block @ typeNumber:"+u+"/errorCorrectionLevel:"+y;for(var s=c.length/3,w=[],h=0;h<s;h+=1)for(var b=c[h*3+0],D=c[h*3+1],q=c[h*3+2],V=0;V<b;V+=1)w.push(C(D,q));return w},k})(),d=function(){var L=[],C=0,k={};return k.getBuffer=function(){return L},k.getAt=function(M){var u=Math.floor(M/8);return(L[u]>>>7-M%8&1)==1},k.put=function(M,u){for(var y=0;y<u;y+=1)k.putBit((M>>>u-y-1&1)==1)},k.getLengthInBits=function(){return C},k.putBit=function(M){var u=Math.floor(C/8);L.length<=u&&L.push(0),M&&(L[u]|=128>>>C%8),C+=1},k},x=function(L){var C=t.MODE_NUMBER,k=L,M={};M.getMode=function(){return C},M.getLength=function(c){return k.length},M.write=function(c){for(var s=k,w=0;w+2<s.length;)c.put(u(s.substring(w,w+3)),10),w+=3;w<s.length&&(s.length-w==1?c.put(u(s.substring(w,w+1)),4):s.length-w==2&&c.put(u(s.substring(w,w+2)),7))};var u=function(c){for(var s=0,w=0;w<c.length;w+=1)s=s*10+y(c.charAt(w));return s},y=function(c){if("0"<=c&&c<="9")return c.charCodeAt(0)-48;throw"illegal char :"+c};return M},T=function(L){var C=t.MODE_ALPHA_NUM,k=L,M={};M.getMode=function(){return C},M.getLength=function(y){return k.length},M.write=function(y){for(var c=k,s=0;s+1<c.length;)y.put(u(c.charAt(s))*45+u(c.charAt(s+1)),11),s+=2;s<c.length&&y.put(u(c.charAt(s)),6)};var u=function(y){if("0"<=y&&y<="9")return y.charCodeAt(0)-48;if("A"<=y&&y<="Z")return y.charCodeAt(0)-65+10;switch(y){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+y}};return M},I=function(L){var C=t.MODE_8BIT_BYTE,k=L,M=e.stringToBytes(L),u={};return u.getMode=function(){return C},u.getLength=function(y){return M.length},u.write=function(y){for(var c=0;c<M.length;c+=1)y.put(M[c],8)},u},z=function(L){var C=t.MODE_KANJI,k=L,M=e.stringToBytesFuncs.SJIS;if(!M)throw"sjis not supported.";(function(c,s){var w=M(c);if(w.length!=2||(w[0]<<8|w[1])!=s)throw"sjis not supported."})("友",38726);var u=M(L),y={};return y.getMode=function(){return C},y.getLength=function(c){return~~(u.length/2)},y.write=function(c){for(var s=u,w=0;w+1<s.length;){var h=(255&s[w])<<8|255&s[w+1];if(33088<=h&&h<=40956)h-=33088;else if(57408<=h&&h<=60351)h-=49472;else throw"illegal char at "+(w+1)+"/"+h;h=(h>>>8&255)*192+(h&255),c.put(h,13),w+=2}if(w<s.length)throw"illegal char at "+(w+1)},y},F=function(){var L=[],C={};return C.writeByte=function(k){L.push(k&255)},C.writeShort=function(k){C.writeByte(k),C.writeByte(k>>>8)},C.writeBytes=function(k,M,u){M=M||0,u=u||k.length;for(var y=0;y<u;y+=1)C.writeByte(k[y+M])},C.writeString=function(k){for(var M=0;M<k.length;M+=1)C.writeByte(k.charCodeAt(M))},C.toByteArray=function(){return L},C.toString=function(){var k="";k+="[";for(var M=0;M<L.length;M+=1)M>0&&(k+=","),k+=L[M];return k+="]",k},C},ae=function(){var L=0,C=0,k=0,M="",u={},y=function(s){M+=String.fromCharCode(c(s&63))},c=function(s){if(!(s<0)){if(s<26)return 65+s;if(s<52)return 97+(s-26);if(s<62)return 48+(s-52);if(s==62)return 43;if(s==63)return 47}throw"n:"+s};return u.writeByte=function(s){for(L=L<<8|s&255,C+=8,k+=1;C>=6;)y(L>>>C-6),C-=6},u.flush=function(){if(C>0&&(y(L<<6-C),L=0,C=0),k%3!=0)for(var s=3-k%3,w=0;w<s;w+=1)M+="="},u.toString=function(){return M},u},Xe=function(L){var C=L,k=0,M=0,u=0,y={};y.read=function(){for(;u<8;){if(k>=C.length){if(u==0)return-1;throw"unexpected end of file./"+u}var s=C.charAt(k);if(k+=1,s=="=")return u=0,-1;if(s.match(/^\s$/))continue;M=M<<6|c(s.charCodeAt(0)),u+=6}var w=M>>>u-8&255;return u-=8,w};var c=function(s){if(65<=s&&s<=90)return s-65;if(97<=s&&s<=122)return s-97+26;if(48<=s&&s<=57)return s-48+52;if(s==43)return 62;if(s==47)return 63;throw"c:"+s};return y},nt=function(L,C){var k=L,M=C,u=new Array(L*C),y={};y.setPixel=function(h,b,D){u[b*k+h]=D},y.write=function(h){h.writeString("GIF87a"),h.writeShort(k),h.writeShort(M),h.writeByte(128),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(255),h.writeByte(255),h.writeByte(255),h.writeString(","),h.writeShort(0),h.writeShort(0),h.writeShort(k),h.writeShort(M),h.writeByte(0);var b=2,D=s(b);h.writeByte(b);for(var q=0;D.length-q>255;)h.writeByte(255),h.writeBytes(D,q,255),q+=255;h.writeByte(D.length-q),h.writeBytes(D,q,D.length-q),h.writeByte(0),h.writeString(";")};var c=function(h){var b=h,D=0,q=0,V={};return V.write=function(G,Q){if(G>>>Q)throw"length over";for(;D+Q>=8;)b.writeByte(255&(G<<D|q)),Q-=8-D,G>>>=8-D,q=0,D=0;q=G<<D|q,D=D+Q},V.flush=function(){D>0&&b.writeByte(q)},V},s=function(h){for(var b=1<<h,D=(1<<h)+1,q=h+1,V=w(),G=0;G<b;G+=1)V.add(String.fromCharCode(G));V.add(String.fromCharCode(b)),V.add(String.fromCharCode(D));var Q=F(),ue=c(Q);ue.write(b,q);var ge=0,he=String.fromCharCode(u[ge]);for(ge+=1;ge<u.length;){var Ee=String.fromCharCode(u[ge]);ge+=1,V.contains(he+Ee)?he=he+Ee:(ue.write(V.indexOf(he),q),V.size()<4095&&(V.size()==1<<q&&(q+=1),V.add(he+Ee)),he=Ee)}return ue.write(V.indexOf(he),q),ue.write(D,q),ue.flush(),Q.toByteArray()},w=function(){var h={},b=0,D={};return D.add=function(q){if(D.contains(q))throw"dup key:"+q;h[q]=b,b+=1},D.size=function(){return b},D.indexOf=function(q){return h[q]},D.contains=function(q){return typeof h[q]<"u"},D};return y},vr=function(L,C,k){for(var M=nt(L,C),u=0;u<C;u+=1)for(var y=0;y<L;y+=1)M.setPixel(y,u,k(y,u));var c=F();M.write(c);for(var s=ae(),w=c.toByteArray(),h=0;h<w.length;h+=1)s.writeByte(w[h]);return s.flush(),"data:image/gif;base64,"+s};return e})();(function(){It.stringToBytesFuncs["UTF-8"]=function(e){function t(r){for(var i=[],n=0;n<r.length;n++){var a=r.charCodeAt(n);a<128?i.push(a):a<2048?i.push(192|a>>6,128|a&63):a<55296||a>=57344?i.push(224|a>>12,128|a>>6&63,128|a&63):(n++,a=65536+((a&1023)<<10|r.charCodeAt(n)&1023),i.push(240|a>>18,128|a>>12&63,128|a>>6&63,128|a&63))}return i}return t(e)}})();(function(e){typeof define=="function"&&define.amd?define([],e):typeof Bt=="object"&&(zt.exports=e())})(function(){return It})});var ie=(e,t=document)=>t.querySelector(e),Ct=(e,t=document)=>Array.from(t.querySelectorAll(e));function Le(e){return e.replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function Ne(e){let t=document.createElement("style");return t.textContent=e,document.head.appendChild(t),t}var St={instant:110,micro:190,comp:340,scene:680,cine:1600,out:"cubic-bezier(.2,.85,.25,1)",inOut:"cubic-bezier(.65,0,.35,1)",sharp:"cubic-bezier(.9,.03,.2,1)",pull:"cubic-bezier(.16,1,.3,1)",spring:"cubic-bezier(.34,1.56,.64,1)"},fe=()=>typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;function Cr(e,t,r){return fe()?e.animate({opacity:[.001,1]},{duration:1,fill:"both"}):e.animate(t,{fill:"both",...r})}function Tt(e){return Cr(e,{transform:["scale(1)","scale(.955)","scale(1)"]},{duration:St.instant,easing:St.out})}var Sr=`
:root{
  /* ground & surfaces (warm-cool near-black, layered depth) */
  --bg:#08070C; --bg-1:#0D0A13; --bg-2:#120E1B;
  --surface:#171122; --surface-2:#1F1830; --surface-3:#2A2140;
  --line:rgba(245,239,228,.07); --line-2:rgba(245,239,228,.14); --line-3:rgba(245,239,228,.22);
  /* functional colors (max 4 over bg+text) */
  --gold:#EBB24C; --gold-2:#F7CE72; --gold-deep:#A9762A;   /* primary + Vault (locked) */
  --green:#35D6A0;                                          /* support / live up */
  --red:#FF4D5E;                                            /* attack / betray / live down */
  --violet:#8B79F2;                                         /* secret / focus accent */
  /* text */
  --text:#F5EFE4; --text-2:#CFC7DA; --muted:#948CA6;
  /* elevation / glow / blur */
  --sh-1:0 2px 10px rgba(0,0,0,.35);
  --sh-2:0 10px 34px rgba(0,0,0,.5);
  --sh-card:0 18px 60px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.04);
  --glow-gold:0 0 42px rgba(235,178,76,.28);
  --glow-green:0 0 34px rgba(53,214,160,.3);
  --glow-red:0 0 34px rgba(255,77,94,.32);
  --blur-1:8px; --blur-2:18px;
  /* radius / spacing / type */
  --r-1:8px; --r-2:14px; --r-3:22px; --r-pill:999px;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:72px;
  --fs-display:clamp(44px,9vw,132px); --fs-h1:clamp(28px,5vw,64px); --fs-h2:clamp(22px,3.4vw,40px);
  --fs-h3:clamp(18px,2.4vw,26px); --fs-body:clamp(15px,1.6vw,19px); --fs-label:13px; --fs-cap:12px;
  --fs-vault:clamp(30px,4.4vw,72px); --fs-code:clamp(40px,7vw,96px);
  /* motion (mirror motion.ts) */
  --t-instant:110ms; --t-micro:190ms; --t-comp:340ms; --t-scene:680ms;
  --e-out:cubic-bezier(.2,.85,.25,1); --e-inout:cubic-bezier(.65,0,.35,1);
  --e-sharp:cubic-bezier(.9,.03,.2,1); --e-pull:cubic-bezier(.16,1,.3,1); --e-spring:cubic-bezier(.34,1.56,.64,1);
  /* z-layers */
  --z-bg:0; --z-content:10; --z-hud:20; --z-overlay:30; --z-toast:40; --z-modal:50;
  /* safe areas */
  --safe-t:env(safe-area-inset-top,0px); --safe-b:env(safe-area-inset-bottom,0px);
  --safe-l:env(safe-area-inset-left,0px); --safe-r:env(safe-area-inset-right,0px);
  --font:'Tajawal','Segoe UI','Tahoma',system-ui,sans-serif;
}
*{box-sizing:border-box}
html{overflow-x:hidden}
html,body{margin:0;min-height:100%}
body{
  background:var(--bg); color:var(--text); font-family:var(--font); font-weight:500;
  -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility;
  overscroll-behavior-y:none; -webkit-tap-highlight-color:transparent;
}
button{font-family:inherit;color:inherit;background:none;border:0;cursor:pointer}
input{font-family:inherit}
:focus{outline:none}
:focus-visible{outline:2px solid var(--violet);outline-offset:3px;border-radius:6px}
.mono{font-variant-numeric:tabular-nums;letter-spacing:.02em}
.muted{color:var(--muted)}
.dim{color:var(--text-2)}
.up{color:var(--green)} .dn{color:var(--red)} .gold{color:var(--gold)}
.center{display:flex;align-items:center;justify-content:center}
.col{display:flex;flex-direction:column}
.hide{display:none!important}

/* --- wordmark --- */
.wordmark{font-weight:900;letter-spacing:-.02em;line-height:.9;
  background:linear-gradient(180deg,var(--text),#d9cdb6);-webkit-background-clip:text;background-clip:text;color:transparent}
.wordmark.g{background:linear-gradient(120deg,var(--gold-2),var(--gold),var(--gold-deep));-webkit-background-clip:text;background-clip:text;color:transparent}

/* --- buttons --- */
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:var(--s2);
  padding:15px 26px;font-size:var(--fs-body);font-weight:700;border-radius:var(--r-2);
  background:var(--surface-2);color:var(--text);border:1px solid var(--line-2);
  transition:transform var(--t-instant) var(--e-out),background var(--t-micro) var(--e-out),border-color var(--t-micro) var(--e-out),box-shadow var(--t-micro) var(--e-out);
  min-height:52px}
.btn:hover{background:var(--surface-3);border-color:var(--line-3)}
.btn:active{transform:scale(.97)}
.btn.primary{background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#241704;border-color:transparent;box-shadow:var(--glow-gold)}
.btn.primary:hover{filter:brightness(1.06)}
.btn.ghost{background:transparent}
.btn.danger{color:var(--red);border-color:color-mix(in srgb,var(--red) 45%,transparent)}
.btn.wide{width:100%}
.btn[disabled]{opacity:.4;pointer-events:none;box-shadow:none}
.icon-btn{width:46px;height:46px;border-radius:var(--r-pill);display:grid;place-items:center;
  background:var(--surface-2);border:1px solid var(--line-2);color:var(--text-2);
  transition:transform var(--t-instant) var(--e-out),color var(--t-micro),border-color var(--t-micro)}
.icon-btn:hover{color:var(--text);border-color:var(--line-3)}
.icon-btn:active{transform:scale(.92)}

/* --- input --- */
.input{width:100%;padding:17px 18px;font-size:clamp(18px,4.5vw,22px);font-weight:700;text-align:center;
  color:var(--text);background:var(--surface-2);border:1.6px solid var(--line-3);border-radius:var(--r-2);
  box-shadow:inset 0 2px 10px rgba(0,0,0,.4);
  transition:border-color var(--t-micro) var(--e-out),box-shadow var(--t-micro) var(--e-out),background var(--t-micro) var(--e-out)}
.input:hover{background:var(--surface-3);border-color:var(--line-3)}
.input::placeholder{color:var(--text-2);font-weight:600;opacity:.85}
.input:focus{border-color:var(--violet);box-shadow:0 0 0 4px color-mix(in srgb,var(--violet) 18%,transparent)}
.input.err{border-color:var(--red);box-shadow:0 0 0 4px color-mix(in srgb,var(--red) 18%,transparent)}

/* --- panel / card --- */
.panel{background:linear-gradient(180deg,var(--surface-2),var(--surface));border:1px solid var(--line-2);
  border-radius:var(--r-3);box-shadow:var(--sh-card);position:relative;overflow:hidden}
.panel::before{content:'';position:absolute;inset:0 0 auto;height:1px;background:linear-gradient(90deg,transparent,var(--line-3),transparent)}

/* --- player card + avatar --- */
.pcard{display:flex;align-items:center;gap:var(--s3);padding:12px 14px;border-radius:var(--r-2);
  background:var(--surface);border:1px solid var(--line-2);transition:border-color var(--t-micro) var(--e-out),opacity var(--t-micro),transform var(--t-micro) var(--e-out)}
.pcard.is-ready{border-color:color-mix(in srgb,var(--green) 55%,transparent)}
.pcard.is-you{background:linear-gradient(180deg,var(--surface-2),var(--surface));border-color:var(--line-3)}
.pcard.is-off{opacity:.45}
.pcard .nm{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.avatar{width:38px;height:38px;flex:0 0 auto;border-radius:12px;display:grid;place-items:center;font-weight:900;
  color:#0c0a12;font-size:17px}
.badge{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-cap);font-weight:800;padding:4px 9px;border-radius:var(--r-pill);
  background:var(--surface-3);color:var(--text-2);border:1px solid var(--line-2)}
.badge.ok{color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,transparent)}
.badge.host{color:var(--gold);border-color:color-mix(in srgb,var(--gold) 40%,transparent)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--muted)}
.dot.on{background:var(--green);box-shadow:0 0 8px var(--green)}
.dot.off{background:var(--red)}

/* --- timer ring --- */
.ring{--p:1;position:relative;width:var(--rs,56px);height:var(--rs,56px);border-radius:50%;
  background:conic-gradient(var(--gold) calc(var(--p)*360deg),var(--surface-3) 0);
  -webkit-mask:radial-gradient(closest-side,transparent 70%,#000 72%);mask:radial-gradient(closest-side,transparent 70%,#000 72%);
  transition:background .25s linear}
.ring.urgent{background:conic-gradient(var(--red) calc(var(--p)*360deg),var(--surface-3) 0)}

/* --- live bar + vault --- */
.bar{width:100%;border-radius:6px 6px 3px 3px;background:linear-gradient(180deg,var(--green),color-mix(in srgb,var(--green) 30%,#0a1a12));
  transition:height var(--t-scene) var(--e-out),background var(--t-scene) var(--e-out),box-shadow var(--t-micro)}
.bar.falling{background:linear-gradient(180deg,color-mix(in srgb,var(--red) 60%,#180a0d),var(--red))}
.vaultnum{font-weight:900;color:var(--gold);font-variant-numeric:tabular-nums;letter-spacing:-.02em;text-shadow:0 0 22px rgba(235,178,76,.35)}
.vaultnum.snap{animation:vaultSnap var(--t-scene) var(--e-spring)}

/* --- الوسيط --- */
.waseet{display:inline-flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--surface-2) 88%,transparent);
  backdrop-filter:blur(var(--blur-1));border:1px solid var(--line-2);border-radius:var(--r-pill);padding:9px 16px;
  font-weight:700;box-shadow:var(--sh-1)}
.waseet .wm{flex:0 0 auto}

/* --- toast --- */
.toast{position:fixed;left:50%;top:calc(var(--safe-t) + 12px);transform:translateX(-50%);z-index:var(--z-toast);
  background:var(--surface-3);border:1px solid var(--line-2);border-radius:var(--r-pill);padding:10px 18px;font-weight:800;
  box-shadow:var(--sh-2);animation:toastIn var(--t-comp) var(--e-spring)}
.toast.err{color:var(--red);border-color:color-mix(in srgb,var(--red) 45%,transparent)}
.toast.ok{color:var(--green)}

/* --- scene container --- */
.scene{position:relative;z-index:var(--z-content);width:100%;min-height:100dvh;
  padding:calc(var(--safe-t) + var(--s5)) calc(var(--safe-r) + var(--s5)) calc(var(--safe-b) + var(--s5)) calc(var(--safe-l) + var(--s5))}

/* keyframes */
@keyframes vaultSnap{0%{transform:scale(.55);opacity:0}55%{transform:scale(1.14)}100%{transform:scale(1);opacity:1}}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
@keyframes breathe{0%,100%{opacity:.55}50%{opacity:.9}}
@keyframes sealSweep{from{transform:translateX(-120%)}to{transform:translateX(120%)}}
@keyframes crackDraw{to{stroke-dashoffset:0}}
@keyframes floatUp{to{transform:translateY(-14vh);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
.spinner{width:34px;height:34px;border-radius:50%;border:3px solid var(--line-2);border-top-color:var(--gold);animation:spin .8s linear infinite}

/* scroll reveal */
[data-reveal]{opacity:0;transform:translateY(30px);transition:opacity .8s var(--e-pull),transform .8s var(--e-pull)}
[data-reveal].in{opacity:1;transform:none}
[data-reveal] [data-rc]{opacity:0;transform:translateY(18px);transition:opacity .7s var(--e-pull),transform .7s var(--e-pull)}
[data-reveal].in [data-rc]{opacity:1;transform:none}
[data-reveal].in [data-rc]:nth-child(2){transition-delay:.08s}
[data-reveal].in [data-rc]:nth-child(3){transition-delay:.16s}
[data-reveal].in [data-rc]:nth-child(4){transition-delay:.24s}
[data-reveal].in [data-rc]:nth-child(5){transition-delay:.32s}
[data-px]{will-change:transform;transition:transform .25s var(--e-out)}
@media (prefers-reduced-motion: reduce){[data-reveal],[data-reveal] [data-rc]{opacity:1;transform:none;transition:none}}

@media (prefers-reduced-motion: reduce){
  *{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
`;function Pt(){let e=document.createElement("style");e.id="dass-base",e.textContent=Sr,document.head.appendChild(e)}var Rt=!1;try{Rt=typeof localStorage<"u"&&localStorage.getItem("dass_muted")==="1"}catch{Rt=!1}var qt=Lr(Dt(),1);function _t(e,t="#0b0a0f",r="#f4eee3",i=2){let n=(0,qt.default)(0,"M");n.addData(e),n.make();let a=n.getModuleCount(),o=a+i*2,l="";for(let d=0;d<a;d++)for(let x=0;x<a;x++)n.isDark(d,x)&&(l+=`M${x+i} ${d+i}h1v1h-1z`);return`<svg viewBox="0 0 ${o} ${o}" width="100%" height="100%" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"><rect width="${o}" height="${o}" fill="${r}"/><path d="${l}" fill="${t}"/></svg>`}function jt(e=document){let t=new IntersectionObserver(r=>{for(let i of r)i.isIntersecting&&(i.target.classList.add("in"),t.unobserve(i.target))},{threshold:.16,rootMargin:"0px 0px -8% 0px"});for(let r of Array.from(e.querySelectorAll("[data-reveal]")))fe()?r.classList.add("in"):t.observe(r);return t}var Nt="backfire_sound_enabled",st=class{context=null;ambient=null;enabled=!1;constructor(){try{this.enabled=localStorage.getItem(Nt)==="1"}catch{this.enabled=!1}document.addEventListener("visibilitychange",()=>{!this.context||!this.enabled||(document.hidden?this.context.suspend():(this.context.resume(),this.ensureAmbient()))})}isEnabled(){return this.enabled}toggle(){return this.setEnabled(!this.enabled),this.enabled}setEnabled(t){this.enabled=t;try{localStorage.setItem(Nt,t?"1":"0")}catch{}t?(this.getContext(),this.ensureAmbient(),this.tone(196,294,.11,"triangle",.038)):(this.stopAmbient(),this.context?.state==="running"&&this.context.suspend())}tick(){this.tone(410,455,.032,"triangle",.021)}reveal(){this.tone(147,392,.23,"triangle",.048),this.tone(220,523,.16,"sine",.027,.09)}transfer(){this.tone(523,165,.19,"triangle",.035)}impact(){this.tone(147,49,.22,"sawtooth",.055)}cta(){this.tone(196,392,.15,"triangle",.042)}error(){this.tone(210,130,.13,"sawtooth",.055)}getContext(){if(!this.enabled||typeof window>"u")return null;if(!this.context){let t=window.AudioContext??window.webkitAudioContext;if(!t)return null;try{this.context=new t}catch{return null}}return this.context.state==="suspended"&&!document.hidden&&this.context.resume(),this.context}tone(t,r,i,n,a,o=0){let l=this.getContext();if(!l)return;let d=l.currentTime+o,x=l.createOscillator(),T=l.createGain();x.type=n,x.frequency.setValueAtTime(t,d),x.frequency.exponentialRampToValueAtTime(Math.max(1,r),d+i),T.gain.setValueAtTime(1e-4,d),T.gain.exponentialRampToValueAtTime(a,d+.008),T.gain.exponentialRampToValueAtTime(1e-4,d+i),x.connect(T).connect(l.destination),x.start(d),x.stop(d+i+.03)}ensureAmbient(){let t=this.getContext();if(!t||this.ambient||document.hidden)return;let r=t.createGain();r.gain.value=.012;let i=t.createOscillator(),n=t.createOscillator(),a=t.createBiquadFilter();i.type="sine",i.frequency.value=44,n.type="sine",n.frequency.value=66,a.type="lowpass",a.frequency.value=150,i.connect(a),n.connect(a),a.connect(r).connect(t.destination),i.start(),n.start(),this.ambient={gain:r,sources:[i,n]}}stopAmbient(){if(!this.ambient)return;let t=this.context?.currentTime??0;this.ambient.gain.gain.cancelScheduledValues(t),this.ambient.gain.gain.setTargetAtTime(1e-4,t,.025);for(let r of this.ambient.sources)r.stop(t+.15);this.ambient=null}},Ce=new st;var Fe="".replace(/\/$/,"");var le=(e,t="one-time")=>({amountMinor:e,currency:"SAR",interval:t,taxInclusive:!0}),He=[{id:"theme-original",category:"theme",name:"الرجعة الأصلية",description:"هوية BACKFIRE الأساسية: أسود عميق، قرمزي، وجمر دافئ.",price:le(0),accent:"#E23A4F",glyph:"BF",includedIn:"free"},{id:"theme-sadu",category:"theme",name:"نسيج الأثر",description:"تأويل بصري هادئ مستلهم من السدو لجلسات اللعب الطويلة.",price:le(1900),accent:"#B51F36",glyph:"◆",includedIn:"majlis-plus"},{id:"bg-desert",category:"background",name:"آخر الإرسال",description:"خلفية تلفاز داكنة توحي بأثر بعيد من دون تشتيت.",price:le(1200),accent:"#E85B3F",glyph:"☾"},{id:"avatar-falcon",category:"avatar",name:"الصقر",description:"صورة رمزية حادة وواضحة داخل جلسة اللعب.",price:le(700),accent:"#FAF6F7",glyph:"♢"},{id:"frame-gold",category:"frame",name:"إطار الارتداد",description:"إطار قرمزي يبرز الملف من غير مبالغة.",price:le(900),accent:"#B51F36",glyph:"◇",includedIn:"majlis-plus"},{id:"winner-spark",category:"winner",name:"نبضة الفوز",description:"لحظة فوز قصيرة ومضبوطة على الشاشة الكبيرة.",price:le(1500),accent:"#E85B3F",glyph:"✦"},{id:"reveal-crack",category:"reveal",name:"ارتداد الأثر",description:"مؤثر كشف يبرز عودة العاقبة إلى المشهد العام.",price:le(1400),accent:"#E23A4F",glyph:"╱"},{id:"season-eid",category:"seasonal",name:"حزمة العيد",description:"حزمة موسمية قيد التجهيز — لا يمكن شراؤها الآن.",price:le(2900),accent:"#4A0B18",glyph:"✺",comingSoon:!0}],lt=[{id:"free",name:"الأساسية",description:"اللعبة الأساسية كاملة لكل شلة.",features:["إنشاء الغرف والانضمام بلا حد مدفوع","اللعبة الكاملة من ٤ إلى ٨ لاعبين","الإعدادات وميزات الوصول الأساسية"]},{id:"majlis-plus",name:"Backfire Plus",description:"تخصيص أعمق للمضيف والملف الشخصي.",monthly:le(1900,"month"),yearly:le(19e3,"year"),recommended:!0,features:["ثيمات وإطارات مختارة","حفظ إعدادات الجلسة","سجل مباريات ممتد مستقبلًا","مؤثرات تقديم إضافية بلا أفضلية لعب"]},{id:"events",name:"باقة مناسبات",description:"تقديم مخصص للفعاليات والجلسات الكبيرة.",monthly:le(5900,"month"),yearly:le(59e3,"year"),features:["هوية غرفة قابلة للتخصيص","قوالب عرض للمناسبات","إعدادات مضيف متقدمة مستقبلًا","لا تتضمن أي عنصر ادفع لتفوز"]}];function we(e){return He.find(t=>t.id===e)}function Se(e){return lt.find(t=>t.id===e)}function ve(e){return e.amountMinor===0?"مجاني":new Intl.NumberFormat("ar-SA",{style:"currency",currency:e.currency,maximumFractionDigits:2}).format(e.amountMinor/100)}function Qe(e){let t=e.normalize("NFKC").trim().replace(/\s+/g," ");return t?[...t].length>24?{ok:!1,message:"الاسم الظاهر بحد أقصى ٢٤ حرفًا."}:/[<>&\u0000-\u001f\u007f-\u009f\u202a-\u202e]/u.test(t)?{ok:!1,message:"الاسم يحتوي رموزًا غير مدعومة."}:{ok:!0,value:t}:{ok:!1,message:"اكتب الاسم الظاهر."}}function ct(e){let t=e.trim().toLowerCase();return/^[a-z0-9_]{3,20}$/.test(t)?{ok:!0,value:t}:{ok:!1,message:"اسم المستخدم من ٣–٢٠: حروف إنجليزية وأرقام وشرطة سفلية."}}function Oe(e){let t=e.trim().toLowerCase();return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)?{ok:!0,value:t}:{ok:!1,message:"اكتب بريدًا إلكترونيًا صحيحًا."}}function dt(e){return e.length<8||!/[A-Za-z]/.test(e)||!/\d/.test(e)?{ok:!1,message:"كلمة المرور ٨ خانات على الأقل وتحتوي حرفًا ورقمًا."}:{ok:!0,value:e}}var Re="dass.product.v1.",Ft={language:"ar",appearance:"dass",effectsVolume:70,musicVolume:45,muted:!1,animations:!0,reducedMotion:!1,highContrast:!1,textScale:"normal",haptics:!0,confirmCritical:!0,autoReady:!1,productUpdates:!0,matchInvites:!0,friendInvites:!1,purchaseReceipts:!0,subscriptionReminders:!0,marketing:!1,profileVisibility:"players",activityVisibility:!1,recentPlayerVisibility:!1,analytics:!1,functionalCookies:!0},Te={displayName:"ضيف المجلس",username:"guest",avatar:"theme-original",frame:"theme-original"},Ht={ownedProductIds:["theme-original"],equipped:{theme:"theme-original"}},Pe={id:"demo_user_seed",displayName:"لاعب تجريبي",username:"demo_player",email:"demo@backfire.local",createdAt:"2026-01-01T00:00:00.000Z",plan:"free"};function ne(e){return JSON.parse(JSON.stringify(e))}function Ve(e){let t=globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;return`${e}_${t}`}function ee(e,t,r){try{let i=e.getItem(Re+t);return i?JSON.parse(i):ne(r)}catch{return ne(r)}}function K(e,t,r){e.setItem(Re+t,JSON.stringify(r))}function ce(e){if(!e.ok)throw new Error(e.message);return e.value}function X(e,t){return`${e}.${t?.id??"anonymous"}`}function Ot(e){let t=new Set,r=()=>{let a=n.getSession();for(let o of t)o(a)},i=()=>{let a=n.getSession();if(!a)throw new Error("سجّل الدخول أو تابع كضيف أولًا.");return a},n={mode:"demo",getSession:()=>ee(e,"session",null),subscribeToSessionChanges(a){return t.add(a),()=>t.delete(a)},async signIn(a,o){let l=ce(Oe(a));ce(dt(o));let d=ee(e,"identities",[]).find(I=>I.email===l)??(l===Pe.email?Pe:void 0);if(!d)throw new Error("بيانات الدخول غير صحيحة في وضع العرض. أنشئ حسابًا محليًا أولًا.");let x={id:d.id,mode:"demo",displayName:d.displayName,username:d.username,email:l,verified:!1,plan:d.plan,createdAt:d.createdAt};return K(e,"session",x),ee(e,X("profile",x),null)||K(e,X("profile",x),{...Te,displayName:x.displayName,username:x.username}),r(),ne(x)},async signUp(a){if(!a.acceptedTerms)throw new Error("وافق على الشروط وسياسة الخصوصية للمتابعة.");let o=ce(Qe(a.displayName)),l=ce(ct(a.username)),d=ce(Oe(a.email));ce(dt(a.password));let x=ee(e,"identities",[]);if(x.some(F=>F.email===d)||d===Pe.email)throw new Error("البريد مستخدم مسبقًا في هذا المتصفح.");if(x.some(F=>F.username===l)||l===Pe.username)throw new Error("اسم المستخدم مستخدم مسبقًا في هذا المتصفح.");let T=new Date().toISOString(),I=Ve("demo_user"),z={id:I,mode:"demo",displayName:o,username:l,email:d,verified:!1,plan:"free",createdAt:T};return x.push({id:I,displayName:o,username:l,email:d,createdAt:T,plan:"free"}),K(e,"identities",x),K(e,"session",z),K(e,X("profile",z),{...Te,displayName:o,username:l}),K(e,X("settings",z),Ft),K(e,X("inventory",z),Ht),r(),ne(z)},async continueAsGuest(a=Te.displayName){let o=ce(Qe(a)),l=Math.random().toString(36).slice(2,7),d={id:Ve("guest"),mode:"guest",displayName:o,username:`guest_${l}`,verified:!1,plan:"free",createdAt:new Date().toISOString()};return K(e,"session",d),K(e,X("profile",d),{...Te,displayName:o,username:d.username}),r(),ne(d)},async signOut(){e.removeItem(Re+"session"),r()},async requestPasswordReset(a){return ce(Oe(a)),{delivered:!1,demo:!0}},getProfile(){let a=n.getSession();return ee(e,X("profile",a),a?{...Te,displayName:a.displayName,username:a.username}:Te)},async updateProfile(a){let o=i(),d={...n.getProfile(),...a};a.displayName!==void 0&&(d.displayName=ce(Qe(a.displayName))),a.username!==void 0&&(d.username=ce(ct(a.username)));let x=ee(e,"identities",[]);if(x.some(z=>z.id!==o.id&&z.username===d.username)||o.id!==Pe.id&&d.username===Pe.username)throw new Error("اسم المستخدم مستخدم مسبقًا في هذا المتصفح.");K(e,X("profile",o),d);let T={...o,displayName:d.displayName,username:d.username};K(e,"session",T);let I=x.find(z=>z.id===o.id);return I&&(I.displayName=d.displayName,I.username=d.username,K(e,"identities",x)),r(),ne(d)},getSettings:()=>{let a=n.getSession();return{...Ft,...ee(e,X("settings",a),{})}},updateSettings(a){i();let o={...n.getSettings(),...a};return o.effectsVolume=Math.min(100,Math.max(0,Number(o.effectsVolume))),o.musicVolume=Math.min(100,Math.max(0,Number(o.musicVolume))),K(e,X("settings",n.getSession()),o),ne(o)},getInventory:()=>ee(e,X("inventory",n.getSession()),Ht),async equipProduct(a){i();let o=we(a);if(!o)throw new Error("العنصر غير موجود.");let l=n.getInventory();if(!l.ownedProductIds.includes(a))throw new Error("العنصر غير مملوك.");return l.equipped[o.category]=a,K(e,X("inventory",n.getSession()),l),ne(l)},async unequipProduct(a){i();let o=we(a);if(!o)throw new Error("العنصر غير موجود.");let l=n.getInventory();return l.equipped[o.category]!==a?l:(o.category==="theme"?l.equipped.theme="theme-original":delete l.equipped[o.category],K(e,X("inventory",n.getSession()),l),ne(l))},async createCheckout(a,o,l="month"){let d=i(),x=a==="product"?we(o):void 0,T=a==="plan"?Se(o):void 0;if(a==="product"&&(!x||x.comingSoon))throw new Error("هذا العنصر غير متاح للشراء.");if(a==="plan"&&(!T||T.id==="free"))throw new Error("هذه الباقة لا تحتاج إلى دفع.");let I=x?.price??(l==="year"?T?.yearly:T?.monthly);if(!I)throw new Error("سعر الاختيار غير متاح.");let z={id:Ve("demo_checkout"),ownerId:d.id,kind:a,referenceId:o,label:x?.name??T.name,price:I,status:"pending",demo:!0,createdAt:new Date().toISOString()};return K(e,`checkout.${z.id}`,z),ne(z)},getCheckout(a){return ee(e,`checkout.${a}`,null)},async completeDemoCheckout(a,o){let l=i(),d=n.getCheckout(a);if(!d)throw new Error("جلسة الدفع غير موجودة.");if(d.ownerId!==l.id)throw new Error("جلسة الدفع لا تخص هذا الحساب.");if(d.status!=="pending")return d;if(d.status=o,K(e,`checkout.${d.id}`,d),o==="succeeded"){if(d.kind==="product"){let I=n.getInventory();I.ownedProductIds.includes(d.referenceId)||I.ownedProductIds.push(d.referenceId),K(e,X("inventory",n.getSession()),I)}else{let I=i();K(e,"session",{...I,plan:d.referenceId});let z=ee(e,"identities",[]),F=z.find(ae=>ae.id===I.id);F&&(F.plan=d.referenceId,K(e,"identities",z)),r()}let x=n.getPurchaseHistory(),T={id:Ve("demo_receipt"),checkoutId:d.id,label:d.label,totalMinor:d.price.amountMinor,currency:d.price.currency,createdAt:new Date().toISOString(),demo:!0};x.unshift(T),K(e,X("receipts",n.getSession()),x)}return ne(d)},getPurchaseHistory:()=>ee(e,X("receipts",n.getSession()),[]),async cancelSubscription(){let a=i(),o={...a,plan:"free"};K(e,"session",o);let l=ee(e,"identities",[]),d=l.find(x=>x.id===a.id);return d&&(d.plan="free",K(e,"identities",l)),r(),ne(o)},getMatchHistory:()=>ee(e,X("matches",n.getSession()),[]),async saveSupportRequest(a){let o=a.subject.trim(),l=a.message.trim();if(o.length<3||o.length>100)throw new Error("عنوان الطلب من ٣ إلى ١٠٠ حرف.");if(l.length<10||l.length>2e3)throw new Error("التفاصيل من ١٠ إلى ٢٠٠٠ حرف.");a.email&&ce(Oe(a.email));let d={...a,subject:o,message:l,id:Ve("demo_support"),createdAt:new Date().toISOString(),delivery:"local-only"},x=ee(e,"support",[]);return x.unshift(d),K(e,"support",x),ne(d)},async deleteLocalAccount(a){if(a.trim()!=="احذف حسابي")throw new Error("اكتب «احذف حسابي» للتأكيد.");let o=i();for(let d of["profile","settings","inventory","receipts","matches"])e.removeItem(Re+X(d,o));let l=ee(e,"identities",[]).filter(d=>d.id!==o.id);K(e,"identities",l),e.removeItem(Re+"support"),e.removeItem(Re+"session"),r()}};return n}function Vt(){let e=()=>{throw new Error("خدمات الحساب والدفع غير موصولة في هذا الإصدار.")};return{mode:"unavailable",getSession:()=>null,subscribeToSessionChanges:()=>()=>{},signIn:async()=>e(),signUp:async()=>e(),continueAsGuest:async()=>e(),signOut:async()=>{},requestPasswordReset:async()=>e(),getProfile:e,updateProfile:async()=>e(),getSettings:e,updateSettings:e,getInventory:e,equipProduct:async()=>e(),unequipProduct:async()=>e(),createCheckout:async()=>e(),getCheckout:()=>null,completeDemoCheckout:async()=>e(),getPurchaseHistory:()=>[],cancelSubscription:async()=>e(),getMatchHistory:()=>[],saveSupportRequest:async()=>e(),deleteLocalAccount:async()=>e()}}var pt=new Map,Tr={getItem:e=>pt.get(e)??null,setItem:(e,t)=>{pt.set(e,t)},removeItem:e=>{pt.delete(e)}},Pr=typeof localStorage>"u"?Tr:localStorage,Ut=!0,R=Ut?Ot(Pr):Vt(),Kt=Ut;var Rr="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",Ir="٠١٢٣٤٥٦٧٨٩",Br="۰۱۲۳۴۵۶۷۸۹";function Je(e){return String(e??"").trim().replace(/[\s-]+/g,"").replace(/[٠-٩]/g,t=>String(Ir.indexOf(t))).replace(/[۰-۹]/g,t=>String(Br.indexOf(t))).toUpperCase()}function Gt(e){let t=Je(e);return t.length===8&&[...t].every(r=>Rr.includes(r))}var ut=new Set(["/store","/pricing","/login","/signup","/forgot-password","/reset-password","/verify-email","/session-ended","/store/product","/checkout/result","/account","/account/profile","/account/settings","/account/inventory","/account/history","/account/history/match","/account/achievements","/account/billing","/checkout","/support","/faq","/contact","/report-player","/about","/credits","/status","/changelog","/invite","/legal/privacy","/legal/terms","/legal/refunds","/legal/cookies"]),O=Le,_=e=>document.querySelector(e);function j(e,t,r,i,n=""){return`<main id="main-content" class="product-page" tabindex="-1">
    <header class="product-hero"><div><span class="eyebrow">${e}</span><h1>${t}</h1><p>${r}</p></div>${n}</header>
    ${Kt?zr():Dr()}
    ${i}
  </main>`}function zr(){return'<aside class="demo-banner" role="note"><span class="demo-dot"></span><div><b>وضع العرض المحلي</b><span>الحسابات والمشتريات محفوظة على هذا المتصفح فقط. لا يوجد دفع أو إرسال بريد حقيقي.</span></div></aside>'}function Dr(){return'<aside class="demo-banner unavailable" role="alert"><span class="demo-dot"></span><div><b>الخدمات التجارية غير متصلة</b><span>التصفح متاح، لكن الحساب والدفع يحتاجان مزود إنتاج.</span></div></aside>'}function N(e,t="ok"){let r=_("#product-notice");r&&(r.className=`product-notice ${t}`,r.textContent=e,r.removeAttribute("hidden"),r.scrollIntoView({behavior:"smooth",block:"nearest"}))}function Z(e){return e instanceof Error?e.message:"تعذر إكمال العملية."}function me(e,t){e.setAttribute("aria-busy",String(t));let r=e.querySelector('button[type="submit"]');r&&(t?(r.dataset.label=r.textContent??"",r.textContent="جاري التنفيذ…"):r.dataset.label&&(r.textContent=r.dataset.label),r.disabled=t)}function xe(e,t=""){return e?null:`<section class="empty-state panel"><span class="empty-glyph">◇</span><h2>تحتاج حسابًا محليًا</h2><p>سجّل دخولك في وضع العرض أو تابع كضيف للوصول لهذه الصفحة.</p><a class="btn primary" data-link="${t?`/login?next=${encodeURIComponent(t)}`:"/login"}">دخول أو متابعة كضيف</a></section>`}function Yt(){let e=new URLSearchParams(location.search).get("next")??"",t=e.split("?")[0]??"";return t.startsWith("/")&&ut.has(t)?e:"/account/profile"}function Ie(e){return`<nav class="account-tabs" aria-label="صفحات الحساب">${[["profile","/account/profile","الملف"],["inventory","/account/inventory","المقتنيات"],["history","/account/history","المباريات"],["achievements","/account/achievements","الإنجازات"],["billing","/account/billing","الفوترة"],["settings","/account/settings","الإعدادات"]].map(([r,i,n])=>`<a data-link="${i}" class="${e===r?"on":""}">${n}</a>`).join("")}</nav>`}function te(e,t,r="text",i="",n=""){return`<label class="field"><span>${t}</span><input class="input" name="${e}" type="${r}" value="${O(i)}" ${n}></label>`}function qr(){let e=R.getSession();return{active:"account",title:"تسجيل الدخول",description:"الدخول إلى حساب BACKFIRE التجريبي.",html:e?j("الحساب","أهلًا "+O(e.displayName),"جلستك المحلية جاهزة.",`<section class="auth-card panel"><div id="product-notice" hidden></div><p class="muted">${e.mode==="guest"?"أنت داخل كضيف.":`الحساب التجريبي: ${O(e.email??"")}`}</p><a class="btn primary wide" data-link="/account/profile">افتح حسابي</a><button class="btn wide" id="logout">تسجيل الخروج</button></section>`):j("الحساب","ارجع للعبة","دخول تجريبي محلي لا يرسل بيانات إلى خادم.",`<section class="auth-layout"><form id="login-form" class="auth-card panel"><div id="product-notice" role="status" aria-live="polite" hidden></div>${te("email","البريد الإلكتروني","email","",'autocomplete="email" required')}${te("password","كلمة المرور","password","",'data-secret autocomplete="current-password" minlength="8" required')}<div class="demo-credential"><span>حساب العرض الجاهز</span><code dir="ltr">demo@backfire.local · demoPass8</code></div><div class="form-options"><label class="check-row"><input name="remember" type="checkbox" checked><span>تذكر الجلسة على هذا الجهاز</span></label><button class="secret-toggle" type="button">إظهار كلمة المرور</button></div><button class="btn primary wide" type="submit">دخول تجريبي</button><a data-link="/forgot-password" class="text-link">نسيت كلمة المرور؟</a></form><aside class="auth-side"><span class="auth-seal">BF</span><h2>ما عندك حساب؟</h2><p>أنشئ ملفًا محليًا، أو ادخل كضيف من دون بريد.</p><a class="btn" data-link="/signup">إنشاء حساب تجريبي</a><button id="guest-login" class="btn ghost">المتابعة كضيف</button></aside></section>`),bind(r){Xt(),_("#logout")?.addEventListener("click",async()=>{await R.signOut(),r("/")}),_("#guest-login")?.addEventListener("click",async i=>{i.currentTarget.disabled=!0;try{await R.continueAsGuest(),r(Yt())}catch(n){N(Z(n),"error"),i.currentTarget.disabled=!1}}),_("#login-form")?.addEventListener("submit",async i=>{i.preventDefault();let n=i.currentTarget;me(n,!0);let a=new FormData(n);try{await R.signIn(String(a.get("email")??""),String(a.get("password")??"")),r(Yt())}catch(o){N(Z(o),"error")}finally{me(n,!1)}})}}}function _r(){return{active:"account",title:"إنشاء حساب",description:"إنشاء حساب BACKFIRE تجريبي محلي.",html:j("حساب جديد","سمّ نفسك","البيانات تبقى على هذا الجهاز في وضع العرض.",`<form id="signup-form" class="auth-card panel form-grid"><div id="product-notice" role="status" aria-live="polite" hidden></div>${te("displayName","الاسم الظاهر","text","",'maxlength="24" autocomplete="name" required aria-describedby="name-help"')}<small id="name-help" class="field-help">حتى ٢٤ حرفًا. لا نسمح بالترميز أو محارف التحكم.</small>${te("username","اسم المستخدم","text","",'maxlength="20" pattern="[a-zA-Z0-9_]{3,20}" dir="ltr" required aria-describedby="username-help"')}<small id="username-help" class="field-help">٣–٢٠ من الحروف الإنجليزية والأرقام والشرطة السفلية.</small>${te("email","البريد الإلكتروني","email","",'autocomplete="email" required')}${te("password","كلمة المرور","password","",'data-secret minlength="8" autocomplete="new-password" required aria-describedby="password-help"')}${te("confirmPassword","تأكيد كلمة المرور","password","",'data-secret minlength="8" autocomplete="new-password" required')}<small id="password-help" class="field-help">٨ خانات على الأقل، وتتضمن حرفًا ورقمًا.</small><button class="secret-toggle" type="button">إظهار كلمتي المرور</button><label class="check-row"><input name="terms" type="checkbox" required><span>أوافق على <a data-link="/legal/terms">الشروط</a> و<a data-link="/legal/privacy">الخصوصية</a>.</span></label><button class="btn primary wide" type="submit">أنشئ الحساب التجريبي</button><p class="form-foot">عندك حساب؟ <a data-link="/login">سجّل الدخول</a></p></form>`),bind(e){Xt(),_("#signup-form")?.addEventListener("submit",async t=>{t.preventDefault();let r=t.currentTarget;me(r,!0);let i=new FormData(r);try{if(String(i.get("password")??"")!==String(i.get("confirmPassword")??""))throw new Error("كلمتا المرور غير متطابقتين.");await R.signUp({displayName:String(i.get("displayName")??""),username:String(i.get("username")??""),email:String(i.get("email")??""),password:String(i.get("password")??""),acceptedTerms:i.get("terms")==="on"}),e("/account/profile")}catch(n){N(Z(n),"error")}finally{me(r,!1)}})}}}function Xt(){_(".secret-toggle")?.addEventListener("click",e=>{let t=document.querySelectorAll("[data-secret]"),r=[...t].some(i=>i.type==="password");t.forEach(i=>{i.type=r?"text":"password"}),e.currentTarget.textContent=r?"إخفاء كلمة المرور":"إظهار كلمة المرور"})}function jr(){return{active:"account",title:"استعادة كلمة المرور",description:"توضيح استعادة كلمة المرور في النسخة التجريبية.",html:j("استعادة الحساب","نسيت كلمة المرور؟","لن نرسل بريدًا وهميًا. مزود البريد غير موصول في وضع العرض.",`<form id="reset-form" class="auth-card panel"><div id="product-notice" hidden></div>${te("email","البريد الإلكتروني","email","",'required autocomplete="email"')}<button class="btn primary wide" type="submit">تحقق من الطلب</button><a class="text-link" data-link="/login">العودة للدخول</a></form>`),bind(){_("#reset-form")?.addEventListener("submit",async e=>{e.preventDefault();let t=e.currentTarget;me(t,!0);let r=new FormData(t);try{await R.requestPasswordReset(String(r.get("email")??"")),N("البريد صحيح، لكن لم يُرسل شيء لأن مزود البريد غير موصول في وضع العرض.")}catch(i){N(Z(i),"error")}finally{me(t,!1)}})}}}function Nr(e){return e==="/session-ended"?{active:"account",title:"انتهت الجلسة",description:"انتهت جلسة حساب BACKFIRE.",html:j("أمان الحساب","انتهت الجلسة","لم نحتفظ بعملية معلّقة. ادخل مرة ثانية للمتابعة.",'<section class="empty-state panel"><span class="empty-glyph">⌁</span><h2>سجّل دخولك من جديد</h2><p>في مزود الإنتاج ستنتهي الجلسة عند الإلغاء أو انتهاء صلاحية الرمز. وضع العرض المحلي لا يدّعي دورة رموز خادم.</p><a class="btn primary" data-link="/login">تسجيل الدخول</a></section>')}:e==="/verify-email"?{active:"account",title:"تأكيد البريد",description:"حالة تأكيد بريد حساب BACKFIRE.",html:j("تأكيد البريد","البريد غير موثّق","مزود البريد غير موصول، لذلك لن نرسل رسالة وهمية.",'<section class="empty-state panel"><span class="empty-glyph">✉</span><h2>التأكيد غير متاح في وضع العرض</h2><p>الحساب المحلي يبقى بعلامة «غير موثّق». عند توصيل مزود الهوية ستُرسل الروابط وتُتحقق على الخادم.</p><a class="btn" data-link="/account/profile">العودة للملف</a></section>')}:{active:"account",title:"إعادة تعيين كلمة المرور",description:"إعادة تعيين كلمة مرور BACKFIRE.",html:j("استعادة الحساب","رابط إعادة التعيين غير نشط","هذه الشاشة موجودة لحالة الرابط، لكنها لن تغير كلمة مرور من دون مزود هوية.",'<section class="empty-state panel"><span class="empty-glyph">◇</span><h2>لا يوجد رمز استعادة صالح</h2><p>اطلب رابطًا بعد توصيل خدمة البريد والهوية. لم نقرأ أو نقبل أي رمز من الرابط في وضع العرض.</p><a class="btn primary" data-link="/forgot-password">العودة للاستعادة</a></section>')}}function Fr(e,t){let r=e.comingSoon?'<button class="btn sm" disabled>قريبًا</button>':t.has(e.id)?`<a class="btn sm" data-link="/account/inventory">${e.price.amountMinor===0?"ضمن حسابك":"مملوك"}</a>`:`<a class="btn primary sm" data-link="/checkout?kind=product&id=${e.id}">اقتناء</a>`;return`<article class="product-card" data-category="${e.category}" data-name="${O(e.name.toLowerCase())}" data-price="${e.price.amountMinor}"><a class="product-art" style="--accent:${e.accent}" data-link="/store/product?id=${e.id}" aria-label="معاينة ${O(e.name)}"><span>${O(e.glyph)}</span></a><div class="product-card-copy"><span class="product-type">${Ue(e.category)}</span><h2><a data-link="/store/product?id=${e.id}">${O(e.name)}</a></h2><p>${O(e.description)}</p><div class="product-card-foot"><b>${ve(e.price)}</b><div><a class="btn sm ghost" data-link="/store/product?id=${e.id}">معاينة</a>${r}</div></div></div></article>`}function Ue(e){return{theme:"ثيم",background:"خلفية",avatar:"صورة",frame:"إطار",winner:"فوز",reveal:"كشف",seasonal:"موسمي"}[e]}function Hr(){let e=new Set(R.getSession()?R.getInventory().ownedProductIds:["theme-original"]);return{active:"store",title:"المتجر",description:"مظاهر وتجارب بصرية اختيارية للعبة BACKFIRE.",html:j("متجر BACKFIRE","خلّ الجلسة تشبهكم","مظاهر ومؤثرات اختيارية فقط — لا أفضلية لعب ولا صناديق عشوائية.",`<section class="catalog-tools"><div class="filter-pills" role="group" aria-label="تصفية المتجر"><button class="on" data-filter="all">الكل</button><button data-filter="theme">الثيمات</button><button data-filter="avatar">الملف</button><button data-filter="winner">المؤثرات</button></div><div class="catalog-inputs"><label><span class="sr-only">ابحث في المتجر</span><input id="store-search" class="input" type="search" placeholder="ابحث بالاسم"></label><label><span class="sr-only">ترتيب المتجر</span><select id="store-sort" class="input"><option value="featured">الترتيب المقترح</option><option value="low">السعر: الأقل</option><option value="high">السعر: الأعلى</option></select></label></div><p class="catalog-note">الأسعار تشمل الضريبة · الدفع الحقيقي غير مفعّل</p></section><div id="store-empty" class="empty-state panel compact" hidden><h2>ما لقينا هذا العنصر</h2><p>غيّر البحث أو افتح فئة ثانية.</p></div><section class="product-grid" id="product-grid">${He.map(t=>Fr(t,e)).join("")}</section>`),bind(){let t="all",r=()=>{let i=(_("#store-search")?.value??"").trim().toLowerCase(),n=0;document.querySelectorAll("[data-category]").forEach(o=>{o.hidden=t!=="all"&&o.dataset.category!==t||!(o.dataset.name??"").includes(i),o.hidden||(n+=1)});let a=_("#store-empty");a&&a.toggleAttribute("hidden",n!==0)};document.querySelectorAll("[data-filter]").forEach(i=>i.addEventListener("click",()=>{document.querySelectorAll("[data-filter]").forEach(n=>n.classList.toggle("on",n===i)),t=i.dataset.filter??"all",r()})),_("#store-search")?.addEventListener("input",r),_("#store-sort")?.addEventListener("change",i=>{let n=_("#product-grid");if(!n)return;let a=[...n.querySelectorAll("[data-price]")],o=i.currentTarget.value;o!=="featured"&&a.sort((l,d)=>Number(l.dataset.price)-Number(d.dataset.price)||(l.dataset.name??"").localeCompare(d.dataset.name??"","ar")),o==="high"&&a.reverse(),a.forEach(l=>n.append(l))})}}}function Or(e){let t=we(e.get("id")??"");if(!t)return mt("العنصر غير موجود","ارجع للمتجر واختر عنصرًا من الكتالوج.");let r=R.getSession()?R.getInventory():null,i=r?.ownedProductIds.includes(t.id)??t.price.amountMinor===0,n=r?.equipped[t.category]===t.id,a=t.comingSoon?'<button class="btn primary" disabled>قريبًا</button>':i?`<button id="detail-equip" class="btn primary" ${n?"disabled":""}>${n?"مفعّل الآن":"تفعيل العنصر"}</button>`:`<a class="btn primary" data-link="/checkout?kind=product&id=${t.id}">اقتناء تجريبي</a>`;return{active:"store",title:t.name,description:t.description,html:j("تفاصيل العنصر",O(t.name),O(t.description),`<section class="product-detail"><div class="product-detail-art panel" style="--accent:${t.accent}"><span>${O(t.glyph)}</span><i>معاينة بصرية تمثيلية</i></div><div class="product-detail-copy panel"><span class="product-type">${Ue(t.category)}</span><h2>${ve(t.price)}</h2><dl><div><dt>الحالة</dt><dd>${t.comingSoon?"قيد التجهيز":i?"مملوك":"متاح"}</dd></div><div><dt>الفئة</dt><dd>${Ue(t.category)}</dd></div><div><dt>الأثر على اللعب</dt><dd>تجميلي فقط</dd></div></dl>${a}<p>لا يمنح العنصر نقاطًا أو قرارات أو فرصة فوز إضافية.</p><a class="text-link" data-link="/store">العودة للمتجر</a></div></section>`),bind(o,l){_("#detail-equip")?.addEventListener("click",async()=>{try{await R.equipProduct(t.id),l()}catch(d){N(Z(d),"error")}})}}}function Vr(e){let t=R.getSession()?.plan===e.id,r=e.monthly?ve(e.monthly):"مجاني",i=e.yearly?ve(e.yearly):"مجاني",n=t?'<button class="btn wide" disabled>باقتك الحالية</button>':e.id==="free"?'<a class="btn wide" data-link="/create">ابدأ الآن</a>':`<a class="btn ${e.recommended?"primary":""} wide price-action" data-plan="${e.id}" data-link="/checkout?kind=plan&id=${e.id}&interval=month">اختر الباقة</a>`;return`<article class="plan-card ${e.recommended?"recommended":""} ${t?"current":""}">${t?'<span class="plan-badge current">الحالية</span>':e.recommended?'<span class="plan-badge">الأوضح للمجالس</span>':""}<div><span class="product-type">${e.id==="free"?"الأساسي":"اشتراك"}</span><h2>${O(e.name)}</h2><p>${O(e.description)}</p></div><div class="plan-price"><b data-month="${r}" data-year="${i}">${r}</b><span class="plan-cycle">${e.id==="free"?"دائمًا":"شهريًا"}</span></div><ul>${e.features.map(a=>`<li>${O(a)}</li>`).join("")}</ul>${n}</article>`}function Ur(){return{active:"pricing",title:"الأسعار",description:"باقات BACKFIRE الشفافة من دون أفضلية لعب.",html:j("العضوية","اللعبة كاملة… والتخصيص اختياري","النسخة المجانية تشمل اللعب الأساسي كاملًا. العضوية تضيف مظهرًا وتنظيمًا فقط.",`<div class="billing-toggle" role="group" aria-label="دورة الفوترة"><button class="on" data-cycle="month">شهري</button><button data-cycle="year">سنوي <span>وفر شهرين</span></button></div><section class="plans-grid">${lt.map(Vr).join("")}</section><section class="pricing-trust"><h2>وعدنا التجاري</h2><div><p><b>لا ادفع لتفوز</b><span>كل القرارات والنتائج متساوية.</span></p><p><b>لا تجديد مخفي</b><span>السعر والدورة ظاهران قبل التأكيد.</span></p><p><b>لا شراء عشوائي</b><span>تعرف بالضبط وش تقتني.</span></p></div></section><section class="plan-compare panel"><h2>مقارنة سريعة</h2><div><span>اللعبة الأساسية</span><b>كل الباقات</b></div><div><span>ميزات الوصول</span><b>كل الباقات</b></div><div><span>الثيمات والإطارات</span><b>بلس والمناسبات</b></div><div><span>هوية مناسبة مخصصة</span><b>المناسبات</b></div></section><section class="faq-list"><h2>أسئلة الفوترة</h2><details><summary>هل يتم الخصم الآن؟</summary><p>لا. المزود الحالي محلي وتجريبي، ولا يطلب بطاقة أو يخصم مبلغًا.</p></details><details><summary>كيف ألغي أو أخفّض الباقة؟</summary><p>تظهر واجهة الإدارة في صفحة الفوترة، لكن الإلغاء والتجديد الحقيقيين يحتاجان بوابة مزود الدفع.</p></details><details><summary>هل السعر شامل الضريبة؟</summary><p>بيانات الكتالوج الحالية معنونة بأنها شاملة الضريبة. يجب تأكيد الفواتير والسياسة مع مزود الدفع قبل البيع.</p></details></section>`),bind(){document.querySelectorAll("[data-cycle]").forEach(e=>e.addEventListener("click",()=>{let t=e.dataset.cycle;document.querySelectorAll("[data-cycle]").forEach(r=>r.classList.toggle("on",r===e)),document.querySelectorAll(".plan-price b").forEach(r=>{r.textContent=r.dataset[t]??""}),document.querySelectorAll(".plan-cycle").forEach(r=>{r.textContent!=="دائمًا"&&(r.textContent=t==="year"?"سنويًا":"شهريًا")}),document.querySelectorAll(".price-action").forEach(r=>{r.dataset.link=`/checkout?kind=plan&id=${r.dataset.plan}&interval=${t}`})}))}}}function Zt(){let e=R.getSession(),t=xe(e);if(t)return{active:"account",title:"الملف الشخصي",description:"ملف حساب BACKFIRE.",html:j("حسابي","الملف الشخصي","إدارة هويتك داخل BACKFIRE.",t)};let r=R.getProfile(),i=new Date(e.createdAt).toLocaleDateString("ar-SA",{year:"numeric",month:"long",day:"numeric"});return{active:"account",title:"الملف الشخصي",description:"إدارة ملف حساب BACKFIRE.",html:j("حسابي","الملف الشخصي","اسمك وهويتك أمام لاعبي المجلس.",`${Ie("profile")}<section class="account-grid"><aside class="profile-preview panel"><div class="profile-avatar">${O(r.displayName.slice(0,1))}</div><h2>${O(r.displayName)}</h2><span>@${O(r.username)}</span><div class="profile-badges"><i>${e.mode==="guest"?"ضيف محلي":"حساب تجريبي"}</i><i>${e.plan==="free"?"مجلس":O(Se(e.plan)?.name??"")}</i>${e.verified?'<i class="verified">موثّق</i>':'<a data-link="/verify-email">غير موثّق</a>'}</div><small>منضم منذ ${i}</small></aside><form id="profile-form" class="account-form panel"><div id="product-notice" role="status" aria-live="polite" hidden></div>${te("displayName","الاسم الظاهر","text",r.displayName,'maxlength="24" required')}${te("username","اسم المستخدم","text",r.username,'maxlength="20" dir="ltr" required')}<p class="field-help">وضع العرض يفحص التكرار داخل هذا المتصفح. الإنتاج يحتاج فحصًا مركزيًا وطبقة إشراف على الأسماء.</p><button class="btn primary" type="submit">حفظ التغييرات</button><a class="btn" data-link="/account/inventory">اختيار الصورة والإطار والمظهر</a><button class="btn danger-outline" id="logout" type="button">تسجيل الخروج</button></form></section><section class="profile-stats panel"><header><div><h2>الإحصاءات</h2><p>لا توجد مزامنة مباريات لهذا الحساب بعد.</p></div><a data-link="/account/history">سجل المباريات</a></header><div>${[["المباريات","٠"],["الفوز","٠"],["الخسارة","٠"],["نسبة الفوز","—"],["السلسلة الحالية","٠"],["أفضل سلسلة","٠"]].map(([n,a])=>`<p><b>${a}</b><span>${n}</span></p>`).join("")}</div><footer>هذه أصفار حقيقية لحساب بلا سجل، وليست بيانات عيّنة.</footer></section>`),bind(n,a){_("#profile-form")?.addEventListener("submit",async o=>{o.preventDefault();let l=o.currentTarget;me(l,!0);let d=new FormData(l);try{await R.updateProfile({displayName:String(d.get("displayName")??""),username:String(d.get("username")??"")}),N("تم حفظ الملف."),setTimeout(a,350)}catch(x){N(Z(x),"error")}finally{me(l,!1)}}),_("#logout")?.addEventListener("click",async()=>{await R.signOut(),n("/")})}}}function Kr(){let e=R.getSession(),t=xe(e);if(t)return{active:"account",title:"المقتنيات",description:"مقتنيات حساب BACKFIRE.",html:j("حسابي","المقتنيات","العناصر المملوكة والمفعّلة.",t)};let r=R.getInventory(),i=He.filter(n=>r.ownedProductIds.includes(n.id));return{active:"account",title:"المقتنيات",description:"إدارة مقتنيات BACKFIRE.",html:j("حسابي","المقتنيات","فعّل مظهرًا واحدًا من كل فئة.",`${Ie("inventory")}<div id="product-notice" role="status" aria-live="polite" hidden></div><section class="inventory-grid">${i.map(n=>{let a=r.equipped[n.category]===n.id;return`<article class="inventory-item panel"><div class="inventory-glyph" style="--accent:${n.accent}">${O(n.glyph)}</div><div><span>${Ue(n.category)}</span><h2>${O(n.name)}</h2></div><button class="btn sm ${a?"unequip":"equip"}" data-product="${n.id}" ${n.id==="theme-original"&&a?"disabled":""}>${a?n.id==="theme-original"?"الأساسي":"إلغاء التفعيل":"تفعيل"}</button></article>`}).join("")}</section>${i.length<He.length?'<div class="account-nudge"><p>تبغى خيارات أكثر للمجلس؟</p><a class="btn" data-link="/store">تصفح المتجر</a></div>':""}`),bind(n,a){document.querySelectorAll(".equip").forEach(o=>o.addEventListener("click",async()=>{try{await R.equipProduct(o.dataset.product),N("تم تفعيل العنصر."),setTimeout(a,300)}catch(l){N(Z(l),"error")}})),document.querySelectorAll(".unequip").forEach(o=>o.addEventListener("click",async()=>{try{await R.unequipProduct(o.dataset.product),N("تم إلغاء تفعيل العنصر."),setTimeout(a,300)}catch(l){N(Z(l),"error")}}))}}}function Gr(){let e=R.getSession(),t=xe(e);if(t)return{active:"account",title:"الإعدادات",description:"إعدادات حساب BACKFIRE.",html:j("حسابي","الإعدادات","التحكم بالتجربة والخصوصية.",t)};let r=R.getSettings(),i=(n,a,o)=>`<label class="setting-row"><span><b>${a}</b><small>${o}</small></span><input type="checkbox" name="${n}" ${r[n]===!0||n==="textScale"&&r.textScale==="large"?"checked":""}></label>`;return{active:"account",title:"الإعدادات",description:"إعدادات تجربة وخصوصية BACKFIRE.",html:j("حسابي","الإعدادات","كل إعداد واضح ويُحفظ على هذا الجهاز.",`${Ie("settings")}<form id="settings-form"><div id="product-notice" role="status" aria-live="polite" hidden></div><section class="settings-section panel"><h2>عام</h2><label class="select-row"><span><b>اللغة</b><small>واجهة عربية كاملة حاليًا.</small></span><select class="input" disabled><option>العربية</option></select></label><label class="select-row"><span><b>المظهر</b><small>هوية دسّ الليلية هي المظهر المصمم بالكامل.</small></span><select class="input" disabled><option>دسّ الأصلي</option></select></label>${i("highContrast","تباين مرتفع","زيادة وضوح الحدود والنصوص.")}${i("textScale","نص أكبر","تكبير نصوص صفحات المنتج.")}</section><section class="settings-section panel"><h2>الصوت والحركة</h2>${i("muted","كتم الصوت","إيقاف مؤثرات الموقع.")}${i("animations","الحركات","تشغيل انتقالات الواجهة.")}${i("reducedMotion","تقليل الحركة","تخفيف المؤثرات المستمرة.")}${i("haptics","الاهتزاز","ردود فعل لمسية على الجوال عند دعمها.")}<label class="range-row"><span>صوت المؤثرات <output>${r.effectsVolume}%</output></span><input name="effectsVolume" type="range" min="0" max="100" value="${r.effectsVolume}"></label><label class="range-row"><span>صوت الموسيقى <output>${r.musicVolume}%</output></span><input name="musicVolume" type="range" min="0" max="100" value="${r.musicVolume}"></label></section><section class="settings-section panel"><h2>اللعب</h2>${i("confirmCritical","تأكيد القرارات الحرجة","خطوة تأكيد قبل البيع أو القرار النهائي.")}${i("autoReady","استعداد تلقائي","غير مفعّل افتراضيًا حتى لا تبدأ بالغلط.")}<p class="field-help">تفضيلات المضيف والغرفة تحتاج ربط الحساب بالمضيف قبل تفعيلها.</p></section><section class="settings-section panel"><h2>التنبيهات</h2>${i("productUpdates","تحديثات المنتج","إشعارات محلية عن النسخ الجديدة.")}${i("matchInvites","دعوات المباريات","جاهزة لخدمة الدعوات المستقبلية.")}${i("friendInvites","دعوات اللاعبين السابقين","لا يوجد إرسال خارجي في وضع العرض.")}${i("purchaseReceipts","إيصالات الشراء","إيصالات العرض تظهر محليًا.")}${i("subscriptionReminders","تذكير الاشتراك","يتطلب خدمة اشتراك وتنبيهات.")}${i("marketing","رسائل تسويقية","غير مفعّلة افتراضيًا.")}</section><section class="settings-section panel"><h2>الخصوصية وملفات الارتباط</h2><label class="select-row"><span><b>ظهور الملف</b><small>اختيار محلي حتى تتوفر خدمة الملفات.</small></span><select class="input" name="profileVisibility"><option value="private" ${r.profileVisibility==="private"?"selected":""}>خاص</option><option value="players" ${r.profileVisibility==="players"?"selected":""}>لاعبو المجلس</option><option value="public" ${r.profileVisibility==="public"?"selected":""}>عام</option></select></label>${i("activityVisibility","إظهار النشاط","غير مفعّل افتراضيًا.")}${i("recentPlayerVisibility","الظهور للاعبين السابقين","جاهز لخدمة الدعوات المستقبلية.")}${i("analytics","تحليلات الاستخدام","غير مفعّلة في وضع العرض.")}${i("functionalCookies","تخزين وظيفي","يستخدم الموقع التخزين المحلي لتفضيلات العرض.")}</section><button class="btn primary" type="submit">حفظ الإعدادات</button></form><section class="settings-section account-actions panel"><h2>الحساب والبيانات</h2><div><span><b>تغيير البريد أو كلمة المرور</b><small>يتطلب مزود هوية موصولًا.</small></span><button class="btn sm" disabled>غير متاح</button></div><div><span><b>الحسابات المتصلة</b><small>لا توجد موفّرات خارجية.</small></span><button class="btn sm" disabled>لا يوجد</button></div><div><span><b>تصدير البيانات</b><small>البيانات التجريبية موجودة في المتصفح فقط.</small></span><button id="export-local" class="btn sm">تنزيل نسخة محلية</button></div><div><span><b>الخروج من كل الجلسات</b><small>لا توجد جلسات خادم في وضع العرض.</small></span><button class="btn sm" disabled>غير متاح</button></div></section><section class="danger-zone panel"><h2>حذف البيانات المحلية</h2><p>يمسح الحساب والمقتنيات والإعدادات التجريبية من هذا المتصفح فقط.</p>${te("delete-confirm","اكتب: احذف حسابي")}<div class="danger-actions"><button id="delete-account" class="btn danger-outline">حذف البيانات</button><button id="cancel-delete" class="btn ghost">إلغاء</button></div></section>`),bind(n){document.querySelectorAll('input[type="range"]').forEach(a=>a.addEventListener("input",()=>{let o=a.closest("label")?.querySelector("output");o&&(o.textContent=`${a.value}%`)})),_("#settings-form")?.addEventListener("submit",a=>{a.preventDefault();let o=a.currentTarget,l=new FormData(o);try{R.updateSettings({muted:l.get("muted")==="on",animations:l.get("animations")==="on",reducedMotion:l.get("reducedMotion")==="on",haptics:l.get("haptics")==="on",confirmCritical:l.get("confirmCritical")==="on",autoReady:l.get("autoReady")==="on",productUpdates:l.get("productUpdates")==="on",matchInvites:l.get("matchInvites")==="on",friendInvites:l.get("friendInvites")==="on",purchaseReceipts:l.get("purchaseReceipts")==="on",subscriptionReminders:l.get("subscriptionReminders")==="on",marketing:l.get("marketing")==="on",activityVisibility:l.get("activityVisibility")==="on",recentPlayerVisibility:l.get("recentPlayerVisibility")==="on",analytics:l.get("analytics")==="on",functionalCookies:l.get("functionalCookies")==="on",effectsVolume:Number(l.get("effectsVolume")),musicVolume:Number(l.get("musicVolume")),highContrast:l.get("highContrast")==="on",textScale:l.get("textScale")==="on"?"large":"normal",profileVisibility:l.get("profileVisibility")}),N("تم حفظ الإعدادات.")}catch(d){N(Z(d),"error")}}),_("#export-local")?.addEventListener("click",()=>{let a=JSON.stringify({exportedAt:new Date().toISOString(),demo:!0,session:R.getSession(),profile:R.getProfile(),settings:R.getSettings(),inventory:R.getInventory(),receipts:R.getPurchaseHistory()},null,2),o=document.createElement("a");o.href=URL.createObjectURL(new Blob([a],{type:"application/json"})),o.download="backfire-demo-data.json",o.click(),URL.revokeObjectURL(o.href)}),_("#delete-account")?.addEventListener("click",async()=>{try{await R.deleteLocalAccount(_('[name="delete-confirm"]')?.value??""),n("/")}catch(a){N(Z(a),"error")}}),_("#cancel-delete")?.addEventListener("click",()=>{let a=_('[name="delete-confirm"]');a&&(a.value=""),N("أُلغي الحذف ولم تتغير البيانات.")})}}}function Yr(){let e=R.getSession(),t=xe(e),r=e?R.getMatchHistory():[],i=t??`${Ie("history")}${r.length?`<section class="history-list">${r.map(n=>`<a class="panel" data-link="/account/history/match?id=${encodeURIComponent(n.id)}"><b>${O(n.roomLabel)}</b><span>${new Date(n.playedAt).toLocaleDateString("ar-SA")}</span></a>`).join("")}</section>`:'<section class="empty-state panel"><span class="empty-glyph">↗</span><h2>ما فيه مباريات محفوظة</h2><p>المباريات الحالية لا تُنسب إلى الحساب بعد. لن نعرض سجلًا مختلقًا.</p><a class="btn primary" data-link="/create">ابدأ مباراة</a></section><section class="history-empty-grid"><article class="panel"><h2>اللاعبون السابقون</h2><p>لا توجد بيانات موثوقة للدعوة أو الحظر. ستظهر هنا بعد ربط هوية اللاعب بالمباراة.</p></article><article class="panel"><h2>الغرف السابقة</h2><p>لا نحفظ أكواد الغرف المنتهية في المتصفح، ولا نعيد فتح غرفة مدمرة.</p></article></section>'}`;return{active:"account",title:"سجل المباريات",description:"سجل مباريات حساب BACKFIRE.",html:j("حسابي","سجل المباريات","نتائجك عندما تتوفر مزامنة الحساب.",i)}}function Wr(e){let t=R.getSession(),r=xe(t);if(r)return{active:"account",title:"تفاصيل المباراة",description:"تفاصيل مباراة BACKFIRE.",html:j("حسابي","تفاصيل المباراة","ملخص آمن بعد نهاية اللعبة.",r)};let i=e.get("id")??"",n=R.getMatchHistory().find(a=>a.id===i);return n?{active:"account",title:n.roomLabel,description:"ملخص مباراة محفوظة.",html:j("سجل المباريات",O(n.roomLabel),"أحداث عامة فقط، من دون أسرار غير مكشوفة.",`<section class="prose-page panel"><p>${new Date(n.playedAt).toLocaleString("ar-SA")}</p><p>اللاعبون: ${n.players} · الجولات: ${n.rounds} · المدة: ${n.durationMinutes} دقيقة</p><p>الفائز: ${O(n.winnerName)}</p></section>`)}:{active:"account",title:"المباراة غير موجودة",description:"لم نجد مباراة محفوظة.",html:j("سجل المباريات","المباراة غير موجودة","لم نجد سجلًا موثوقًا بهذا المعرّف.",'<section class="empty-state panel"><span class="empty-glyph">؟</span><h2>لا نعرض تفاصيل مختلقة</h2><p>قد يكون السجل حُذف أو لم يُزامن أصلًا. الأسرار غير المكشوفة لا تُحفظ هنا.</p><a class="btn" data-link="/account/history">العودة للسجل</a></section>')}}function Xr(){let e=R.getSession(),r=xe(e)??`${Ie("achievements")}<section class="empty-state panel"><span class="empty-glyph">✦</span><h2>الإنجازات تحت التجهيز</h2><p>لن نعرض شارات أو تقدمًا وهميًا. هذه الصفحة جاهزة لربطها بخدمة النتائج الموثوقة.</p><a class="btn" data-link="/how-to-play">راجع طريقة اللعب</a></section>`;return{active:"account",title:"الإنجازات",description:"إنجازات BACKFIRE المستقبلية.",html:j("حسابي","الإنجازات","إنجازات مرتبطة باللعب الحقيقي فقط.",r)}}function Zr(){let e=R.getSession(),t=xe(e),r=e?R.getPurchaseHistory():[],i=e?.plan!=="free",n=t??`${Ie("billing")}<div id="product-notice" role="status" aria-live="polite" hidden></div><section class="billing-summary panel"><div><span>الباقة الحالية</span><h2>${O(Se(e.plan)?.name??"مجلس")}</h2><small>${i?"اشتراك عرض محلي · بلا تجديد أو خصم تلقائي":"الباقة الأساسية بلا رسوم"}</small></div><div class="billing-actions"><a class="btn" data-link="/pricing">${i?"تغيير الباقة":"عرض الباقات"}</a>${i?'<button id="cancel-plan" class="btn danger-outline">إلغاء اشتراك العرض</button>':""}</div></section><h2 class="section-label">السجل المحلي</h2>${r.length?`<section class="receipt-list">${r.map(a=>`<article class="panel"><div><b>${O(a.label)}</b><span>إيصال عرض · لم تُخصم أموال · ${new Date(a.createdAt).toLocaleDateString("ar-SA")}</span></div><strong>${ve({amountMinor:a.totalMinor,currency:"SAR",interval:"one-time",taxInclusive:!0})}</strong></article>`).join("")}</section>`:'<section class="empty-state panel compact"><h2>لا توجد عمليات</h2><p>أي تجربة شراء ناجحة ستظهر هنا بإشارة واضحة أنها محلية.</p></section>'}`;return{active:"account",title:"الفوترة",description:"باقة وفواتير حساب BACKFIRE.",html:j("حسابي","الفوترة","الباقة وسجل تجارب الدفع المحلية.",n),bind(a,o){_("#cancel-plan")?.addEventListener("click",async l=>{let d=l.currentTarget;if(d.dataset.confirmed!=="true"){d.dataset.confirmed="true",d.textContent="أكد إلغاء اشتراك العرض",N("اضغط مرة ثانية للتأكيد. يمكنك مغادرة الصفحة للإلغاء.");return}try{await R.cancelSubscription(),N("أُلغي اشتراك العرض وعاد الحساب إلى الباقة المجانية."),setTimeout(o,450)}catch(x){N(Z(x),"error")}})}}}function Qr(e){let t=e.get("kind")==="plan"?"plan":"product",r=e.get("id")??"",i=e.get("interval")==="year"?"year":"month",n=t==="product"?we(r):void 0,a=t==="plan"?Se(r):void 0,o=n??a,l=n?.price??(i==="year"?a?.yearly:a?.monthly);if(!o||!l||n?.comingSoon||a?.id==="free")return mt("الاختيار غير متاح","ارجع للمتجر واختر عنصرًا متاحًا.");let d=R.getSession(),T=xe(d,`/checkout?kind=${t}&id=${encodeURIComponent(r)}&interval=${i}`)??`<section class="checkout-layout"><div class="checkout-main panel"><div id="product-notice" role="status" aria-live="polite" hidden></div><div class="checkout-demo-seal">تجربة دفع — لا خصم حقيقي</div><h2>راجع طلبك</h2><div class="checkout-item"><div class="checkout-glyph">${O(n?.glyph??"◇")}</div><div><b>${O(o.name)}</b><span>${t==="plan"?`اشتراك ${i==="year"?"سنوي":"شهري"}`:Ue(n.category)}</span></div><strong>${ve(l)}</strong></div><dl class="checkout-total"><div><dt>المجموع الفرعي</dt><dd>${ve(l)}</dd></div><div><dt>الخصم</dt><dd>—</dd></div><div><dt>الضريبة</dt><dd>مشمولة</dd></div><div class="grand"><dt>الإجمالي</dt><dd>${ve(l)}</dd></div></dl><label class="field"><span>رمز خصم — غير موصول</span><input class="input" value="" placeholder="لا توجد رموز نشطة" disabled></label><div class="sandbox-method"><span>◇</span><div><b>محاكي الدفع المحلي</b><small>لا بطاقة · لا تحويل · لا حفظ بيانات مالية</small></div></div><label class="check-row"><input id="checkout-consent" type="checkbox"><span>أفهم أن هذه تجربة محلية ولن يتم خصم أي مبلغ.</span></label><button id="start-checkout" class="btn primary wide">إنشاء جلسة العرض</button><div id="checkout-actions" class="checkout-actions" hidden><button class="btn primary" data-outcome="succeeded">محاكاة نجاح</button><button class="btn" data-outcome="failed">محاكاة فشل</button><button class="btn" data-outcome="timed-out">محاكاة انتهاء المهلة</button><button class="btn ghost" data-outcome="cancelled">إلغاء</button></div></div><aside class="checkout-aside panel"><h2>واضح من البداية</h2><ul><li>لا حقول بطاقة في وضع العرض.</li><li>السعر من كتالوج مركزي، لا من الرابط.</li><li>الفشل والإلغاء لا يمنحان العنصر.</li><li>النجاح ينشئ إيصال عرض محليًا.</li></ul><a data-link="/legal/refunds">سياسة الاسترجاع</a><a data-link="/legal/terms">شروط الشراء</a></aside></section>`,I="";return{active:"store",title:"إتمام الطلب",description:"مراجعة طلب BACKFIRE في وضع العرض.",html:j("الطلب","إتمام آمن وواضح","لن نطلب بيانات بطاقة ما دام مزود الدفع غير موصول.",T),bind(z){_("#start-checkout")?.addEventListener("click",async()=>{if(!_("#checkout-consent")?.checked)return N("أكد فهمك أن العملية تجريبية.","error");try{I=(await R.createCheckout(t,r,i)).id,_("#checkout-actions")?.removeAttribute("hidden");let ae=_("#start-checkout");ae&&(ae.disabled=!0,ae.textContent="تم إنشاء الجلسة"),N("جلسة العرض جاهزة. اختر نتيجة الاختبار.")}catch(F){N(Z(F),"error")}}),document.querySelectorAll("[data-outcome]").forEach(F=>F.addEventListener("click",async()=>{if(I)try{let ae=await R.completeDemoCheckout(I,F.dataset.outcome);z(`/checkout/result?status=${ae.status}&kind=${t}`)}catch(ae){N(Z(ae),"error")}}))}}}function Jr(e){let t=e.get("status"),r=t==="succeeded",i={failed:["تعذرت تجربة الدفع","لم يُمنح عنصر أو اشتراك. يمكنك الرجوع والمحاولة مرة ثانية."],cancelled:["ألغيت العملية","لم يحدث خصم ولم يُمنح أي شيء."],"timed-out":["انتهت مهلة الجلسة","أغلقت جلسة العرض قبل التأكيد. أنشئ جلسة جديدة للمحاولة."]},[n,a]=r?["نجحت تجربة الدفع","تم تحديث المقتنيات وإنشاء إيصال عرض محلي. لم يتم خصم أي مبلغ."]:i[t??""]??["حالة غير معروفة","لا توجد نتيجة دفع صالحة في الرابط."];return{active:"store",title:n,description:a,html:j("نتيجة العرض",n,a,`<section class="empty-state panel checkout-result ${r?"success":"failure"}"><span class="empty-glyph">${r?"✓":"×"}</span><h2>${r?"عرض ناجح — بلا شحن مالي":"لم تكتمل العملية"}</h2><p>${a}</p><div class="empty-actions">${r?'<a class="btn primary" data-link="/account/billing">عرض إيصال العرض</a><a class="btn" data-link="/account/inventory">المقتنيات</a>':'<a class="btn primary" data-link="/store">العودة للمتجر</a><a class="btn" data-link="/support">المساعدة</a>'}</div></section>`)}}function ea(e="/support"){let t=R.getSession()?.email??"",r=e==="/report-player";return{active:"support",title:"الدعم",description:"مركز مساعدة ودعم BACKFIRE.",html:j("الدعم",r?"بلّغ عن لاعب":e==="/contact"?"تواصل معنا":"وش نقدر نحل؟","ابدأ بالحلول السريعة، أو احفظ طلبًا محليًا في وضع العرض.",`<section class="support-grid"><aside class="support-links"><a class="panel" data-link="/faq"><b>الأسئلة الشائعة</b><span>الحساب واللعب والدفع التجريبي.</span></a><a class="panel" data-link="/how-to-play"><b>شرح اللعبة</b><span>الجولات والقرارات والكشف.</span></a><article class="panel"><b>مشكلة دخول غرفة؟</b><span>تأكد من الكود، ثم حدّث الصفحة وحاول من نفس الرابط.</span></article><a class="panel" data-link="/status"><b>حالة الخدمة</b><span>ما هو موصول وما يزال تجريبيًا.</span></a></aside><form id="support-form" class="support-form panel"><div id="product-notice" role="status" aria-live="polite" hidden></div><label class="field"><span>نوع الطلب</span><select class="input" name="category"><option value="problem">مشكلة تقنية</option><option value="player-report" ${r?"selected":""}>بلاغ لاعب</option><option value="suggestion">اقتراح</option><option value="billing">فوترة</option></select></label>${te("subject","العنوان","text",r?"بلاغ عن سلوك لاعب":"",'maxlength="100" required')}${te("email","البريد للرجوع إليك — اختياري","email",t)}${te("roomCode","كود الغرفة — اختياري","text","",'maxlength="12" dir="ltr"')}<label class="field"><span>التفاصيل</span><textarea class="input" name="message" minlength="10" maxlength="2000" required></textarea></label><label class="check-row"><input name="technical" type="checkbox" checked><span>إرفاق إصدار المتصفح والمسار الحالي.</span></label><button class="btn primary" type="submit">حفظ الطلب محليًا</button><small class="muted">لن يصل الطلب إلى فريق دعم حتى يُوصل مزود التذاكر. لا تضف بيانات حساسة.</small></form></section>`),bind(){_("#support-form")?.addEventListener("submit",async n=>{n.preventDefault();let a=n.currentTarget;me(a,!0);let o=new FormData(a);try{await R.saveSupportRequest({category:o.get("category"),subject:String(o.get("subject")??""),message:String(o.get("message")??""),email:String(o.get("email")??"")||void 0,roomCode:String(o.get("roomCode")??"")||void 0,technicalDetails:o.get("technical")==="on"?`${navigator.userAgent} · ${location.pathname}`:void 0}),a.reset(),N("حُفظ الطلب على هذا المتصفح فقط. لم يُرسل إلى خادم.")}catch(l){N(Z(l),"error")}finally{me(a,!1)}})}}}async function Wt(e){try{await navigator.clipboard.writeText(e);return}catch{}let t=document.createElement("textarea");t.value=e,t.style.position="fixed",t.style.opacity="0",document.body.append(t),t.select();let r=document.execCommand("copy");if(t.remove(),!r)throw new Error("تعذر النسخ. حدّد الرابط يدويًا.")}function ta(e){let t=O(Je(e.get("code")??""));return{active:"support",title:"مشاركة دعوة",description:"مشاركة رابط وكود غرفة BACKFIRE.",html:j("دعوة المجلس","أرسل الكود… وخلك جاهز","الرابط يُبنى من نفس النطاق المفتوح الآن، بلا نطاق تطوير أو أسرار.",`<section class="invite-layout"><form id="invite-form" class="panel invite-form"><div id="product-notice" role="status" aria-live="polite" hidden></div>${te("code","كود الغرفة","text",t,'maxlength="12" dir="ltr" inputmode="text" autocapitalize="characters" required')}<button class="btn primary" type="submit">جهّز الدعوة</button></form><section id="invite-preview" class="panel invite-preview" hidden><span class="product-type">معاينة الدعوة</span><h2>تعالوا نلعب دسّ</h2><p id="invite-copy"></p><div class="invite-actions"><button id="copy-code" class="btn">نسخ الكود</button><button id="copy-link" class="btn">نسخ الرابط</button><button id="native-share" class="btn primary">مشاركة</button><a id="whatsapp-share" class="btn" target="_blank" rel="noopener noreferrer">واتساب</a></div><small>الرابط لا يحتوي رمز مضيف أو لاعب. الدعوة قد تنتهي إذا أُغلقت الغرفة أو امتلأت.</small></section></section>`),bind(){let r="",i="",n="";_("#invite-form")?.addEventListener("submit",a=>{if(a.preventDefault(),r=Je(new FormData(a.currentTarget).get("code")),!Gt(r))return N("اكتب كود غرفة صحيحًا من ٨ خانات.","error");i=new URL(`/join?code=${encodeURIComponent(r)}`,Fe||location.origin).href,n=`تعالوا نلعب BACKFIRE 🎮
كود الغرفة: ${r}
ادخل من هنا: ${i}`;let o=_("#invite-copy");o&&(o.textContent=n);let l=_("#invite-preview");l&&(l.hidden=!1);let d=_("#whatsapp-share");d&&(d.href=`https://wa.me/?text=${encodeURIComponent(n)}`);let x=_("#native-share");x&&(x.hidden=!("share"in navigator)),N("الدعوة جاهزة. تحقق من الكود قبل الإرسال.")}),_("#copy-code")?.addEventListener("click",async()=>{try{await Wt(r),N("نُسخ كود الغرفة.")}catch(a){N(Z(a),"error")}}),_("#copy-link")?.addEventListener("click",async()=>{try{await Wt(i),N("نُسخ رابط الانضمام.")}catch(a){N(Z(a),"error")}}),_("#native-share")?.addEventListener("click",async()=>{try{navigator.share&&await navigator.share({title:"دعوة BACKFIRE",text:n,url:i})}catch(a){a.name!=="AbortError"&&N(Z(a),"error")}}),t&&_("#invite-form")?.requestSubmit()}}}function ra(e){return e==="/faq"?{active:"support",title:"الأسئلة الشائعة",description:"إجابات واضحة عن لعبة BACKFIRE وخدماتها — بلا وعود غير موصولة.",html:j("المساعدة","الأسئلة الشائعة","كل شي بصراحة: كيف تلعبون، وش يشتغل الحين، ووش لسه على الطريق.",`<section class="faq-list wide">
    <h2 class="faq-group">اللعب</h2>
    <details open><summary>كم لاعب نحتاج؟</summary><p>من ٤ إلى ٨ لاعبين، كل واحد على جواله. وكل ما زاد العدد، زاد الشك والضغط على الطاولة.</p></details>
    <details><summary>هل نحتاج نحمّل تطبيق؟</summary><p>لا. كل شي من المتصفح — الشاشة والجوالات. بلا تحميل وبلا متجر تطبيقات.</p></details>
    <details><summary>هل لازم نسوي حساب؟</summary><p>لا. ادخلوا كضيوف والعبوا على طول. الحساب اختياري، يفيدك بس لحفظ إعداداتك وتخصيصك التجميلي — ما يغيّر شي في اللعب.</p></details>
    <details><summary>هل أقدر أدخل كضيف؟</summary><p>إي، وهذا الوضع الأساسي. تفتح الغرفة على الشاشة، وتدخل الشلة بالكود أو QR بلا أي تسجيل.</p></details>
    <details><summary>هل كل اللاعبين يحتاجون يشترون الطور؟</summary><p>لا. الطور الأساسي «المجلس» مجاني ضمن اللعبة، ويكفي إن الشاشة وحدها تفتحه للكل. باقي العوالم لسه «قريبًا» وما فيه شراء لها بعد.</p></details>
    <details><summary>هل نقدر نلعب على لابتوب موصول بالتلفزيون؟</summary><p>إي. أي شاشة كبيرة يشوفها الكل تنفع — تلفاز، أو لابتوب موصول، أو متصفح كبير. المهم تكون قدّام الجماعة.</p></details>
    <details><summary>كم تستغرق اللعبة؟</summary><p>الطور الأساسي غالبًا ١٥–٢٥ دقيقة عبر جولات متتابعة، وتقدرون تعيدون أكثر من مباراة ورا بعض.</p></details>
    <details><summary>هل القرارات سرية؟</summary><p>إي. تعلن نيّتك بصوت عالي إذا حبيت، بس قرارك الحقيقي يُقفل على جوالك وما يشوفه أحد إلى ما تكشفه الشاشة.</p></details>
    <details><summary>وش يصير لو فصل جوال واحد؟</summary><p>يرجع اللاعب لنفس مقعده بنفس معلوماته السرّية عبر إعادة الاتصال، بلا ما تختلط الأوراق.</p></details>
    <details><summary>هل نقدر نعيد اللعب بنفس الشلة؟</summary><p>إي. تقدرون تبدون مباراة جديدة على طول بنفس الغرفة ونفس الشلة.</p></details>
    <details><summary>هل كل الأطوار لها نفس عدد الجولات؟</summary><p>لا. كل عالم له إيقاعه وطوله ومستوى توتره — مو كلهم نفس عدد الجولات.</p></details>
    <h2 class="faq-group">الحساب والخدمات</h2>
    <details><summary>هل المشتريات حقيقية؟</summary><p>لا حاليًا. المتجر والدفع يشتغلون كمحاكاة محلية واضحة، وما يطلبون بطاقة.</p></details>
    <details><summary>هل تتزامن بياناتي بين الأجهزة؟</summary><p>لا. الحساب والمقتنيات والإعدادات التجريبية محفوظة على هذا المتصفح فقط.</p></details>
    <details><summary>كيف أبلّغ عن لاعب؟</summary><p>استخدم نموذج البلاغ المحلي، مع العلم أنه ما يُرسل لفريق إلى أن تُوصل خدمة الدعم.</p><a data-link="/report-player">فتح نموذج البلاغ</a></details>
    <details><summary>وش المتصفحات المناسبة؟</summary><p>إصدار حديث من Chrome أو Safari أو Edge مع JavaScript واتصال ثابت. التلفاز يحتاج متصفحًا حديثًا أو جهاز بث يدعمه.</p></details>
  </section>`)}:e==="/credits"?{title:"الاعتمادات",description:"اعتمادات بناء BACKFIRE.",html:j("BACKFIRE","الاعتمادات","المنتج مبني بهوية عربية أصلية وتقنيات ويب مفتوحة.",'<section class="prose-page panel"><h2>التصميم والمنتج</h2><p>هوية BACKFIRE ونظامها البصري ومحتواها العربي جزء من المنتج نفسه.</p><h2>التقنيات</h2><p>TypeScript وesbuild وواجهات الويب القياسية، مع توليد QR محليًا. الخط المستخدم هو Tajawal عبر Google Fonts.</p><h2>المحتوى البصري</h2><p>الرسوم الأساسية وواجهات اللعبة مبنية بالكود. صورة المشاركة الاجتماعية مولدة خصيصًا لهذا المشروع ومراجعة للاستخدام الحالي.</p></section>')}:e==="/about"?{title:"عن BACKFIRE",description:"عن لعبة BACKFIRE ورؤيتها.",html:j("عن BACKFIRE","كل حركة لها عواقب","نبني لحظة جماعية حقيقية حول شاشة واحدة، مو عزلة داخل كل جوال.",'<section class="prose-page panel"><h2>الفكرة</h2><p>BACKFIRE تجربة سيناريوهات جماعية: التلفاز يعرض المشهد العام، وكل جوال يحمل معلومة أو حركة مختلفة. قرارات اللاعبين تغيّر ما يعود إلى الشاشة عبر الجولات.</p><h2>مبادئنا</h2><p>العربية أصل المنتج، والوضوح أهم من الإلحاح التجاري، واللعبة الأساسية لا تُباع على شكل أفضلية.</p><h2>هذه المرحلة</h2><p>إنشاء الغرف والانضمام وإعادة الاتصال تعمل، بينما نظام السيناريو والعواقب الجديد ما زال قيد التطوير. الحساب والمتجر والدفع معروضة الآن من خلال مزود محلي صريح إلى أن تُوصل خدمات الإنتاج.</p></section>')}:e==="/status"?{title:"حالة الخدمة",description:"حالة أنظمة BACKFIRE.",html:j("الحالة","الأنظمة بوضوح","تحديث محلي يصف ما هو عامل وما يحتاج مزود إنتاج.",'<section class="status-list panel"><article><i class="ok"></i><div><b>إنشاء الغرف والانضمام</b><span>مسار الإنتاج الحالي — تتم مراقبته باختبارات المستودع.</span></div><strong>متاح</strong></article><article><i class="ok"></i><div><b>موقع BACKFIRE العام</b><span>الصفحات والملفات الثابتة.</span></div><strong>متاح</strong></article><article><i class="demo"></i><div><b>الحسابات والمقتنيات</b><span>مزود عرض محلي، بلا مزامنة أجهزة.</span></div><strong>عرض</strong></article><article><i class="demo"></i><div><b>الدفع والبريد والدعم</b><span>غير موصولة بمزودي إنتاج.</span></div><strong>غير موصول</strong></article></section>')}:e==="/changelog"?{title:"سجل التغييرات",description:"أحدث تغييرات منتج BACKFIRE.",html:j("التحديثات","وش تغيّر؟","سجل مختصر لما وصل فعليًا، من غير وعود منجزة وهمية.",'<section class="timeline"><article class="panel"><time>يوليو ٢٠٢٦</time><h2>هوية BACKFIRE العامة</h2><ul><li>موقع تسويقي جديد مبني حول التلفاز والجوالات والعواقب المتغيرة.</li><li>هوية سينمائية قرمزية مستقلة عن واجهات اللعب الحالية.</li><li>شرح صريح لما يعمل وما يزال قيد التطوير.</li></ul></article><article class="panel"><time>الإصدار الأساسي</time><h2>تثبيت تدفق الغرف</h2><ul><li>إنشاء الغرفة والانضمام اليدوي والـQR.</li><li>استرجاع المضيف ومنع الانضمام المكرر.</li><li>إعادة اتصال اللاعب.</li></ul></article></section>')}:e==="/legal/privacy"?{title:"سياسة الخصوصية",description:"سياسة خصوصية دسّ الحالية.",html:et("سياسة الخصوصية","<h2>ملخص هذه النسخة</h2><p>صفحات الحساب والمتجر تستخدم تخزين المتصفح المحلي في وضع العرض. لا ترسل هذه الطبقة بيانات حساب أو دفع أو دعم إلى خادم.</p><h2>بيانات اللعب</h2><p>خدمة الغرف تعالج كود الغرفة واسم اللاعب والرموز اللازمة للاتصال وتشغيل المباراة. لا تعرض رمز المضيف داخل QR.</p><h2>التحكم</h2><p>يمكنك تنزيل نسخة من بيانات العرض أو حذفها من صفحة الإعدادات. مسح بيانات الموقع من المتصفح يزيلها أيضًا.</p><h2>قبل الإطلاق التجاري</h2><p>يلزم تحديد جهة التحكم بالبيانات، مدد الاحتفاظ، مزودي الاستضافة والدفع والبريد، وقناة طلبات الخصوصية قبل تفعيل خدمات الحساب الحقيقية.</p>")}:e==="/legal/refunds"?{title:"سياسة الاسترجاع",description:"حالة سياسة استرجاع دسّ.",html:et("سياسة الاسترجاع","<h2>لا توجد مبيعات فعلية الآن</h2><p>مسار الدفع الحالي عرض محلي ولا يخصم أموالًا، لذلك لا توجد عملية قابلة للاسترجاع.</p><h2>قبل تفعيل الدفع</h2><p>يجب نشر مدة طلب الاسترجاع، العناصر غير القابلة للاسترجاع، معالجة الاشتراكات، قناة التواصل، ومدة إعادة المبلغ وفق نظام الدفع والأنظمة المطبقة.</p><h2>إيصالات العرض</h2><p>الإيصال التجريبي يحمل علامة واضحة ولا يمثل مستندًا ضريبيًا أو إثبات دفع.</p>")}:e==="/legal/cookies"?{title:"سياسة ملفات الارتباط",description:"التخزين المحلي في دسّ.",html:et("ملفات الارتباط والتخزين","<h2>ما نستخدمه الآن</h2><p>طبقة المنتج التجريبية تستخدم localStorage لحفظ الجلسة المحلية والإعدادات والمقتنيات، وsessionStorage لتذكر زيارة الواجهة في الجلسة الحالية.</p><h2>التحليلات</h2><p>لا توجد خدمة تحليلات خارجية موصولة في هذه الطبقة، والموافقة غير مفعلة افتراضيًا.</p><h2>التحكم</h2><p>يمكنك تغيير تفضيلات التخزين الوظيفي والتحليلات من الإعدادات وحذف بيانات العرض بالكامل.</p>")}:{title:"الشروط",description:"شروط استخدام دسّ الحالية.",html:et("شروط الاستخدام والشراء","<h2>اللعبة</h2><p>استخدم دسّ باحترام ومن دون إساءة أو تحايل أو محاولة الوصول إلى صلاحيات المضيف.</p><h2>وضع العرض</h2><p>الحسابات والإيصالات والمشتريات الظاهرة في وضع العرض محلية وتجريبية. لا تمثل عقد بيع ولا خصمًا ماليًا ولا اشتراكًا حقيقيًا.</p><h2>الأسعار</h2><p>الأسعار المعروضة بالريال السعودي وتشمل الضريبة على سبيل تصميم الكتالوج. لا تُقبل مدفوعات حتى يوصل مزود دفع إنتاجي وتُنشر سياسة استرداد نهائية.</p><h2>المحتوى والسلوك</h2><p>يمكن تقييد الوصول عند إساءة استخدام الخدمة أو محاولة تعطيلها. البلاغات في وضع العرض لا تُرسل إلى فريق دعم.</p>")}}function et(e,t){return j("قانوني",e,"نسخة تشغيلية واضحة لهذه المرحلة، وتحتاج مراجعة قانونية قبل البيع الفعلي.",`<article class="prose-page panel"><div class="legal-meta">آخر تحديث: ١٨ يوليو ٢٠٢٦ · نسخة قبل البيع الحقيقي</div>${t}<p class="legal-note">هذه الصياغة منتجية وليست بديلًا عن مراجعة مستشار قانوني في مناطق التشغيل.</p></article>`)}function aa(){return Zt()}function mt(e="الصفحة غير موجودة",t="يمكن أن الرابط تغيّر أو أن الصفحة غير متاحة."){return{title:"غير موجود",description:t,html:j("٤٠٤",e,t,'<section class="empty-state panel"><span class="empty-glyph">؟</span><h2>نرجعك للمجلس</h2><div class="empty-actions"><a class="btn primary" data-link="/">الرئيسية</a><a class="btn" data-link="/support">الدعم</a></div></section>')}}function Qt(e,t=""){return e==="/store"?Hr():e==="/store/product"?Or(new URLSearchParams(t)):e==="/pricing"?Ur():e==="/login"?qr():e==="/signup"?_r():e==="/forgot-password"?jr():["/reset-password","/verify-email","/session-ended"].includes(e)?Nr(e):e==="/account"?aa():e==="/account/profile"?Zt():e==="/account/settings"?Gr():e==="/account/inventory"?Kr():e==="/account/history"?Yr():e==="/account/history/match"?Wr(new URLSearchParams(t)):e==="/account/achievements"?Xr():e==="/account/billing"?Zr():e==="/checkout"?Qr(new URLSearchParams(t)):e==="/checkout/result"?Jr(new URLSearchParams(t)):["/support","/contact","/report-player"].includes(e)?ea(e):e==="/invite"?ta(new URLSearchParams(t)):["/faq","/about","/credits","/status","/changelog","/legal/privacy","/legal/terms","/legal/refunds","/legal/cookies"].includes(e)?ra(e):mt()}function Jt(){return`
  .product-page{position:relative;z-index:var(--z-content);width:min(1180px,calc(100% - 40px));min-height:75dvh;margin:0 auto;padding:clamp(54px,8vw,96px) 0 100px}
  .product-page{animation:productEnter .38s var(--e-out) both}.product-page:focus{outline:none}@keyframes productEnter{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .product-hero{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:28px;padding-bottom:28px;border-bottom:1px solid var(--line)}
  .product-hero>div{max-width:760px}.product-hero h1{font-size:clamp(42px,7vw,82px);line-height:1.05;margin:10px 0 14px;letter-spacing:-.04em}.product-hero p{font-size:var(--fs-h3);line-height:1.7;color:var(--text-2);margin:0;max-width:62ch}
  .demo-banner{display:flex;align-items:flex-start;gap:12px;margin:0 0 26px;padding:14px 16px;border:1px solid color-mix(in srgb,var(--gold) 35%,transparent);border-radius:var(--r-2);background:color-mix(in srgb,var(--gold) 7%,var(--surface));color:var(--text-2)}
  .demo-banner>div{display:grid;gap:3px}.demo-banner b{color:var(--gold)}.demo-banner span:last-child{font-size:14px}.demo-dot{width:9px;height:9px;border-radius:50%;background:var(--gold);box-shadow:0 0 16px var(--gold);margin-top:7px;flex:0 0 auto}.demo-banner.unavailable{border-color:color-mix(in srgb,var(--red) 40%,transparent)}.demo-banner.unavailable .demo-dot{background:var(--red)}
  .product-notice{padding:12px 14px;border-radius:12px;background:color-mix(in srgb,var(--green) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--green) 34%,transparent);color:var(--green);font-weight:800;margin-bottom:14px}.product-notice.error{color:var(--red);background:color-mix(in srgb,var(--red) 10%,var(--surface));border-color:color-mix(in srgb,var(--red) 34%,transparent)}
  .auth-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.72fr);gap:20px;max-width:900px;margin:0 auto}.auth-card{width:min(100%,560px);margin:0 auto;padding:clamp(24px,4vw,38px);display:flex;flex-direction:column;gap:17px}.auth-side{padding:clamp(28px,5vw,54px);border:1px solid var(--line-2);border-radius:var(--r-3);background:radial-gradient(circle at top right,color-mix(in srgb,var(--violet) 24%,transparent),transparent 55%),var(--surface);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:14px}.auth-side h2,.auth-side p{margin:0}.auth-side p{line-height:1.65;color:var(--text-2)}.auth-seal{width:70px;height:70px;border-radius:22px;display:grid;place-items:center;font-size:22px;font-weight:900;color:var(--gold);border:1px solid color-mix(in srgb,var(--gold) 35%,transparent);background:color-mix(in srgb,var(--gold) 8%,var(--surface))}.text-link,.form-foot a,.checkout-aside a,.legal-note a{color:var(--gold);font-weight:800;text-decoration:none}.auth-card>.text-link{text-align:center}.form-foot{text-align:center;color:var(--muted);margin:0}.form-grid{max-width:620px}
  .field{display:grid;gap:8px;text-align:start}.field>span{font-weight:800;color:var(--text-2);font-size:14px}.field textarea{min-height:150px;resize:vertical;padding-top:14px}.field select{appearance:auto}.check-row{display:flex;align-items:flex-start;gap:10px;color:var(--text-2);line-height:1.55;font-size:14px}.check-row input{margin-top:4px;accent-color:var(--gold);width:18px;height:18px;flex:0 0 auto}.check-row a{color:var(--gold);font-weight:800}.btn.ghost{background:transparent}.btn.danger-outline{border-color:color-mix(in srgb,var(--red) 50%,transparent);color:var(--red)}.btn.sm{min-height:38px;padding:8px 14px;font-size:14px}.btn[disabled]{opacity:.58;cursor:not-allowed;transform:none}
  .catalog-tools{display:flex;justify-content:space-between;align-items:center;gap:20px;margin:28px 0}.filter-pills,.billing-toggle{display:flex;gap:5px;background:var(--surface);padding:5px;border:1px solid var(--line-2);border-radius:var(--r-pill);width:max-content}.filter-pills button,.billing-toggle button{border:0;border-radius:var(--r-pill);background:transparent;color:var(--muted);padding:9px 16px;font:inherit;font-weight:800;cursor:pointer}.filter-pills button.on,.billing-toggle button.on{background:var(--surface-3);color:var(--text);box-shadow:var(--shadow-1)}.catalog-note{margin:0;color:var(--muted);font-size:14px}
  .product-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.product-card{overflow:hidden;border:1px solid var(--line-2);border-radius:var(--r-3);background:linear-gradient(180deg,var(--surface-2),var(--surface));transition:transform var(--t-comp) var(--e-out),border-color var(--t-comp)}.product-card:hover{transform:translateY(-5px);border-color:var(--line-3)}.product-art{height:190px;display:grid;place-items:center;background:radial-gradient(circle,color-mix(in srgb,var(--accent) 25%,transparent),transparent 66%),linear-gradient(135deg,color-mix(in srgb,var(--accent) 8%,var(--bg-1)),var(--bg-1));border-bottom:1px solid var(--line)}.product-art span{width:86px;height:86px;border-radius:27px;display:grid;place-items:center;color:var(--accent);font-size:28px;font-weight:900;border:1px solid color-mix(in srgb,var(--accent) 50%,transparent);box-shadow:0 18px 70px color-mix(in srgb,var(--accent) 17%,transparent);transform:rotate(-4deg)}.product-card-copy{padding:22px;display:flex;min-height:250px;flex-direction:column}.product-type{font-size:12px;font-weight:900;letter-spacing:.1em;color:var(--gold);text-transform:uppercase}.product-card h2{margin:7px 0;font-size:var(--fs-h3)}.product-card p{margin:0;color:var(--text-2);line-height:1.6}.product-card-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:auto;padding-top:20px}.product-card-foot>b{font-size:18px;color:var(--text)}
  .billing-toggle{margin:0 auto 26px}.billing-toggle button span{font-size:11px;color:var(--green);margin-inline-start:4px}.plans-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;align-items:stretch}.plan-card{position:relative;padding:28px 24px;border:1px solid var(--line-2);border-radius:var(--r-3);background:linear-gradient(180deg,var(--surface-2),var(--surface));display:flex;flex-direction:column;gap:24px}.plan-card.recommended{border-color:color-mix(in srgb,var(--gold) 60%,transparent);box-shadow:0 26px 90px color-mix(in srgb,var(--gold) 8%,transparent)}.plan-badge{position:absolute;top:0;inset-inline-end:20px;transform:translateY(-50%);background:var(--gold);color:var(--bg);padding:6px 12px;border-radius:var(--r-pill);font-size:12px;font-weight:900}.plan-card h2{font-size:var(--fs-h2);margin:6px 0}.plan-card p{color:var(--text-2);line-height:1.6;margin:0}.plan-price{display:flex;align-items:baseline;gap:8px}.plan-price b{font-size:clamp(25px,3vw,38px)}.plan-price span{color:var(--muted)}.plan-card ul{list-style:none;margin:0;padding:0;display:grid;gap:13px;color:var(--text-2);line-height:1.5;flex:1}.plan-card li::before{content:'✓';color:var(--green);margin-inline-end:9px;font-weight:900}.pricing-trust{padding:60px 0 0}.pricing-trust>h2{text-align:center}.pricing-trust>div{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.pricing-trust p{display:grid;gap:6px;padding:20px;border-top:1px solid var(--line-2)}.pricing-trust span{color:var(--muted)}
  .account-tabs{display:flex;gap:5px;overflow:auto;padding:5px;margin-bottom:22px;border:1px solid var(--line-2);background:var(--surface);border-radius:var(--r-2)}.account-tabs a{white-space:nowrap;color:var(--muted);text-decoration:none;font-weight:800;padding:10px 14px;border-radius:10px;cursor:pointer}.account-tabs a.on{color:var(--text);background:var(--surface-3)}.account-grid{display:grid;grid-template-columns:300px minmax(0,1fr);gap:20px}.profile-preview,.account-form{padding:28px}.profile-preview{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px}.profile-preview h2{margin:7px 0 0}.profile-preview>span{color:var(--muted);direction:ltr}.profile-preview>i{font-style:normal;color:var(--gold);font-weight:800;font-size:13px}.profile-avatar{width:96px;height:96px;border-radius:32px;display:grid;place-items:center;font-size:38px;font-weight:900;color:var(--gold);background:radial-gradient(circle,color-mix(in srgb,var(--gold) 20%,var(--surface)),var(--surface));border:1px solid color-mix(in srgb,var(--gold) 40%,transparent)}.account-form{display:flex;flex-direction:column;gap:16px}.inventory-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}.inventory-item{padding:18px;display:grid;grid-template-columns:70px 1fr auto;align-items:center;gap:16px}.inventory-glyph{width:70px;height:70px;border-radius:20px;display:grid;place-items:center;background:color-mix(in srgb,var(--accent) 10%,var(--surface));border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);color:var(--accent);font-size:22px;font-weight:900}.inventory-item h2{margin:3px 0;font-size:18px}.inventory-item span{font-size:12px;color:var(--muted)}.account-nudge{display:flex;align-items:center;justify-content:space-between;margin-top:20px;padding:20px 4px;border-top:1px solid var(--line)}.account-nudge p{font-size:var(--fs-h3);font-weight:800}
  .settings-section{padding:24px;margin-bottom:16px}.settings-section h2{margin:0 0 12px}.setting-row{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:15px 0;border-top:1px solid var(--line)}.setting-row>span{display:grid;gap:4px}.setting-row small{color:var(--muted)}.setting-row input{appearance:none;width:50px;height:28px;border-radius:var(--r-pill);background:var(--surface-3);border:1px solid var(--line-2);position:relative;cursor:pointer;transition:.2s}.setting-row input::after{content:'';position:absolute;width:20px;height:20px;border-radius:50%;background:var(--muted);top:3px;inset-inline-start:4px;transition:.2s}.setting-row input:checked{background:color-mix(in srgb,var(--green) 25%,var(--surface));border-color:var(--green)}.setting-row input:checked::after{background:var(--green);transform:translateX(-21px)}.range-row{display:grid;gap:12px;padding:15px 0;border-top:1px solid var(--line)}.range-row span{display:flex;justify-content:space-between;font-weight:800}.range-row input{accent-color:var(--gold)}.danger-zone{padding:24px;margin-top:34px;border-color:color-mix(in srgb,var(--red) 35%,transparent)}.danger-zone h2{color:var(--red);margin-top:0}.danger-zone p{color:var(--text-2)}
  .empty-state{max-width:700px;margin:28px auto;padding:clamp(32px,6vw,70px);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px}.empty-state.compact{padding:34px}.empty-state h2,.empty-state p{margin:0}.empty-state p{color:var(--text-2);line-height:1.7;max-width:52ch}.empty-glyph{width:78px;height:78px;border-radius:25px;display:grid;place-items:center;background:var(--surface-3);color:var(--gold);font-size:34px;font-weight:900}.empty-actions{display:flex;gap:10px}.billing-summary{padding:25px;display:flex;align-items:center;justify-content:space-between}.billing-summary span{color:var(--muted)}.billing-summary h2{margin:5px 0}.section-label{margin:30px 0 14px}.receipt-list{display:grid;gap:10px}.receipt-list article{padding:18px;display:flex;align-items:center;justify-content:space-between}.receipt-list article>div{display:grid;gap:3px}.receipt-list span{color:var(--muted);font-size:13px}.receipt-list strong{color:var(--gold)}
  .checkout-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,.7fr);gap:20px}.checkout-main,.checkout-aside{padding:clamp(22px,4vw,36px)}.checkout-main h2,.checkout-aside h2{margin-top:0}.checkout-demo-seal{display:inline-block;padding:7px 10px;border-radius:8px;background:color-mix(in srgb,var(--gold) 12%,var(--surface));color:var(--gold);font-size:13px;font-weight:900;margin-bottom:20px}.checkout-item{display:grid;grid-template-columns:64px 1fr auto;gap:15px;align-items:center;padding:20px 0;border-block:1px solid var(--line)}.checkout-glyph{width:64px;height:64px;border-radius:18px;display:grid;place-items:center;background:var(--surface-3);color:var(--gold);font-size:24px}.checkout-item>div:nth-child(2){display:grid;gap:4px}.checkout-item span{color:var(--muted)}.checkout-item strong{font-size:20px}.checkout-total{margin:18px 0}.checkout-total>div{display:flex;justify-content:space-between}.checkout-total dt{color:var(--text-2)}.checkout-total dd{margin:0;font-weight:900}.checkout-main>.btn{margin-top:18px}.checkout-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.checkout-aside ul{padding-inline-start:20px;color:var(--text-2);line-height:1.8}.checkout-aside a{display:inline-block;margin-top:10px}
  .support-grid{display:grid;grid-template-columns:minmax(240px,.65fr) minmax(0,1.35fr);gap:20px}.support-links{display:flex;flex-direction:column;gap:12px}.support-links>*{padding:20px;display:grid;gap:6px;color:inherit;text-decoration:none}.support-links span{color:var(--muted);line-height:1.5}.support-form{padding:28px;display:flex;flex-direction:column;gap:16px}
  .prose-page{max-width:820px;margin:0 auto;padding:clamp(26px,5vw,54px);font-size:17px;line-height:1.9}.prose-page h2{font-size:var(--fs-h2);margin:38px 0 4px}.prose-page h2:first-of-type{margin-top:10px}.prose-page p{color:var(--text-2)}.legal-meta{color:var(--gold);font-size:13px;font-weight:800;border-bottom:1px solid var(--line);padding-bottom:14px}.legal-note{border-top:1px solid var(--line);padding-top:18px;font-size:14px}.status-list{padding:10px 24px}.status-list article{display:grid;grid-template-columns:12px 1fr auto;gap:15px;align-items:center;padding:20px 0;border-bottom:1px solid var(--line)}.status-list article:last-child{border:0}.status-list i{width:10px;height:10px;border-radius:50%;background:var(--green);box-shadow:0 0 12px currentColor}.status-list i.demo{background:var(--gold)}.status-list article>div{display:grid;gap:4px}.status-list span{color:var(--muted)}.status-list strong{font-size:13px;color:var(--green)}.status-list i.demo~div~strong{color:var(--gold)}.timeline{display:grid;gap:18px;max-width:820px;margin:0 auto}.timeline article{padding:28px;border-inline-start:3px solid var(--gold)}.timeline time{color:var(--gold);font-weight:900}.timeline h2{margin:7px 0}.timeline ul{color:var(--text-2);line-height:1.8}
  .field-help{display:block;color:var(--muted);line-height:1.55;margin-top:-10px}.form-options{display:flex;align-items:center;justify-content:space-between;gap:12px}.secret-toggle{border:0;background:transparent;color:var(--gold);font:inherit;font-size:13px;font-weight:800;cursor:pointer;padding:4px}.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  .demo-credential{display:flex;justify-content:space-between;gap:10px;padding:11px 12px;border:1px dashed var(--line-3);border-radius:10px;color:var(--muted);font-size:12px}.demo-credential code{color:var(--gold);font-family:ui-monospace,monospace}
  .catalog-tools{gap:16px;flex-wrap:wrap}.catalog-inputs{display:flex;gap:8px}.catalog-inputs .input{min-height:43px;padding:9px 12px;font-size:14px}.catalog-inputs input{width:160px}.catalog-inputs select{width:170px}.product-art{color:inherit;text-decoration:none}.product-card h2 a{color:inherit;text-decoration:none}.product-card-foot>div{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  .product-detail{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(300px,.9fr);gap:20px}.product-detail-art{min-height:480px;display:grid;place-items:center;align-content:center;gap:25px;background:radial-gradient(circle,color-mix(in srgb,var(--accent) 25%,transparent),transparent 60%),var(--surface)}.product-detail-art>span{width:150px;height:150px;border-radius:44px;display:grid;place-items:center;color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 48%,transparent);font-size:46px;font-weight:900;box-shadow:0 30px 100px color-mix(in srgb,var(--accent) 20%,transparent)}.product-detail-art i{font-style:normal;color:var(--muted);font-size:13px}.product-detail-copy{padding:clamp(24px,4vw,42px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:17px}.product-detail-copy h2{font-size:var(--fs-h1);margin:0}.product-detail-copy dl{width:100%;margin:0;border-block:1px solid var(--line)}.product-detail-copy dl>div{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line)}.product-detail-copy dl>div:last-child{border:0}.product-detail-copy dt{color:var(--muted)}.product-detail-copy dd{margin:0;font-weight:800}.product-detail-copy>p{color:var(--text-2);line-height:1.6}
  .plan-badge.current{background:var(--green)}.plan-card.current{border-color:color-mix(in srgb,var(--green) 45%,transparent)}.plan-compare{max-width:850px;margin:45px auto 0;padding:28px}.plan-compare h2{margin-top:0}.plan-compare>div{display:flex;justify-content:space-between;gap:20px;padding:13px 0;border-top:1px solid var(--line)}.plan-compare span{color:var(--text-2)}.faq-list{max-width:850px;margin:50px auto 0}.faq-list.wide{margin-top:0}.faq-list>h2{font-size:var(--fs-h2)}.faq-list>h2.faq-group{font-size:clamp(1.15rem,2.6vw,1.4rem);margin:38px 0 2px;color:var(--gold);letter-spacing:.01em}.faq-list>h2.faq-group:first-child{margin-top:0}.faq-list details{border-bottom:1px solid var(--line);padding:18px 2px}.faq-list summary{font-weight:900;font-size:18px;cursor:pointer}.faq-list p{color:var(--text-2);line-height:1.7}.faq-list a{color:var(--gold);font-weight:800}
  .profile-preview>small{color:var(--muted);margin-top:5px}.profile-badges{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.profile-badges>*{font-style:normal;color:var(--gold);font-weight:800;font-size:12px;padding:5px 8px;border-radius:var(--r-pill);background:color-mix(in srgb,var(--gold) 8%,var(--surface));text-decoration:none}.profile-badges .verified{color:var(--green)}.profile-stats{margin-top:20px;padding:26px}.profile-stats header{display:flex;align-items:flex-start;justify-content:space-between}.profile-stats h2,.profile-stats p{margin:0}.profile-stats header p,.profile-stats footer{color:var(--muted)}.profile-stats header a{color:var(--gold);font-weight:800;text-decoration:none}.profile-stats>div{display:grid;grid-template-columns:repeat(6,1fr);margin:24px 0;border-block:1px solid var(--line)}.profile-stats>div p{padding:18px 10px;display:grid;gap:5px;text-align:center;border-inline-end:1px solid var(--line)}.profile-stats>div p:last-child{border:0}.profile-stats b{font-size:24px}.profile-stats span{color:var(--muted);font-size:12px}
  .select-row,.account-actions>div{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:15px 0;border-top:1px solid var(--line)}.select-row>span,.account-actions>div>span{display:grid;gap:4px}.select-row small,.account-actions small{color:var(--muted)}.select-row .input{width:min(220px,45%);min-height:44px}.account-actions>div:first-of-type{border-top:0}
  .checkout-total>div{padding:5px 0}.checkout-total .grand{margin-top:8px;padding-top:12px;border-top:1px solid var(--line);font-size:18px}.sandbox-method{display:flex;gap:12px;align-items:center;margin:17px 0;padding:14px;border:1px dashed color-mix(in srgb,var(--gold) 40%,transparent);border-radius:12px}.sandbox-method>span{width:40px;height:40px;display:grid;place-items:center;border-radius:10px;background:var(--surface-3);color:var(--gold)}.sandbox-method>div{display:grid;gap:3px}.sandbox-method small{color:var(--muted)}.checkout-aside>a{display:block}.checkout-result.success .empty-glyph{color:var(--green)}.checkout-result.failure .empty-glyph{color:var(--red)}
  .history-list{display:grid;gap:10px}.history-list a{display:flex;justify-content:space-between;padding:18px;color:var(--text);text-decoration:none}.history-list span{color:var(--muted)}.history-empty-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px}.history-empty-grid article{padding:22px}.history-empty-grid h2{font-size:var(--fs-h3);margin-top:0}.history-empty-grid p{color:var(--text-2);line-height:1.6}.billing-summary small{color:var(--muted)}.billing-actions{display:flex;gap:8px;flex-wrap:wrap}
  .danger-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px}
  .invite-layout{display:grid;grid-template-columns:minmax(280px,.7fr) minmax(0,1.3fr);gap:18px}.invite-form,.invite-preview{padding:28px}.invite-form{display:flex;flex-direction:column;gap:14px;align-self:start}.invite-preview h2{font-size:var(--fs-h2);margin:10px 0}.invite-preview>p{white-space:pre-line;direction:rtl;padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--bg-1);line-height:1.8}.invite-actions{display:flex;gap:8px;flex-wrap:wrap}.invite-preview>small{display:block;color:var(--muted);line-height:1.6;margin-top:15px}
  .dass-high-contrast .panel,.dass-high-contrast .product-card{border-color:color-mix(in srgb,var(--text) 38%,transparent)}.dass-high-contrast .muted,.dass-high-contrast .field-help{color:var(--text-2)!important}.dass-large-text{font-size:112.5%}.dass-reduced-motion .product-page{animation:none!important}.dass-reduced-motion *{scroll-behavior:auto!important}
  @media(max-width:900px){.product-grid,.plans-grid{grid-template-columns:repeat(2,1fr)}.plans-grid .plan-card:first-child{grid-column:1/-1}.account-grid,.checkout-layout,.product-detail,.invite-layout{grid-template-columns:1fr}.product-detail-art{min-height:360px}.profile-preview{min-height:260px}.inventory-grid{grid-template-columns:1fr}.profile-stats>div{grid-template-columns:repeat(3,1fr)}}
  @media(max-width:700px){.product-page{width:min(100% - 28px,1180px);padding-top:42px}.product-hero h1{font-size:clamp(38px,13vw,58px)}.auth-layout,.support-grid{grid-template-columns:1fr}.auth-side{order:-1}.product-grid,.plans-grid,.pricing-trust>div{grid-template-columns:1fr}.plans-grid .plan-card:first-child{grid-column:auto}.catalog-tools{align-items:flex-start;flex-direction:column}.catalog-inputs{width:100%;display:grid;grid-template-columns:1fr 1fr}.catalog-inputs input,.catalog-inputs select{width:100%}.filter-pills{max-width:100%;overflow:auto}.catalog-note{padding-inline:5px}.product-art{height:155px}.product-card-copy{min-height:220px}.product-detail-art{min-height:300px}.product-detail-art>span{width:110px;height:110px}.account-tabs{margin-inline:-7px}.inventory-item{grid-template-columns:58px 1fr auto}.inventory-glyph{width:58px;height:58px}.profile-stats>div{grid-template-columns:repeat(2,1fr)}.profile-stats>div p:nth-child(2n){border-inline-end:0}.select-row,.account-actions>div{align-items:flex-start;flex-direction:column}.select-row .input{width:100%}.checkout-item{grid-template-columns:54px 1fr}.checkout-item>strong{grid-column:2}.status-list article{grid-template-columns:10px 1fr}.status-list strong{grid-column:2}.billing-summary{align-items:flex-start;gap:15px;flex-direction:column}.receipt-list article{align-items:flex-start;gap:10px;flex-direction:column}.history-empty-grid{grid-template-columns:1fr}.empty-actions{flex-wrap:wrap;justify-content:center}}
  @media(prefers-reduced-motion:reduce){.product-page{animation:none}.product-card{transition:none}}
  `}var be=[{id:"majlis",name:"المجلس",codename:"THE ORIGINAL",premise:"طاولة وحدة، ووعود تنقلب في السرّ.",brief:"الطور الأساسي وأول ما تلعبونه. كل واحد يجلس على الطاولة ويعلن نيّته قدّام الكل، بس القرار الحقيقي يُقفل على جواله. اللي تكشفه الشاشة آخر الجولة هو الفرق بين اللي قيل واللي انسوّى.",hook:"وعدك مسموع للكل، وقرارك ما يشوفه أحد.",players:"٤–٨ لاعبين",duration:"١٥–٢٥ دقيقة",intensity:"متوسط",price:"مجاني",priceNote:"ضمن اللعبة",availability:"playable",accent:"#b72e38",playRoute:"/create",beats:["أعلنوا نيّاتكم على الطاولة","اقفلوا قراركم الحقيقي بسرّه","الشاشة تكشف من التزم ومن انقلب"]},{id:"classroom",name:"الصف",codename:"THE CLASS",premise:"سرٌّ واحد بين خمسة طلاب، ومجلس تأديب لا يعرف الرحمة.",brief:"حدث شيء في الصف، والإدارة تريد اسمًا واحدًا قبل الجرس. كل طالب يحمل جزءًا من الحقيقة وسببًا للكذب. من يحمي صاحبه؟ ومن يبيعه ليخرج نظيفًا؟",hook:"أحدكم يعرف الفاعل. وأحدكم هو الفاعل.",players:"٥ لاعبين",duration:"٢٠ دقيقة",intensity:"عالٍ",price:"٢٩ ر.س",availability:"coming-soon",accent:"#c8873a",beats:["وزّعوا الشهادات المتناقضة","صوّتوا على اسم قبل الجرس","الحقيقة تظهر بعد فوات الأوان"]},{id:"siege",name:"الحصار",codename:"SIEGE",premise:"المدينة محاصرة، والقرار: من يخرج ومن يبقى خلف الجدار.",brief:"المؤن تكفي القليل، والبوابة تُفتح مرة واحدة كل ليلة. كل لاعب يمثّل بيتًا له مصالحه وأسراره. التحالفات تُبنى في الظلام، وتنهار عند أول رغيف.",hook:"من تُنقذه الليلة قد يغلق البوابة في وجهك غدًا.",players:"٥–٦ لاعبين",duration:"٣٠ دقيقة",intensity:"عالٍ جدًا",price:"٣٤ ر.س",availability:"coming-soon",accent:"#d0552f",beats:["قسّموا المؤن سرًّا","افتحوا البوابة لواحد فقط","الجوع يكشف من خان الحصار"]},{id:"blackout",name:"العتمة",codename:"BLACKOUT",premise:"انطفأت المدينة، وكل قرار في الظلام قد يضيء الهدف الخطأ.",brief:"انقطعت الكهرباء، ومعها كل وسيلة للتأكد. لديكم مولّد واحد وقرارات لا رجعة فيها. ما تفعله في العتمة لا يراه أحد… حتى تعود الأنوار.",hook:"في الظلام، الجميع بريء. عند الضوء، يظهر أثر واحد.",players:"٥ لاعبين",duration:"١٨ دقيقة",intensity:"متوسط",price:"٢٤ ر.س",availability:"waitlist",accent:"#e0e0dc",beats:["تحرّكوا وأنتم في العتمة","وجّهوا المولّد لغرفة واحدة","الضوء يفضح ما جرى في الظلام"]},{id:"orbit",name:"المدار",codename:"ORBIT",premise:"المحطة تتهاوى، والأكسجين لا يكفي الجميع — من تُنقذ؟",brief:"المحطة تفقد مدارها، والوحدات تُغلق واحدة تلو الأخرى. كل طاقم يخفي عطلًا يخصّه وحلًّا يخص غيره. القرار جماعي، والهبوط فردي.",hook:"كل وحدة تُغلقها لإنقاذ نفسك تحبس أحدهم بالداخل.",players:"٦ لاعبين",duration:"٢٥ دقيقة",intensity:"عالٍ",price:"٣٩ ر.س",availability:"coming-soon",accent:"#7f97a6",beats:["شخّصوا الأعطال سرًّا","أغلقوا وحدة لإنقاذ المدار","المحطة تتذكّر من ضحّى بمن"]},{id:"hotel",name:"النزيل",codename:"THE GUEST",premise:"فندق بلا خروج، ونزيل واحد ليس كما يدّعي.",brief:"الليل طويل، والغرف كلها محجوزة، والمفاتيح تنتقل بين الأيدي. كل نزيل يحمل قصة غطاء وسببًا للبقاء مستيقظًا. باب واحد موارب يكفي ليقلب الليلة كلها.",hook:"أحد النزلاء لا يملك غرفة… لكنه يملك مفتاحك.",players:"٥–٧ لاعبين",duration:"٢٢ دقيقة",intensity:"متوسط",price:"٢٩ ر.س",availability:"coming-soon",accent:"#8a2f44",beats:["بدّلوا المفاتيح في الممر","اطرقوا بابًا واحدًا في الليل","الصباح يكشف من لم يكن نزيلًا"]},{id:"attack-on-titan",name:"هجوم العمالقة",codename:"THE LAST WALL",premise:"جدار واحد يحميكم، وواحد فيكم يقدر يفتح فيه ثغرة.",brief:"تهديد يجي على الكل من برّه، والحماية ما تكفي كل الجهات. تتفقون بصوت عالي وين تحصّنون، وكل واحد يرسل قوّته بسرّه. اللي يقصّر في جهة يفتح ثغرة — والكسر يضل بارز للجولة الجاية.",hook:"اللي تحميه الليلة، يمكن يطيّح الجدار بكرة.",players:"٤–٨ لاعبين",duration:"٣٠ دقيقة",intensity:"عالٍ جدًا",price:"قريبًا",availability:"coming-soon",accent:"#c0392b",beats:["اتفقوا بصوت عالي وين تحمون","كل واحد يرسل قوّته بسرّه","الشاشة تكشف من وين جت الثغرة"]},{id:"tomodachi-game",name:"لعبة الأصدقاء",codename:"THE TRUST GAME",premise:"كلكم أصحاب… بس كل واحد معه دَين يخبّيه عن البقية.",brief:"تقعدون كلكم تحت المراقبة، والثقة بينكم هي رأس المال. قرار واحد عام قدّام الكل، وقرار سري على جوالك يخالفه. تقدر تحمي الجماعة أو تسدّد دَينك على حسابهم — والفرق ينكشف قدّام الكل.",hook:"وعدك سمعوه كلهم، وقرارك ما يشوفه أحد.",players:"٤–٦ لاعبين",duration:"٢٥ دقيقة",intensity:"عالٍ",price:"قريبًا",availability:"coming-soon",accent:"#6f9a6f",beats:["كل واحد ياخذ دَينه بسرّه","اتفقوا على وعد قدّام الكل","الشاشة تقارن الوعد بالفعل"]},{id:"kaiji",name:"كايجي",codename:"THE GAMBLE",premise:"كل جولة ترفع الرهان، والطريق يضيق، واللي يطمع يخسر كل شي.",brief:"رهان يكبر جولة بعد جولة، وكل واحد يقرّر بسرّه: يثبت، يرفع، أو ينسحب. تشوفون مجموع الخطر بس ما تشوفون قرار كل واحد. اللي يطمع بزيادة يمكن يطيح لحاله.",hook:"الطمع يورّطك… والانسحاب يفضحك.",players:"٤–٨ لاعبين",duration:"٢٥ دقيقة",intensity:"عالٍ جدًا",price:"قريبًا",availability:"coming-soon",accent:"#c79a2e",beats:["الطاولة ترفع الرهان","كل واحد يقرّر بسرّه: يثبت أو يرفع","العدّاد يكشف من طمع"]},{id:"code-geass",name:"كود غياس",codename:"THE COMMAND",premise:"أمر واحد مخفي يقلب الولاء… وبعدها ما تدري مين معك.",brief:"تعلنون تحالفاتكم قدّام الكل، وكل واحد معه أمر واحد يخبّيه. الأمر يجبر دعم، أو يحوّل عاقبة، أو يكسر تحالف. الأوامر تتصادم، والسيطرة تنتقل من يد ليد.",hook:"الأمر يعطيك السيطرة الحين… ويكشفك بعدين.",players:"٤–٨ لاعبين",duration:"٢٨ دقيقة",intensity:"عالٍ",price:"قريبًا",availability:"coming-soon",accent:"#7b52a8",beats:["أعلنوا تحالفاتكم قدّام الكل","كل واحد يخبّي أمره الواحد","الشاشة تكشف الأمر اللي رجع على صاحبه"]},{id:"jujutsu-kaisen",name:"جوجوتسو كايسن",codename:"THE CURSE",premise:"القوة تنقذك الحين… بس أثرها يمشي وراك.",brief:"لعنة وحدة في الغرفة يشوفها الكل، وكل واحد يقرّر بسرّه: يمتصّها، يحوّلها، أو يستخدمها. القرار القوي يعطيك فايدة فورية، بس أثره يضل شايفينه، ويعرف طريق الرجوع لصاحبه.",hook:"الحماية ما تمحي الخطر… تأخّره.",players:"٤–٧ لاعبين",duration:"٢٢ دقيقة",intensity:"عالٍ",price:"قريبًا",availability:"coming-soon",accent:"#3f9aa8",beats:["اللعنة تظهر للكل","كل واحد يقرّر بسرّه: يمتص أو يحوّل","الأثر يرجع لمن استخدمه أول"]}],ia=new Set(["attack-on-titan","tomodachi-game","kaiji","code-geass","jujutsu-kaisen"]);function ye(e){return e.availability==="playable"?"live":ia.has(e.id)?"anime":"original"}function er(e){return be.find(t=>t.id===e)}function Ke(e){return{playable:"متاح الآن","coming-soon":"قريبًا",waitlist:"قائمة الانتظار"}[e]}var $={black:"#080808",ink:"#0c0c0d",charcoal:"#151517",graphite:"#222226",lead:"#3a3a40",steel:"#66666d",gray:"#808088",muted:"#9a9a9f",paper:"#efece4",white:"#fafaf7"};function na(e,t={}){let r=t.hr??24,i=t.hx??50,n=t.hy??62,a=t.sw??92,o=t.rise??0,l=t.neck??98,d=50-a/2,x=50+a/2,T=`M${d} 152 C${d} ${l+24+o} ${d+20} ${l+o} ${i} ${l} C${x-20} ${l-o} ${x} ${l+24-o} ${x} 152 Z`;return`<circle cx="${i}" cy="${n}" r="${r}" fill="${e}"/><path d="${T}" fill="${e}"/>`}function J(e,t,r,i,n={}){return`<g transform="translate(${e} ${t}) scale(${r})">${na(i,n)}</g>`}function de(e){return`<rect x="14" y="14" width="472" height="572" fill="none" stroke="${e}" stroke-width="1.4" opacity=".38"/>`}function pe(e,t){return`<defs>
    <linearGradient id="sky-${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${$.charcoal}"/><stop offset="1" stop-color="${$.black}"/></linearGradient>
    <radialGradient id="glow-${t}" cx="50%" cy="34%" r="62%"><stop offset="0" stop-color="${e}" stop-opacity=".26"/><stop offset="1" stop-color="${e}" stop-opacity="0"/></radialGradient>
    <filter id="sh-${t}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity=".45"/></filter>
  </defs>`}function Be(e,t,r,i,n){return`<g transform="translate(${e} ${t}) rotate(${i}) scale(${r})"><rect x="${-26/2}" y="${-52/2}" width="26" height="52" rx="5" fill="${$.charcoal}" stroke="${$.lead}" stroke-width="1.2"/><rect x="${-26/2+3}" y="${-52/2+5}" width="20" height="42" rx="2" fill="${n}"/></g>`}function oa(e,t,r,i){return[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],[4,0],[4,2],[1,4],[3,4],[4,4],[0,4]].map(([a,o])=>`<rect x="${e+a*r}" y="${t+o*r}" width="${r*.8}" height="${r*.8}" fill="${i}" opacity=".8"/>`).join("")}function tr(e){let t="mode-majlis";return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="غرفة معيشة: خمسة أشخاص حول تلفزيون واحد مضاء، كل واحد يمسك جوالًا، وخط ملوّن يخرج من جوال إلى الشاشة ويعود إلى صاحبه">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <!-- the one shared TV -->
    <rect x="118" y="290" width="24" height="30" fill="${$.graphite}"/>
    <ellipse cx="250" cy="322" rx="70" ry="11" fill="${$.ink}"/>
    <g filter="url(#sh-${t})"><rect x="112" y="64" width="276" height="168" rx="10" fill="${$.charcoal}" stroke="${$.lead}" stroke-width="2"/></g>
    <rect x="124" y="76" width="252" height="144" rx="6" fill="${$.ink}"/>
    <clipPath id="tv-${t}"><rect x="124" y="76" width="252" height="144" rx="6"/></clipPath>
    <g clip-path="url(#tv-${t})">
      ${J(176,96,.6,$.steel,{hx:54,sw:96})}
      ${J(250,104,.54,$.lead,{hx:44,sw:92})}
      <rect x="236" y="164" width="34" height="18" rx="2" fill="${e}" transform="rotate(-8 253 173)"/>
      <circle cx="144" cy="96" r="4" fill="${e}"/>
      <rect x="154" y="93" width="22" height="6" rx="2" fill="${$.steel}" opacity=".7"/>
      ${oa(322,168,8,$.muted)}
    </g>
    <!-- five people gathered around it, from behind -->
    ${J(60,250,.95,$.lead,{hx:46,sw:84})}
    ${J(345,250,.95,$.lead,{hx:54,sw:84})}
    ${J(30,322,1.16,$.steel,{sw:94})}
    ${J(355,322,1.16,$.steel,{hx:54,sw:94})}
    ${J(178,352,1.36,$.muted,{sw:96})}
    <!-- each phone throws a faint decision line up to the screen -->
    <g stroke="${$.steel}" stroke-width="1.2" fill="none" opacity=".3" stroke-linecap="round">
      <path d="M140 342 C 190 300 230 262 250 232"/>
      <path d="M112 440 C 170 360 220 280 248 230"/>
      <path d="M388 440 C 330 360 280 280 252 230"/>
      <path d="M360 342 C 310 300 270 262 250 232"/>
    </g>
    <!-- the phones; the central one is the live decision -->
    ${Be(140,352,.5,-12,$.muted)}
    ${Be(360,352,.5,12,$.muted)}
    ${Be(110,456,.66,-10,$.muted)}
    ${Be(390,456,.66,10,$.muted)}
    ${Be(246,500,.86,0,e)}
    <!-- the return line: decision rises to the TV, consequence loops back to its sender -->
    <path d="M246 478 C 244 400 250 300 250 232 C 250 190 330 190 326 270 C 322 340 290 372 258 384" fill="none" stroke="${e}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="246" cy="478" r="5" fill="${e}"/>
    <path d="M258 384 l16 -10 4 20z" fill="${e}"/>
    ${de(e)}
  </svg>`}function sa(e){let t="mode-class",r={x:300,y:150,w:52,h:300},i="";for(let n=0;n<3;n++)for(let a=0;a<3;a++){let o=96+a*116,l=300+n*96,d=n===1&&a===1;i+=J(o-26,l-128,.62,d?e:$.lead,{sw:88}),i+=`<rect x="${o-34}" y="${l}" width="68" height="14" rx="2" fill="${d?e:$.graphite}"/>`,i+=`<rect x="${o-30}" y="${l+14}" width="60" height="26" fill="${$.ink}"/>`}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="صفّ دراسي من طاولات وطلاب، أحدهم معلّم بالأحمر، يُرى جزء منه عبر شقّ مراقبة">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <!-- chalkboard -->
    <rect x="70" y="70" width="360" height="150" rx="4" fill="${$.ink}" stroke="${$.lead}" stroke-width="2"/>
    <line x1="110" y1="120" x2="300" y2="120" stroke="${$.steel}" stroke-width="2" opacity=".6"/>
    <line x1="110" y1="150" x2="250" y2="150" stroke="${$.steel}" stroke-width="2" opacity=".45"/>
    <path d="M330 108 C 372 96 392 128 356 150" fill="none" stroke="${e}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M356 150 l10 -12 4 14z" fill="${e}"/>
    <g filter="url(#sh-${t})">${i}</g>
    <!-- the monitor's slit exposes one column brighter -->
    <g clip-path="url(#clip-${t})"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${e}" opacity=".08"/></g>
    <clipPath id="clip-${t}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/></clipPath>
    <line x1="${r.x}" y1="${r.y}" x2="${r.x}" y2="${r.y+r.h}" stroke="${$.paper}" stroke-width="1.6" opacity=".5"/>
    <line x1="${r.x+r.w}" y1="${r.y}" x2="${r.x+r.w}" y2="${r.y+r.h}" stroke="${$.paper}" stroke-width="1.6" opacity=".5"/>
    ${de(e)}
  </svg>`}function la(e){let t="mode-siege",r=[210,300,160,360,250,420,300,190,340,240,300],i="";return r.forEach((n,a)=>{let o=60+a*38,l=a===5;i+=`<rect x="${o}" y="${520-n}" width="30" height="${n}" fill="${l?$.graphite:$.ink}" stroke="${$.lead}" stroke-width="1"/>`;for(let d=520-n+16;d<500;d+=34){let x=l&&d<520-n+120;i+=`<rect x="${o+8}" y="${d}" width="6" height="10" fill="${x?e:$.steel}" opacity="${x?".9":".35"}"/>`,i+=`<rect x="${o+18}" y="${d}" width="6" height="10" fill="${$.steel}" opacity=".28"/>`}}),`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="أفق مدينة من أبراج مظلمة، برج واحد مضاء، وقوس أحمر يطبق حول المدينة">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <g filter="url(#sh-${t})">${i}</g>
    <rect x="0" y="518" width="500" height="82" fill="${$.black}"/>
    <!-- the closing perimeter -->
    <path d="M-20 470 C 120 430 260 520 640 430" fill="none" stroke="${e}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
    <path d="M-10 520 C 150 500 320 560 520 500" fill="none" stroke="${e}" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>
    <circle cx="250" cy="497" r="5" fill="${e}"/>
    ${de(e)}
  </svg>`}function ca(e){let t="mode-blackout",r="";for(let a=0;a<6;a++)for(let o=0;o<5;o++){let l=66+o*78,d=92+a*74,x=a===2&&o===3;r+=`<rect x="${l}" y="${d}" width="56" height="52" fill="${x?e:$.ink}" opacity="${x?".92":"1"}" stroke="${$.lead}" stroke-width="1"/>`,x?r+=J(l+6,d-6,.4,$.black,{sw:96}):(a+o)%3===0&&(r+=`<rect x="${l+10}" y="${d+12}" width="36" height="4" fill="${$.steel}" opacity=".22"/>`)}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="واجهة مبنى من نوافذ مظلمة، نافذة واحدة مضاءة بالأحمر، وخط طاقة ينقطع">
    ${pe(e,t)}
    <rect width="500" height="600" fill="${$.black}"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <g filter="url(#sh-${t})">${r}</g>
    <!-- the failing power line: a jagged return that snaps toward the one lit room -->
    <path d="M40 60 L 120 60 L 150 96 L 210 96 L 236 150" fill="none" stroke="${e}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="40" cy="60" r="5" fill="${e}"/>
    <path d="M236 150 l-12 -4 2 14z" fill="${e}"/>
    ${de(e)}
  </svg>`}function da(e){let t="mode-orbit",r="";for(let o=0;o<8;o++){let l=o/8*Math.PI*2-Math.PI/2,d=250+Math.cos(l)*150,x=300+Math.sin(l)*150,T=o===2;r+=`<rect x="${d-20}" y="${x-16}" width="40" height="32" rx="4" transform="rotate(${l*180/Math.PI+90} ${d} ${x})" fill="${T?e:$.graphite}" stroke="${$.steel}" stroke-width="1.4"/>`,T||(r+=`<circle cx="${d}" cy="${x}" r="3" fill="${$.muted}"/>`)}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="محطة فضائية على شكل حلقة، وحدة واحدة مغلقة بالأحمر، ومدار متهاوٍ">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <circle cx="250" cy="300" r="150" fill="none" stroke="${$.lead}" stroke-width="18"/>
    <circle cx="250" cy="300" r="150" fill="none" stroke="${$.steel}" stroke-width="1.4" opacity=".5"/>
    <circle cx="250" cy="300" r="58" fill="${$.ink}" stroke="${$.lead}" stroke-width="2"/>
    <g filter="url(#sh-${t})">${r}</g>
    <!-- decaying orbit: a red arc spiralling outward and breaking -->
    <path d="M250 300 m0 -184 a 184 184 0 1 1 -2 0" fill="none" stroke="${e}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="6 10" opacity=".85"/>
    <circle cx="250" cy="116" r="5" fill="${e}"/>
    ${de(e)}
  </svg>`}function pa(e){let t="mode-hotel",r="";for(let i=0;i<4;i++)for(let n=0;n<4;n++){let a=74+n*96,o=96+i*108,l=i===2&&n===2;r+=`<rect x="${a}" y="${o}" width="64" height="86" rx="3" fill="${$.ink}" stroke="${$.lead}" stroke-width="1.4"/>`,l?(r+=`<rect x="${a}" y="${o}" width="30" height="86" rx="3" fill="${e}" opacity=".85"/>`,r+=`<path d="M${a+30} ${o} L ${a+44} ${o+10} L ${a+44} ${o+78} L ${a+30} ${o+86} Z" fill="${$.charcoal}"/>`):(r+=`<circle cx="${a+52}" cy="${o+46}" r="3" fill="${$.steel}"/>`,r+=`<rect x="${a+12}" y="${o+14}" width="40" height="3" fill="${$.steel}" opacity=".3"/>`)}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="واجهة فندق من أبواب مغلقة، باب واحد موارب يتسرب منه ضوء أحمر، ومفتاح يعود على خيط">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <g filter="url(#sh-${t})">${r}</g>
    <!-- a key on a return line, arriving back at the ajar door -->
    <path d="M420 70 C 300 40 150 70 300 300" fill="none" stroke="${e}" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <circle cx="420" cy="70" r="8" fill="none" stroke="${e}" stroke-width="3"/><rect x="416" y="78" width="8" height="20" fill="${e}"/><rect x="416" y="92" width="14" height="4" fill="${e}"/>
    <path d="M300 300 l-10 -8 -2 16z" fill="${e}"/>
    ${de(e)}
  </svg>`}function ua(e){let t="mode-aot",r="";for(let o=0;o<6;o++){let l=322+o*34,d=o%2?-66/2:0;for(let x=-1;x<9;x++){let T=30+d+x*66;r+=`<rect x="${T}" y="${l}" width="61" height="29" rx="2" fill="${$.graphite}" stroke="${$.lead}" stroke-width="1"/>`}}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="جدار حجري يحمي مجموعة، وكتلة تهديد ضخمة خلفه، وثغرة حمراء تكسر الجدار">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <!-- the looming external threat: a vast dark mass rising behind the wall -->
    <path d="M40 322 C 90 150 180 70 250 70 C 320 70 410 150 460 322 Z" fill="${$.ink}" opacity=".92"/>
    <circle cx="214" cy="196" r="7" fill="${e}" opacity=".8"/>
    <circle cx="286" cy="196" r="7" fill="${e}" opacity=".8"/>
    <path d="M224 236 C 240 248 260 248 276 236" fill="none" stroke="${$.lead}" stroke-width="3" stroke-linecap="round"/>
    <!-- the wall -->
    <g filter="url(#sh-${t})">${r}</g>
    <!-- structural damage: a black breach punched through the courses -->
    <path d="M236 322 L214 400 L246 452 L212 530 L296 530 L266 452 L294 400 L272 322 Z" fill="${$.black}"/>
    <path d="M236 322 L214 400 L246 452 L212 530" fill="none" stroke="${e}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M272 322 L294 400 L266 452 L296 530" fill="none" stroke="${e}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- tiny defenders on the wall top -->
    ${J(120,268,.34,$.steel,{sw:96})}
    ${J(352,268,.34,$.steel,{sw:96})}
    ${J(60,300,.3,$.muted,{sw:96})}
    <!-- the red consequence line: the threat crosses the wall and reaches a defender -->
    <path d="M250 236 C 250 300 190 300 150 330 C 120 352 130 396 96 300" fill="none" stroke="${e}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="250" cy="236" r="5" fill="${e}"/>
    <path d="M96 300 l-2 -18 12 8z" fill="${e}"/>
    ${de(e)}
  </svg>`}function ma(e){let t="mode-tomo",l=Array.from({length:6},(T,I)=>{let z=I/6*Math.PI*2+Math.PI/2;return{x:250+Math.cos(z)*150,y:360+Math.sin(z)*117,i:I}}),d="";for(let T=0;T<6;T++){let I=l[T],z=l[(T+1)%6],F=I.i===4||z.i===4;d+=`<line x1="${I.x}" y1="${I.y}" x2="${z.x}" y2="${z.y}" stroke="${F?e:$.steel}" stroke-width="${F?2:1.2}" opacity="${F?".9":".32"}" ${F?'stroke-dasharray="5 7"':""}/>`}let x=l.map(T=>T.i===4?J(T.x-22,T.y-40,.4,e,{sw:94}):J(T.x-22,T.y-40,.4,$.lead,{sw:94})).join("");return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="حلقة أصدقاء تحت عين مراقبة، خطوط ثقة تربطهم، وخط واحد أحمر مقطوع لواحد يخفي قراره">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <!-- the observing eye above, casting a cone over the circle -->
    <path d="M250 96 L120 300 L380 300 Z" fill="${e}" opacity=".05"/>
    <ellipse cx="250" cy="96" rx="46" ry="24" fill="${$.ink}" stroke="${$.lead}" stroke-width="2"/>
    <circle cx="250" cy="96" r="12" fill="${$.charcoal}" stroke="${e}" stroke-width="2"/>
    <circle cx="250" cy="96" r="4" fill="${e}"/>
    <!-- trust lines, then the seated group -->
    <g>${d}</g>
    <g filter="url(#sh-${t})">${x}</g>
    <!-- the private contradiction: a phone by the highlighted seat with a diverging mark -->
    ${Be(l[4].x+30,l[4].y+8,.6,14,e)}
    ${de(e)}
  </svg>`}function ga(e){let t="mode-kaiji",r="",i="";for(let a=0;a<6;a++){let o=70+a*62,l=60+a*46,d=58;r+=`<rect x="${o}" y="${470-l}" width="${d}" height="${l}" fill="${a===5?$.graphite:$.ink}" stroke="${$.lead}" stroke-width="1.4"/>`;for(let x=0;x<=a;x++)i+=`<ellipse cx="${o+d/2}" cy="${470-l-6-x*9}" rx="17" ry="5.5" fill="${x===a&&a>=3?e:$.charcoal}" stroke="${$.steel}" stroke-width="1"/>`}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="درج صاعد من الرهانات المتزايدة ينتهي بحافة ضيقة، وخط أحمر يصعد ثم يرجع هابطًا إلى لاعب وحيد">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <g filter="url(#sh-${t})">${r}</g>
    ${i}
    <!-- the narrowing edge at the top -->
    <path d="M442 64 L470 64 L470 178 L442 200 Z" fill="${$.black}"/>
    <line x1="442" y1="64" x2="442" y2="200" stroke="${e}" stroke-width="2" opacity=".7"/>
    <!-- lone player at the foot of the climb -->
    ${J(38,372,.62,$.muted,{sw:92})}
    <!-- the risk line: climbs the stairs, narrows, then loops back down onto the player -->
    <path d="M92 462 L132 462 L154 416 L194 416 L216 370 L256 370 L278 300 L318 300 L340 236 L400 200
             C 470 168 470 300 300 320 C 150 338 120 392 92 452" fill="none" stroke="${e}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="92" cy="462" r="5" fill="${e}"/>
    <path d="M92 452 l-8 -12 16 -2z" fill="${e}"/>
    ${de(e)}
  </svg>`}function ha(e){let t="mode-geass",o=Array.from({length:6},(T,I)=>{let z=I/6*Math.PI*2-Math.PI/2;return{x:250+Math.cos(z)*178,y:300+Math.sin(z)*178,i:I}}),l=3,d="",x="";return o.forEach(T=>{let I=T.i===l,z=I?T:{x:250,y:300},F=I?{x:250,y:300}:T,ae=(z.x+F.x)/2+(F.y-z.y)*.14,Xe=(z.y+F.y)/2-(F.x-z.x)*.14;d+=`<path d="M${z.x} ${z.y} Q ${ae} ${Xe} ${F.x} ${F.y}" fill="none" stroke="${I?e:$.steel}" stroke-width="${I?2.4:1.4}" opacity="${I?".9":".42"}" ${I?'stroke-dasharray="6 6"':""}/>`;let nt=Math.atan2(F.y-Xe,F.x-ae);x+=`<path transform="translate(${F.x} ${F.y}) rotate(${nt*180/Math.PI})" d="M0 0 l-11 -5 l0 10z" fill="${I?e:$.steel}" opacity="${I?".95":".5"}"/>`,x+=`<circle cx="${T.x}" cy="${T.y}" r="16" fill="${I?e:$.graphite}" stroke="${$.lead}" stroke-width="1.6"/>`}),`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="عقدة قيادة مركزية تصدر أوامر لعقد حليفة حولها، وأمر واحد أحمر ينعكس راجعًا إلى المركز">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <g>${d}</g>
    <g filter="url(#sh-${t})">${x}</g>
    <!-- the hidden order at the centre: a command sigil -->
    <circle cx="250" cy="300" r="42" fill="${$.ink}" stroke="${e}" stroke-width="2.4"/>
    <circle cx="250" cy="300" r="24" fill="none" stroke="${e}" stroke-width="1.6" opacity=".6"/>
    <path d="M250 270 L250 330 M220 300 L280 300" stroke="${e}" stroke-width="1.6" opacity=".7"/>
    <circle cx="250" cy="300" r="6" fill="${e}"/>
    ${de(e)}
  </svg>`}function fa(e){let t="mode-jjk",n="";for(let a=0;a<8;a++){let o=a/8*Math.PI*2,l=250+Math.cos(o)*210,d=320+Math.sin(o)*230;n+=`<path d="M${l} ${d} Q ${250+Math.cos(o)*90} ${320+Math.sin(o)*90} 250 320" fill="none" stroke="${$.steel}" stroke-width="1.2" opacity=".3"/>`}return`<svg class="mode-cover-art" viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="علامة لعنة ثابتة على شخص، طاقة تُمتصّ نحوه ثم تُحوّل وترجع إليه عبر قوس متأخّر">
    ${pe(e,t)}
    <rect width="500" height="600" fill="url(#sky-${t})"/><rect width="500" height="600" fill="url(#glow-${t})"/>
    <!-- the cursed field: converging energy + concentric rings -->
    <g>${n}</g>
    <circle cx="250" cy="320" r="120" fill="none" stroke="${e}" stroke-width="1.2" opacity=".24"/>
    <circle cx="250" cy="320" r="84" fill="none" stroke="${e}" stroke-width="1.2" opacity=".34"/>
    <!-- the marked figure -->
    <g filter="url(#sh-${t})">${J(210,224,.72,$.charcoal,{sw:92})}</g>
    <!-- the persistent mark on its owner -->
    <path d="M234 276 L266 276 M250 260 L250 292 M238 264 L262 288 M262 264 L238 288" stroke="${e}" stroke-width="2.4" stroke-linecap="round"/>
    <!-- the delayed return: power leaves, curves wide, and comes back to its owner -->
    <path d="M250 280 C 400 200 450 440 290 470 C 190 488 210 380 250 334" fill="none" stroke="${e}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="250" cy="280" r="5" fill="${e}"/>
    <path d="M250 334 l-12 -8 -2 16z" fill="${e}"/>
    ${de(e)}
  </svg>`}var va={majlis:tr,classroom:sa,siege:la,blackout:ca,orbit:da,hotel:pa,"attack-on-titan":ua,"tomodachi-game":ma,kaiji:ga,"code-geass":ha,"jujutsu-kaisen":fa};function Ge(e,t){return(va[e]??tr)(t)}var H=Le,gt={players:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M16 6.2a3 3 0 0 1 0 5.6"/><path d="M18 14.5c1.9.5 3.5 2.2 3.5 4.5"/></svg>',duration:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/></svg>',intensity:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>'};function ft(e){return`<span class="mode-flag ${e.availability}">${Ke(e.availability)}</span>`}function rr(e){return`<ul class="mode-meta" aria-label="مواصفات الطور">
    <li>${gt.players}<span>${H(e.players)}</span></li>
    <li>${gt.duration}<span>${H(e.duration)}</span></li>
    <li>${gt.intensity}<span>${H(e.intensity)}</span></li>
  </ul>`}function vt(e){return e.availability==="playable"?`<a class="btn primary" data-link="${e.playRoute}">ابدأ لعبة</a>`:e.availability==="waitlist"?`<button class="btn primary mode-waitlist" type="button" data-mode="${e.id}">أضفني لقائمة الانتظار</button>`:'<button class="btn primary" type="button" disabled>قريبًا</button>'}function ba(e){return e.availability!=="playable"?vt(e):e.price!==""&&e.price!=="مجاني"&&!e.priceNote?`<a class="btn primary" data-link="/checkout?kind=mode&id=${e.id}">اشتر الطور</a>`:`<a class="btn primary" data-link="${e.playRoute}">ابدأ بهذا الطور</a>`}function xa(e){return`<article class="mode-featured" style="--accent:${e.accent}">
    <a class="mode-featured-art" data-link="/modes/mode?id=${e.id}" aria-label="استعرض ${H(e.name)}">${Ge(e.id,e.accent)}</a>
    <div class="mode-featured-copy">
      <div class="mode-flags">${ft(e)}<span class="mode-code" dir="ltr">${H(e.codename)}</span></div>
      <h2>${H(e.name)}</h2>
      <p class="mode-premise">${H(e.premise)}</p>
      ${rr(e)}
      <p class="mode-hook"><span>الخبيئة</span>${H(e.hook)}</p>
      <div class="mode-actions">${vt(e)}<a class="btn ghost" data-link="/modes/mode?id=${e.id}">استعرض الطور</a></div>
    </div>
  </article>`}function ht(e){let t=ye(e)==="anime",r=t?`<p class="mode-hook mode-hook-sm"><span>الضغط</span>${H(e.hook)}</p><button class="btn primary" type="button" disabled>قريبًا</button>`:`<div class="mode-card-foot"><div class="mode-price">${e.availability==="playable"?`<b>${H(e.price)}</b>${e.priceNote?`<span>${H(e.priceNote)}</span>`:""}`:`<b>${H(e.price)}</b><span>${Ke(e.availability)}</span>`}</div>${vt(e)}</div>`;return`<article class="mode-card ${e.availability}${t?" anime":""}" style="--accent:${e.accent}" data-mode="${e.id}">
    <a class="mode-card-art" data-link="/modes/mode?id=${e.id}" aria-label="استعرض ${H(e.name)}">
      ${Ge(e.id,e.accent)}
      <span class="mode-enter">استعرض الطور</span>
    </a>
    <div class="mode-card-body">
      <div class="mode-flags">${ft(e)}<span class="mode-code" dir="ltr">${H(e.codename)}</span></div>
      <h3><a data-link="/modes/mode?id=${e.id}">${H(e.name)}</a></h3>
      <p class="mode-premise">${H(e.premise)}</p>
      ${rr(e)}
      ${r}
    </div>
  </article>`}function ya(){let e=be.filter(o=>ye(o)==="live"),t=be.filter(o=>ye(o)==="original"),r=be.filter(o=>ye(o)==="anime"),i=e[0]??be[0],n=e.slice(1);return{active:"modes",title:"الأطوار",description:"عوالم BACKFIRE — طور متاح الآن، أطوار أصلية قادمة، وعوالم مستوحاة من الأنمي.",html:`<main id="main-content" class="product-page modes-page" tabindex="-1">
    <header class="product-hero"><div>
      <span class="eyebrow">أطوار BACKFIRE</span>
      <h1>عوالم تُلعب،<br>لا تُشترى.</h1>
      <p>كل طور عالم بقواعده وتوتره، بس القلب واحد: معلومة مخبّأة، قرار سرّي، وعاقبة ترجع.</p>
    </div></header>
    <aside class="modes-note" role="note"><span class="demo-dot"></span><div><b>طور واحد يُلعب الحين، والباقي معاينة</b><span>الأطوار القادمة أفكار بصرية — بلا شراء ولا تفعيل، وبلا زر «ابدأ». نبيّنها عشان تشوف وين رايحة اللعبة.</span></div></aside>

    <section class="modes-section modes-section-live" aria-labelledby="sec-live">
      <div class="modes-section-head"><span class="modes-section-tag live">متاح الآن</span><h2 id="sec-live">ابدأ من هنا</h2><p>الطور الأساسي — أول ما تلعبونه، ومجاني ضمن اللعبة.</p></div>
      ${xa(i)}
      ${n.length?`<section class="modes-grid">${n.map(ht).join("")}</section>`:""}
    </section>

    <section class="modes-section modes-section-original" aria-labelledby="sec-original">
      <div class="modes-section-head"><span class="modes-section-tag">قريبًا</span><h2 id="sec-original">أطوار BACKFIRE الأصلية</h2><p>عوالم أصلية من صميم اللعبة — كل واحد يقلب قاعدة ويرفع التوتر.</p></div>
      <section class="modes-grid">${t.map(ht).join("")}</section>
    </section>

    <section class="modes-section modes-section-anime" aria-labelledby="sec-anime">
      <div class="modes-section-head"><span class="modes-section-tag anime">مستوحى من الأنمي — قريبًا</span><h2 id="sec-anime">عوالم مستوحاة من الأنمي</h2><p>أفكار طور نأخذ إلهامها من أجواء أنميات معروفة، ونحوّلها لضغط BACKFIRE. معاينة فقط — بلا شراء.</p></div>
      <section class="modes-grid">${r.map(ht).join("")}</section>
    </section>

    <section class="modes-store-link">
      <div><span class="eyebrow">تخصيص</span><h2>تبغى تغيّر شكل الجلسة؟</h2><p>مظاهر وإطارات ومؤثرات عرض اختيارية — تجميلية بس، بلا أي أفضلية باللعب.</p></div>
    </section>
  </main>`,bind:ar}}function wa(e){return`<ol class="mode-beats">${e.beats.map(t=>`<li><b class="beat-mark" aria-hidden="true"></b><span>${H(t)}</span></li>`).join("")}</ol>`}function ka(e){let t=er(new URLSearchParams(e).get("id")??"");if(!t)return{active:"modes",title:"الطور غير موجود",description:"لم نجد هذا الطور.",html:'<main id="main-content" class="product-page" tabindex="-1"><section class="empty-state panel"><span class="empty-glyph">؟</span><h2>هذا الطور غير موجود</h2><p>يمكن أن الرابط تغيّر. ارجع لصفحة الأطوار واختر عالمًا.</p><a class="btn primary" data-link="/modes">كل الأطوار</a></section></main>'};let r=`<main id="main-content" class="product-page mode-detail-page" tabindex="-1" style="--accent:${t.accent}">
    <a class="mode-back" data-link="/modes">← كل الأطوار</a>
    <section class="mode-detail">
      <div class="mode-detail-art panel">${Ge(t.id,t.accent)}<div class="mode-detail-art-cap">${ft(t)}<span class="mode-code" dir="ltr">${H(t.codename)}</span></div></div>
      <div class="mode-detail-copy">
        <h1>${H(t.name)}</h1>
        <p class="mode-detail-premise">${H(t.premise)}</p>
        <p class="mode-hook"><span>الخبيئة</span>${H(t.hook)}</p>
        <p class="mode-brief">${H(t.brief)}</p>
        <dl class="mode-detail-meta">
          <div><dt>اللاعبون</dt><dd>${H(t.players)}</dd></div>
          <div><dt>المدة</dt><dd>${H(t.duration)}</dd></div>
          <div><dt>التوتر</dt><dd>${H(t.intensity)}</dd></div>
          <div><dt>الحالة</dt><dd>${Ke(t.availability)}</dd></div>
        </dl>
        <div class="mode-detail-price"><b>${H(t.price)}</b>${t.priceNote?`<span>${H(t.priceNote)}</span>`:t.availability!=="playable"?"<span>لا شراء فعلي بعد</span>":""}</div>
        <div class="mode-actions">${ba(t)}<a class="btn ghost" data-link="/how-to-play">كيف تُلعب الأطوار</a></div>
        <p class="mode-waitlist-note" hidden role="status"></p>
      </div>
    </section>
    <section class="mode-round">
      <div class="mode-round-head"><span class="eyebrow">كيف تمرّ الجولة</span><h2>ثلاث لحظات في ${H(t.name)}</h2><p>معاينة إيقاع — الطور لسه ما نزل.</p></div>
      ${wa(t)}
    </section>
  </main>`;return{active:"modes",title:t.name,description:t.premise,html:r,bind:ar}}function ar(){document.querySelectorAll(".mode-waitlist").forEach(e=>{e.addEventListener("click",()=>{e.disabled=!0,e.classList.add("on"),e.textContent="في قائمة انتظارك ✓";let t=document.querySelector(".mode-waitlist-note");t&&(t.hidden=!1,t.textContent="هذه معاينة محلية — التسجيل الفعلي في قائمة الانتظار يبدأ عند إطلاق الطور. لم نرسل أي بيانات.")})})}function ir(){let e=be.filter(n=>ye(n)==="live"),t=be.filter(n=>ye(n)==="original"),r=be.filter(n=>ye(n)==="anime");return`<section class="home-modes on-dark" data-reveal>
    <div class="home-modes-head">
      <span class="eyebrow">عوالم BACKFIRE</span>
      <h2>طور واحد يبدأ الليلة.<br><em>وعوالم كثيرة على الطريق.</em></h2>
      <p>نفس القلب — معلومة مخبّأة وقرار سرّي وعاقبة ترجع — بس كل عالم يغيّر القاعدة والتوتر: أطوار أصلية، وعوالم مستوحاة من الأنمي.</p>
    </div>
    <div class="home-modes-rail">
      ${[...e.slice(0,1),...t.slice(0,2),...r.slice(0,2)].map(n=>`<a class="home-mode" data-link="/modes/mode?id=${n.id}" style="--accent:${n.accent}" aria-label="استعرض ${H(n.name)}">
        <span class="home-mode-art">${Ge(n.id,n.accent)}</span>
        <span class="home-mode-cap"><span class="mode-flag ${n.availability}">${Ke(n.availability)}</span><b>${H(n.name)}</b><small dir="ltr">${H(n.codename)}</small></span>
      </a>`).join("")}
    </div>
    <div class="home-modes-cta"><a class="btn ghost lg" data-link="/modes">استكشف كل الأطوار</a></div>
  </section>`}var bt=new Set(["/modes","/modes/mode"]);function nr(e,t=""){return e==="/modes/mode"?ka(t):ya()}function or(){return`
  .modes-page .product-hero h1{line-height:.98}
  .mode-cover-art{display:block;width:100%;height:100%;object-fit:cover}

  /* local-only note (neutral, distinct from the amber demo banner) */
  .modes-note{display:flex;align-items:flex-start;gap:12px;margin:0 0 30px;padding:14px 16px;border:1px solid var(--line-2);border-radius:var(--r-2);background:var(--surface);color:var(--text-2)}
  .modes-note>div{display:grid;gap:3px}.modes-note b{color:var(--text)}.modes-note span:last-child{font-size:14px}
  .modes-note .demo-dot{background:var(--bf-red);box-shadow:0 0 14px var(--bf-red)}

  /* shared mode chrome */
  .mode-flags{display:flex;align-items:center;gap:10px}
  .mode-flag{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:900;letter-spacing:.04em;padding:5px 11px;border-radius:var(--r-pill);border:1px solid var(--line-2)}
  .mode-flag::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}
  .mode-flag.playable{color:var(--bf-red-soft);border-color:color-mix(in srgb,var(--bf-red-soft) 45%,transparent);background:color-mix(in srgb,var(--bf-red) 10%,transparent)}
  .mode-flag.playable::before{box-shadow:0 0 8px currentColor}
  .mode-flag.coming-soon{color:var(--bf-muted)}
  .mode-flag.waitlist{color:var(--bf-white)}
  .mode-code{font:900 11px/1 'Arial',sans-serif;letter-spacing:.16em;color:var(--bf-gray)}
  .mode-premise{color:var(--text);font-weight:700;line-height:1.5;margin:0}
  .mode-meta{display:flex;flex-wrap:wrap;gap:8px 18px;list-style:none;margin:0;padding:0}
  .mode-meta li{display:inline-flex;align-items:center;gap:7px;color:var(--text-2);font-size:14px;font-weight:700}
  .mode-meta svg{width:17px;height:17px;color:color-mix(in srgb,var(--accent) 78%,var(--bf-muted));flex:0 0 auto}
  .mode-hook{display:grid;gap:4px;margin:0;padding:14px 16px;border-inline-start:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);border-radius:0 var(--r-2) var(--r-2) 0;color:var(--text);font-weight:700;line-height:1.5}
  .mode-hook span{font-size:11px;font-weight:900;letter-spacing:.12em;color:color-mix(in srgb,var(--accent) 82%,var(--bf-white));text-transform:uppercase}
  .mode-actions{display:flex;gap:10px;flex-wrap:wrap}
  .btn.on{background:color-mix(in srgb,var(--bf-red) 22%,var(--surface));border-color:var(--line-2);color:var(--bf-white)}

  /* featured mode — the playable one, cinematic and wide */
  .mode-featured{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:clamp(20px,3vw,44px);align-items:stretch;margin:0 0 clamp(40px,6vw,68px);padding:clamp(18px,2.2vw,26px);border:1px solid var(--line-2);border-radius:var(--r-3);background:linear-gradient(140deg,color-mix(in srgb,var(--accent) 12%,var(--surface-2)),var(--surface));position:relative;overflow:hidden}
  .mode-featured::before{content:'';position:absolute;inset:0;background:radial-gradient(80% 90% at 12% 0,color-mix(in srgb,var(--accent) 16%,transparent),transparent 60%);pointer-events:none}
  .mode-featured-art{position:relative;z-index:1;display:block;border-radius:var(--r-2);overflow:hidden;aspect-ratio:5/6;box-shadow:0 30px 80px rgba(0,0,0,.5);transition:transform var(--t-comp) var(--e-out)}
  .mode-featured-art:hover{transform:translateY(-4px)}
  .mode-featured-copy{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:6px 4px}
  .mode-featured-copy h2{font-size:clamp(34px,4.6vw,60px);line-height:1;letter-spacing:-.03em;margin:2px 0}
  .mode-featured-copy .mode-premise{font-size:clamp(17px,1.5vw,21px)}

  /* three labelled sections: متاح الآن / الأصلية / مستوحى من الأنمي */
  .modes-section{margin:0 0 clamp(46px,7vw,80px)}
  .modes-section-head{margin:0 0 22px;padding-bottom:16px;border-bottom:1px solid var(--line)}
  .modes-section-head h2{font-size:var(--fs-h2);margin:10px 0 6px;letter-spacing:-.02em}
  .modes-section-head p{color:var(--muted);font-size:15px;line-height:1.6;margin:0;max-width:60ch}
  .modes-section-tag{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:900;letter-spacing:.04em;padding:5px 12px;border-radius:var(--r-pill);border:1px solid var(--line-2);color:var(--bf-muted)}
  .modes-section-tag::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor}
  .modes-section-tag.live{color:var(--bf-red-soft);border-color:color-mix(in srgb,var(--bf-red-soft) 45%,transparent);background:color-mix(in srgb,var(--bf-red) 10%,transparent)}
  .modes-section-tag.live::before{box-shadow:0 0 8px currentColor}
  .modes-section-tag.anime{color:#cbb9e6;border-color:color-mix(in srgb,#8a6fb8 45%,transparent);background:color-mix(in srgb,#8a6fb8 12%,transparent)}
  .modes-section-live .mode-featured{margin-bottom:0}
  /* anime concept cards read as previews: dimmed cover, pressure line, disabled action */
  .mode-card.anime .mode-hook-sm{margin:0;font-size:13px;padding:11px 13px}
  .mode-card.anime .mode-hook-sm span{font-size:10px}
  .mode-card.anime .btn[disabled]{margin-top:12px;width:100%;opacity:.68;cursor:not-allowed}
  .mode-card.anime .mode-card-art::after{background:linear-gradient(180deg,rgba(8,8,8,.28) 0,transparent 34%,color-mix(in srgb,var(--accent) 16%,transparent) 76%,rgba(8,8,8,.82))}

  /* portal grid */
  .modes-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
  .mode-card{display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line-2);border-radius:var(--r-3);background:linear-gradient(180deg,var(--surface-2),var(--surface));transition:transform var(--t-comp) var(--e-out),border-color var(--t-comp),box-shadow var(--t-comp)}
  .mode-card:hover{transform:translateY(-6px);border-color:color-mix(in srgb,var(--accent) 55%,var(--line-2));box-shadow:0 30px 70px rgba(0,0,0,.45),0 0 0 1px color-mix(in srgb,var(--accent) 30%,transparent)}
  .mode-card-art{position:relative;display:block;aspect-ratio:5/6;overflow:hidden;border-bottom:1px solid var(--line)}
  .mode-card-art::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 52%,color-mix(in srgb,var(--accent) 14%,transparent) 78%,rgba(8,8,8,.72));pointer-events:none}
  .mode-card-art .mode-cover-art{transition:transform var(--t-comp) var(--e-out)}
  .mode-card:hover .mode-card-art .mode-cover-art{transform:scale(1.045)}
  .mode-enter{position:absolute;z-index:2;inset-block-end:12px;inset-inline-start:14px;padding:7px 13px;border-radius:var(--r-pill);background:color-mix(in srgb,var(--accent) 88%,#000);color:var(--bf-white);font-size:12px;font-weight:900;opacity:0;transform:translateY(6px);transition:opacity var(--t-fast),transform var(--t-fast)}
  .mode-card:hover .mode-enter,.mode-card-art:focus-visible .mode-enter{opacity:1;transform:none}
  .mode-card-body{display:flex;flex-direction:column;gap:12px;padding:18px 18px 20px}
  .mode-card-body h3{margin:0;font-size:21px;letter-spacing:-.01em}
  .mode-card-body h3 a{color:inherit}
  .mode-card-body .mode-premise{font-size:15px;color:var(--text-2);font-weight:700;min-height:2.8em}
  .mode-card-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:14px;border-top:1px solid var(--line)}
  .mode-price{display:grid;gap:1px}.mode-price b{font-size:17px;color:var(--text)}.mode-price span{font-size:11px;color:var(--muted);font-weight:700}

  .modes-store-link{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:clamp(44px,6vw,72px) 0 0;padding:clamp(24px,3vw,36px);border:1px solid var(--line);border-radius:var(--r-3);background:var(--bg-1)}
  .modes-store-link h2{margin:8px 0 6px;font-size:clamp(22px,2.6vw,30px);letter-spacing:-.02em}
  .modes-store-link p{margin:0;color:var(--text-2);max-width:52ch;line-height:1.6}

  /* mode detail */
  .mode-back{display:inline-block;margin:0 0 14px;padding:4px 2px;color:var(--muted);font-weight:800}
  .mode-back:hover{color:var(--text)}
  .mode-detail{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:clamp(22px,4vw,52px);align-items:start}
  .mode-detail-art{position:relative;padding:0;overflow:hidden;aspect-ratio:5/6;border-radius:var(--r-3)}
  .mode-detail-art .mode-cover-art{width:100%;height:100%}
  .mode-detail-art-cap{position:absolute;inset-block-end:14px;inset-inline:14px;display:flex;align-items:center;justify-content:space-between;gap:10px}
  .mode-detail-copy{display:flex;flex-direction:column;gap:16px;padding-top:6px}
  .mode-detail-copy h1{font-size:clamp(40px,6vw,74px);line-height:.98;letter-spacing:-.03em;margin:0}
  .mode-detail-premise{font-size:clamp(18px,1.7vw,23px);font-weight:800;color:var(--text);line-height:1.4;margin:0}
  .mode-brief{color:var(--text-2);line-height:1.8;margin:0;font-size:16px}
  .mode-detail-meta{display:grid;grid-template-columns:repeat(4,1fr);margin:6px 0;border-block:1px solid var(--line)}
  .mode-detail-meta>div{display:grid;gap:5px;padding:16px 4px;border-inline-end:1px solid var(--line)}
  .mode-detail-meta>div:last-child{border-inline-end:0}
  .mode-detail-meta dt{color:var(--muted);font-size:12px;font-weight:800;letter-spacing:.04em}
  .mode-detail-meta dd{margin:0;font-weight:900;font-size:16px}
  .mode-detail-price{display:flex;align-items:baseline;gap:10px}
  .mode-detail-price b{font-size:26px}.mode-detail-price span{color:var(--muted);font-size:13px;font-weight:700}
  .mode-waitlist-note{margin:0;color:var(--text-2);font-size:13px;line-height:1.6}

  .mode-round{margin:clamp(50px,7vw,86px) 0 0;padding-top:clamp(30px,4vw,44px);border-top:1px solid var(--line)}
  .mode-round-head{margin-bottom:26px}
  .mode-round-head h2{font-size:var(--fs-h2);margin:12px 0 0;letter-spacing:-.02em}
  .mode-beats{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line)}
  .mode-beats li{list-style:none;display:flex;gap:14px;align-items:flex-start;padding:26px 22px;background:var(--bg);min-height:120px}
  .mode-beats .beat-mark{flex:0 0 auto;width:9px;height:9px;margin-top:8px;background:var(--accent);transform:rotate(45deg)}
  .mode-beats span{font-size:17px;font-weight:700;color:var(--text);line-height:1.5}

  @media(max-width:900px){
    .mode-featured{grid-template-columns:1fr}
    .mode-featured-art{aspect-ratio:16/12;max-height:420px}
    .modes-grid{grid-template-columns:repeat(2,1fr)}
    .mode-detail{grid-template-columns:1fr}
    .mode-detail-art{max-width:440px;margin-inline:auto}
    .mode-beats{grid-template-columns:1fr}
    .mode-beats li{min-height:0}
  }
  @media(max-width:640px){
    .modes-grid{grid-template-columns:1fr}
    .mode-card-art{aspect-ratio:16/11}
    .mode-detail-meta{grid-template-columns:repeat(2,1fr)}
    .mode-detail-meta>div:nth-child(2n){border-inline-end:0}
    .mode-detail-meta>div:nth-child(-n+2){border-bottom:1px solid var(--line)}
    .modes-store-link{flex-direction:column;align-items:flex-start}
    .mode-featured-copy .mode-premise{min-height:0}
  }
  @media(prefers-reduced-motion:reduce){
    .mode-card,.mode-featured-art,.mode-card-art .mode-cover-art,.mode-enter{transition:none}
  }

  /* ---- home page featured-modes band (dark) ---- */
  .home-modes{position:relative;padding:clamp(80px,12vh,140px) var(--pad);background:radial-gradient(84% 80% at 78% 8%,#141013,var(--bf-black) 62%)}
  .home-modes-head{max-width:var(--maxw);margin:0 auto clamp(34px,5vw,54px)}
  .home-modes-head h2{font-size:clamp(2.1rem,4vw,4rem);line-height:1;letter-spacing:-.025em;margin:14px 0 16px;text-wrap:balance}
  .home-modes-head p{color:var(--bf-muted);font-size:clamp(16px,1.3vw,19px);line-height:1.7;max-width:52ch;margin:0}
  .home-modes-rail{max-width:var(--maxw);margin:0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
  .home-mode{position:relative;display:block;border-radius:var(--r-3);overflow:hidden;border:1px solid var(--line);background:var(--bf-charcoal);transition:transform var(--t-comp) var(--e-out),border-color var(--t-comp)}
  .home-mode:hover{transform:translateY(-6px);border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
  .home-mode-art{display:block;aspect-ratio:5/6;overflow:hidden}
  .home-mode-art .mode-cover-art{width:100%;height:100%;transition:transform var(--t-comp) var(--e-out)}
  .home-mode:hover .mode-cover-art{transform:scale(1.05)}
  .home-mode-cap{position:absolute;inset-block-end:0;inset-inline:0;display:grid;gap:3px;padding:16px 16px 14px;background:linear-gradient(transparent,rgba(8,8,8,.5) 34%,rgba(8,8,8,.92));text-align:start}
  .home-mode-cap .mode-flag{margin-bottom:6px;width:max-content;font-size:11px;padding:4px 9px}
  .home-mode-cap b{font-size:19px;color:var(--bf-white);letter-spacing:-.01em}
  .home-mode-cap small{font:900 10px/1 'Arial',sans-serif;letter-spacing:.16em;color:var(--bf-gray)}
  .home-modes-cta{max-width:var(--maxw);margin:clamp(30px,4vw,44px) auto 0;display:flex}
  @media(max-width:900px){.home-modes-rail{grid-template-columns:repeat(2,1fr)}}
  @media(max-width:560px){.home-modes-rail{grid-template-columns:1fr 1fr;gap:12px}.home-mode-cap b{font-size:16px}.home-modes-cta .btn{width:100%}}
  `}var xt="BACKFIRE";var sr="/og-backfire.png";var $a="demo@dass.local";function tt(e){return e.replaceAll("دسّ",xt).replaceAll($a,"demo@backfire.local")}var Ma="/play?code=BF24X7",lr=["#b3202d","#7e151e","#8a4a2e","#5c5c60","#a3a3a5","#d24850"];function Ea(e){return lr[e%lr.length]??"#b3202d"}function Y(e,t,r=""){return`<span class="p-av ${r}" style="--av:${Ea(t)}">${e}</span>`}var ze={support:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V7"/><path d="M6 13l6-6 6 6"/></svg>',attack:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v13"/><path d="M6 11l6 6 6-6"/></svg>',vault:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3.4"/><path d="M12 12v3.6"/></svg>'};function Aa(e){return`<span class="gs-ring" style="--p:${e}"></span>`}function La(e,t,r){return`<div class="scr scr-secret"><span class="scr-eyebrow">${e}</span><p class="scr-lead">${t}</p><div class="scr-seal"><span class="seal-mark"></span><span>${r}</span></div></div>`}function Ca(e="round"){return e==="lobby"?`<div class="game-screen tv-lobby-screen" data-product-screen="tv-lobby">
      <header class="gs-hud"><span class="gs-brand">BACKFIRE</span><span class="gs-chip live">غرفة مفتوحة</span></header>
      <div class="lobby-body">
        <div class="lobby-qr">${_t(Ma,"#0d0d0e","#f1f0ec",2)}</div>
        <div class="lobby-join"><small>امسح الرمز من جوالك أو اكتبه</small><strong dir="ltr">BF24X7</strong><span class="lobby-count">٤ / ٨ جاهزين</span></div>
      </div>
      <div class="lobby-roster">${Y("ي",0)}${Y("ت",1)}${Y("س",2)}${Y("ر",3)}${Y("٥",4,"ghost")}${Y("٦",5,"ghost")}</div>
    </div>`:e==="reveal"?`<div class="game-screen tv-reveal-screen" data-product-screen="tv-reveal">
      <header class="gs-hud"><span class="gs-brand">BACKFIRE</span><span class="gs-phase">الكشف</span><span class="gs-round mono" dir="ltr">4 / 8</span></header>
      <div class="reveal-list">
        <article class="rv dassa">${Y("ت",1)}<div class="rv-copy"><small>تركي قال إنه بيدعم يزيد</small><b>غيّر قراره من وراهم</b></div><em class="rv-tag dassa">دسّة</em></article>
        <article class="rv kept">${Y("ي",0)}<div class="rv-copy"><small>يزيد ثبّت على كلامه</small><b>التزم بوعده قدّام المجلس</b></div><em class="rv-tag kept">التزم</em></article>
      </div>
      <footer class="reveal-foot"><span>الأثر الجاي</span><strong>المسار رجع على تركي</strong></footer>
    </div>`:e==="consequence"?`<div class="game-screen tv-conseq-screen" data-product-screen="tv-consequence">
      <header class="gs-hud"><span class="gs-brand">BACKFIRE</span><span class="gs-phase">النتيجة العامة</span><span class="gs-round mono" dir="ltr">4 / 8</span></header>
      <div class="conseq-body"><span class="conseq-eyebrow">تغيّر إيقاع الغرفة</span><h3>طاحت خزنة راكان،<br><em>وارتفع رصيد تركي.</em></h3></div>
      <div class="conseq-bars">
        <span class="cb up" style="--h:78%">${Y("ت",1)}<i>+٦</i></span>
        <span class="cb up" style="--h:54%">${Y("ي",0)}<i>+٢</i></span>
        <span class="cb flat" style="--h:40%">${Y("س",2)}<i>٠</i></span>
        <span class="cb down" style="--h:22%">${Y("ر",3)}<i>−٤</i></span>
      </div>
    </div>`:`<div class="game-screen tv-round-screen" data-product-screen="tv-round">
    <header class="gs-hud"><span class="gs-brand">BACKFIRE</span><span class="gs-phase">الإعلان</span><span class="gs-round mono" dir="ltr">3 / 8</span>${Aa(.62)}</header>
    <div class="round-prompt"><small>أعلنوا نيّاتكم على جوالاتكم</small><strong class="round-count" dir="ltr">12</strong></div>
    <div class="round-floor">
      <span class="rf-col"><i class="rf-intent up">${ze.support}</i><span class="rf-bar" style="--h:70%"></span>${Y("ي",0)}</span>
      <span class="rf-col"><i class="rf-intent"></i><span class="rf-bar" style="--h:48%"></span>${Y("ت",1)}</span>
      <span class="rf-col"><i class="rf-intent dn">${ze.attack}</i><span class="rf-bar" style="--h:86%"></span>${Y("ر",3)}</span>
      <span class="rf-col"><i class="rf-intent"></i><span class="rf-bar" style="--h:34%"></span>${Y("س",2)}</span>
      <span class="rf-col wait"><i class="rf-intent">◌</i><span class="rf-bar" style="--h:58%"></span>${Y("خ",4)}</span>
    </div>
  </div>`}function Sa(e){let t={secret:"الجولة ٣",decision:"الإعلان",waiting:"قُفل",backfire:"الكشف",join:""};return t[e]?`<span class="app-chip">${t[e]}</span>`:'<span class="app-chip ghost">جوّالك</span>'}function Ta(e){switch(e){case"secret":return La("معلومة تخصّك وحدك","راكان يقدر يغيّر اتجاه القرار بعد ما تُقفلونه.","لا أحد غيرك يعرف هذا الآن");case"decision":return`<div class="scr scr-pick">
        <span class="scr-eyebrow">أعلن نيّتك</span>
        <div class="pick-acts"><span class="pa up on">${ze.support}<b>دعم</b></span><span class="pa dn">${ze.attack}<b>هجوم</b></span><span class="pa gd">${ze.vault}<b>خزنة</b></span></div>
        <span class="pick-label">أدعم مين؟</span>
        <div class="pick-chips"><span class="pchip on">${Y("ي",0,"sm")}يزيد</span><span class="pchip">${Y("ر",3,"sm")}راكان</span><span class="pchip">${Y("س",2,"sm")}سعود</span></div>
        <span class="scr-confirm">اقفل الفعل</span>
      </div>`;case"waiting":return`<div class="scr scr-wait"><span class="wait-seal">${ze.vault}</span><p class="scr-lead">أقفلت فعلك</p><span class="scr-note">ارفع عينك للتلفاز</span><div class="wait-dots"><i class="on"></i><i class="on"></i><i></i><i class="on"></i></div></div>`;case"backfire":return'<div class="scr scr-result"><span class="scr-eyebrow warn">رجع عليك</span><span class="result-arrow" aria-hidden="true">↩</span><p class="scr-lead">المسار الذي عطّلته صار طريقك الوحيد.</p><span class="result-delta" dir="ltr">−4</span><span class="scr-note">الجولة القادمة تغيّرت</span></div>';case"join":return'<div class="scr scr-join"><span class="scr-eyebrow">انضمام</span><b class="scr-title">خشّ المجلس</b><span class="join-field mono" dir="ltr">BF24X7</span><span class="join-field ghost">اسمك</span><span class="scr-confirm">انضم</span></div>'}}function rt(e,t,r="",i){return`<div class="phone-unit ${e} ${r}" data-product-screen="player-${e}">${t?`<span class="device-label">${t}</span>`:""}<div class="phone-shell">
    <span class="phone-island"></span><span class="phone-btn vol"></span><span class="phone-btn pow"></span>
    <div class="phone-screen">
      <div class="app-top"><span class="app-brand"><span class="app-mark"></span><b>BACKFIRE</b></span>${Sa(e)}</div>
      <div class="app-body">${i??Ta(e)}</div>
    </div>
    <span class="home-ind"></span>
  </div></div>`}function yt(e="round",t=""){return`<div class="tv-stage ${t}"><div class="tv-frame"><div class="tv-bezel">${Ca(e)}<span class="tv-glare" aria-hidden="true"></span></div><span class="tv-led"></span></div><div class="tv-neck"></div><div class="tv-foot"></div></div>`}var E={black:"#080808",ink:"#0c0c0d",charcoal:"#151517",graphite:"#222226",lead:"#3a3a40",steel:"#66666d",gray:"#808088",muted:"#9a9a9f",paper:"#f0efea",paperShadow:"#d8d6d0",white:"#fafaf7",red:"#b72e38",redDark:"#811c25",redSoft:"#c8454d"};function wt(e){return`<circle cx="50" cy="62" r="26" fill="${e}"/><path d="M4 150 C4 110 27 96 50 96 C73 96 96 110 96 150 Z" fill="${e}"/>`}function at(e,t,r,i){return`<g transform="translate(${e} ${t}) scale(${r})">${i}</g>`}function We(e,t,r,i,n,a=""){return`<rect x="${e}" y="${t}" width="${r}" height="${i}" fill="${n}"${a?" "+a:""}/>`}function Pa(e,t={}){let r=t.hr??24,i=t.hx??50,n=t.hy??62,a=t.sw??92,o=t.rise??0,l=t.neck??98,d=50-a/2,x=50+a/2,T=`M${d} 152 C${d} ${l+24+o} ${d+20} ${l+o} ${i} ${l} C${x-20} ${l-o} ${x} ${l+24-o} ${x} 152 Z`;return`<circle cx="${i}" cy="${n}" r="${r}" fill="${e}"/><path d="${T}" fill="${e}"/>`}function re(e,t,r,i,n={}){return at(e,t,r,Pa(i,n))}function Ye(e,t,r,i,n,a=""){let d=a?`<ellipse cx="0" cy="0" rx="40" ry="58" fill="${n}" opacity=".22" filter="url(#${a})"/>`:"";return`<g transform="translate(${e} ${t}) rotate(${i}) scale(${r})">${d}<rect x="${-30/2}" y="${-60/2}" width="30" height="60" rx="6" fill="${E.charcoal}" stroke="${E.lead}" stroke-width="1.4"/><rect x="${-30/2+3.5}" y="${-60/2+6}" width="23" height="48" rx="3" fill="${n}"/></g>`}function Ra(e,t,r,i){return[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],[4,0],[4,2],[1,4],[3,4],[4,4],[0,4]].map(([a,o])=>We(e+a*r,t+o*r,r*.8,r*.8,i,'opacity=".8"')).join("")}function cr(){return`<svg class="scene hero-scene" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" role="img" aria-label="غرفة معيشة: خمسة أشخاص حول تلفزيون واحد مضاء، كل واحد يمسك جوالًا، وخط أحمر يخرج من جوال إلى الشاشة ثم يعود كعاقبة نحو صاحبه">
    <defs>
      <radialGradient id="hero-glow" cx="50%" cy="34%" r="60%"><stop offset="0" stop-color="${E.red}" stop-opacity=".22"/><stop offset="1" stop-color="${E.red}" stop-opacity="0"/></radialGradient>
      <linearGradient id="hero-screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${E.graphite}"/><stop offset="1" stop-color="${E.black}"/></linearGradient>
      <filter id="hero-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="hero-sh" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity=".5"/></filter>
      <clipPath id="hero-tv"><rect x="330" y="84" width="340" height="196" rx="6"/></clipPath>
    </defs>
    <!-- ambient light thrown by the TV -->
    <ellipse cx="500" cy="220" rx="380" ry="250" fill="url(#hero-glow)"/>
    <!-- TV: the one shared screen -->
    <rect x="486" y="290" width="28" height="34" fill="${E.graphite}"/>
    <ellipse cx="500" cy="330" rx="78" ry="12" fill="${E.ink}"/>
    <g filter="url(#hero-sh)"><rect x="314" y="70" width="372" height="224" rx="12" fill="${E.charcoal}" stroke="${E.lead}" stroke-width="2"/></g>
    <rect x="330" y="84" width="340" height="196" rx="6" fill="url(#hero-screen)"/>
    <g clip-path="url(#hero-tv)">
      <line x1="330" y1="214" x2="670" y2="214" stroke="${E.steel}" stroke-width="1.4" opacity=".3"/>
      ${re(392,118,.74,E.steel,{hx:54,sw:96})}
      ${re(488,128,.66,E.lead,{hx:44,sw:92})}
      <rect x="470" y="196" width="40" height="22" rx="2" fill="${E.red}" transform="rotate(-8 490 207)"/>
      <circle cx="352" cy="106" r="5" fill="${E.red}"/>
      <rect x="364" y="102" width="26" height="7" rx="2" fill="${E.steel}" opacity=".7"/>
      <rect x="396" y="102" width="16" height="7" rx="2" fill="${E.steel}" opacity=".5"/>
      ${Ra(600,224,9,E.muted)}
    </g>
    <!-- the gathered players, seen from behind, facing the TV -->
    ${re(150,300,1.3,E.lead,{hx:52,sw:88,hr:22})}
    ${re(770,300,1.3,E.lead,{hx:48,sw:88,hr:22})}
    ${re(300,336,1.5,E.steel,{sw:96})}
    ${re(625,336,1.5,E.steel,{hx:54,sw:96})}
    ${re(417,356,1.66,E.muted,{sw:100})}
    <!-- every phone throws a faint decision line up to the shared screen -->
    <g stroke="${E.steel}" stroke-width="1.4" fill="none" opacity=".32" stroke-linecap="round">
      <path d="M240 452 C 340 380 430 320 496 290"/>
      <path d="M362 500 C 410 420 460 340 500 292"/>
      <path d="M640 500 C 592 420 542 340 504 292"/>
      <path d="M760 452 C 660 380 570 320 504 290"/>
    </g>
    <!-- the five phones; the central one is the live red decision -->
    ${Ye(240,466,.62,-14,E.muted)}
    ${Ye(362,516,.8,-8,E.muted)}
    ${Ye(640,516,.8,9,E.muted)}
    ${Ye(760,466,.62,13,E.muted)}
    ${Ye(500,552,.98,0,E.red,"hero-soft")}
    <!-- the Return Line: the red decision rises to the TV, then the consequence loops back onto its sender -->
    <path class="cs-shadow" d="M500 524 C 494 452 500 372 500 300 C 500 250 612 246 606 336 C 600 408 546 440 508 452" fill="none" stroke="${E.graphite}" stroke-width="8" stroke-linecap="round" transform="translate(9 12)"/>
    <path class="return-line rl-draw" pathLength="1" d="M500 524 C 494 452 500 372 500 300 C 500 250 612 246 606 336 C 600 408 546 440 508 452" fill="none" stroke="${E.red}" stroke-width="2.6" stroke-linecap="round"/>
    <circle class="rl-src" cx="500" cy="524" r="6" fill="${E.redSoft}"/>
    <path class="rl-head" d="M508 452 l16 -10 4 20z" fill="${E.red}"/>
  </svg>`}function dr(){let e=re(-8,44,2.9,E.steel,{hx:58,sw:98})+re(360,96,2.6,E.lead,{hx:42,sw:92})+We(20,456,620,16,E.lead)+We(150,402,96,54,E.muted)+We(300,406,84,50,E.steel)+We(472,300,66,74,E.red),t=[{id:"a",x:48,y:150,w:150,h:250,head:118},{id:"b",x:250,y:250,w:150,h:250,head:220},{id:"c",x:452,y:168,w:150,h:250,head:136}],r=i=>`
    ${re(i.x+i.w/2-42,i.head-26,.84,E.graphite,{sw:96})}
    <rect x="${i.x-9}" y="${i.y-9}" width="${i.w+18}" height="${i.h+18}" rx="15" fill="${E.ink}" stroke="${E.lead}" stroke-width="1.6"/>
    <rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="6" fill="${E.black}"/>
    <clipPath id="frag-${i.id}"><rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="6"/></clipPath>
    <g clip-path="url(#frag-${i.id})">${e}</g>
    <rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="6" fill="none" stroke="${E.steel}" stroke-width="1" opacity=".55"/>
    <rect x="${i.x+i.w/2-15}" y="${i.y-5}" width="30" height="3.4" rx="1.7" fill="${E.lead}"/>`;return`<svg class="scene incomplete-scene" viewBox="0 0 660 560" preserveAspectRatio="xMidYMid meet" role="img" aria-label="مشهد واحد كامل مخفيّ في الخلفية، وأجزاؤه موزّعة على ثلاثة جوالات يمسكها ثلاثة لاعبين، بينها فجوات مظلمة، ولا أحد يرى الصورة كاملة">
    <defs>
      <filter id="inc-sh" x="-15%" y="-15%" width="130%" height="140%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-color="#0c0c0d" flood-opacity=".34"/></filter>
    </defs>
    <rect width="660" height="560" fill="${E.black}"/>
    <!-- the whole truth, present but unlit -->
    <g opacity=".12">${e}</g>
    <g filter="url(#inc-sh)">${t.map(r).join("")}</g>
    <!-- the picture line that the fragments never fully rebuild -->
    <path d="M52 500 L 240 500" stroke="${E.lead}" stroke-width="2" stroke-dasharray="4 8" opacity=".5"/>
    <path d="M266 500 L 442 500" stroke="${E.lead}" stroke-width="2" stroke-dasharray="4 8" opacity=".5"/>
    <path d="M468 500 L 610 500" stroke="${E.red}" stroke-width="2.4"/>
  </svg>`}function pr(){let e={x:150,y:214,s:1.62},t=e.x+50*e.s;return`<svg class="scene private-scene" viewBox="0 0 640 520" preserveAspectRatio="xMidYMid meet" role="img" aria-label="مجموعة لاعبين مربوطين بخيوط رمادية متساوية، جوال أحدهم يضيء بالأحمر بمعلومة خاصة، فيتقدّم عن الصف ويرسم خطًّا أحمر جديدًا نحو لاعب آخر بينما ينقطع خيطه القديم">
    <defs>
      <filter id="pv-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <rect x="30" y="452" width="580" height="20" fill="${E.ink}"/>
    <!-- the public, neutral group -->
    ${re(46,250,1.12,E.steel,{sw:92})}
    ${re(300,246,1.16,E.steel,{hx:52,sw:94,rise:4})}
    ${re(430,252,1.12,E.steel,{sw:90})}
    ${re(552,258,1.02,E.lead,{sw:84,rise:-6})}
    <!-- the even ties everyone shares -->
    <g stroke="${E.steel}" stroke-width="1.6" fill="none" opacity=".4" stroke-linecap="round">
      <path d="M103 300 C 180 268 250 268 358 300"/>
      <path d="M486 300 C 520 288 560 288 603 306"/>
    </g>
    <!-- the old tie from the knower to their neighbour — now snapped -->
    <path d="M${t} 300 C 300 262 340 262 358 300" fill="none" stroke="${E.lead}" stroke-width="1.6" stroke-dasharray="5 9" opacity=".45"/>
    <!-- the knower steps forward, brighter -->
    ${re(e.x,e.y,e.s,E.muted,{hx:52,sw:96})}
    <!-- the private red info, on their phone only -->
    <ellipse class="pv-secret" cx="${t+40}" cy="360" rx="34" ry="46" fill="${E.red}" opacity=".2" filter="url(#pv-soft)"/>
    ${Ia(t+40,360)}
    <!-- the new intent the knowledge creates: a red line redrawn across the group -->
    <path class="rl-draw" pathLength="1" d="M${t+40} 348 C 360 300 470 300 560 320" fill="none" stroke="${E.red}" stroke-width="2.6" stroke-linecap="round"/>
    <path class="rl-head" d="M560 320 l-18 -6 4 20z" fill="${E.red}"/>
    <circle class="rl-src" cx="${t+40}" cy="348" r="5" fill="${E.redSoft}"/>
  </svg>`}function Ia(e,t){return`<g transform="translate(${e} ${t}) rotate(-8)"><rect x="-19" y="-38" width="38" height="76" rx="7" fill="${E.charcoal}" stroke="${E.lead}" stroke-width="1.6"/><rect class="pv-secret" x="-14" y="-31" width="28" height="62" rx="3" fill="${E.red}"/><rect class="pv-secret" x="-8" y="-18" width="16" height="6" rx="2" fill="${E.white}" opacity=".85"/><rect class="pv-secret" x="-8" y="-6" width="24" height="5" rx="2" fill="${E.white}" opacity=".6"/></g>`}function ur(){return`<svg class="scene consequence-scene" viewBox="0 0 1000 580" preserveAspectRatio="xMidYMid meet" role="img" aria-label="ظل يمثل صاحب القرار، خط أحمر يخرج منه ويضرب شخصًا آخر، ثم يعود ليقع عليه كظل أثقل ومنحرف">
    ${at(70,214,2.02,wt(E.graphite))}
    ${at(120,250,1.78,wt(E.steel))}
    <rect x="150" y="262" width="42" height="8" rx="1" fill="${E.paper}" opacity=".85"/>
    ${at(560,300,1.5,wt(E.lead))}
    <circle class="cs-impact" cx="632" cy="392" r="12" fill="${E.red}"/>
    <path class="cs-shadow" d="M250 358 C 420 316 520 340 632 392 C 770 456 856 356 762 300 C 700 264 560 300 250 452" fill="none" stroke="${E.graphite}" stroke-width="12" stroke-linecap="round" transform="translate(14 16)"/>
    <path class="cs-line rl-draw" pathLength="1" d="M250 358 C 420 316 520 340 632 392 C 770 456 856 356 762 300 C 700 264 560 300 250 452" fill="none" stroke="${E.red}" stroke-width="2.8" stroke-linecap="round"/>
    <path class="cs-return" d="M300 430 C 270 442 250 448 234 452" fill="none" stroke="${E.red}" stroke-width="5.4" stroke-linecap="round"/>
    <circle class="cs-src" cx="250" cy="358" r="8" fill="${E.redSoft}"/>
    <path class="cs-head" d="M234 452 l30 -20 3 32z" fill="${E.red}"/>
  </svg>`}function mr(){return`<svg class="scene final-scene" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path class="fs-shadow" d="M452 120 C 690 120 760 300 620 400 C 470 508 250 470 220 320 C 196 200 320 150 470 176" fill="none" stroke="${E.graphite}" stroke-width="12" stroke-linecap="round" transform="translate(14 16)"/>
    <path class="fs-line rl-draw" pathLength="1" d="M450 108 C 690 108 762 292 620 392 C 466 502 244 462 216 312 C 194 196 322 142 470 168" fill="none" stroke="${E.red}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="450" cy="108" r="7" fill="${E.redSoft}"/>
    <path class="fs-head" d="M470 168 l-30 -14 2 30z" fill="${E.red}"/>
  </svg>`}var gr=String.raw`
:root[data-site-theme="backfire"]{
  color-scheme:dark;
  /* Editorial-noir palette: black / graphite / paper, with a single controlled red. */
  --bf-black:#080808;--bf-ink:#0c0c0d;--bf-charcoal:#151517;--bf-graphite:#222226;--bf-lead:#3a3a40;--bf-steel:#66666d;--bf-gray:#7c7c83;--bf-muted:#9a9a9f;--bf-paper:#f0efea;--bf-paper-shadow:#d8d6d0;--bf-white:#fafaf7;--bf-red:#b72e38;--bf-red-dark:#811c25;--bf-red-soft:#c8454d;--bf-ink-2:#404046;
  --maxw:1440px;--pad:clamp(20px,5vw,84px);
  --space-3:.75rem;--space-4:1rem;--space-5:1.5rem;--space-6:2rem;--space-7:3rem;--space-8:4.5rem;--space-9:6rem;
  --e-out:cubic-bezier(.22,1,.36,1);--t-fast:200ms;--t-micro:180ms;--t-instant:120ms;--t-comp:520ms;
  --line:rgba(250,250,247,.12);--line-2:rgba(250,250,247,.2);--line-3:rgba(250,250,247,.28);
  --shadow:0 30px 90px rgba(0,0,0,.6);--shadow-1:0 14px 40px rgba(0,0,0,.5);
  /* compatibility map for the commercial product/store pages (kept dark, neutral, warm-red accent) */
  --bg:var(--bf-black);--bg-1:var(--bf-ink);--surface:var(--bf-charcoal);--surface-2:var(--bf-graphite);--surface-3:#2c2c30;--text:var(--bf-white);--text-2:var(--bf-muted);--muted:var(--bf-gray);--warm:var(--bf-white);--warm-2:#d7d6d2;--crimson:var(--bf-red-dark);--wine:#1a1013;--red:var(--bf-red);--red-hot:var(--bf-red-soft);--ember:var(--bf-red-soft);--gold:var(--bf-red);--violet:var(--bf-red);--cyan:var(--bf-red-soft);--green:var(--bf-muted);--accent:var(--bf-red);
  --z-content:2;--r-2:8px;--r-3:12px;--r-pill:999px;--fs-h1:clamp(40px,6vw,74px);--fs-h2:clamp(28px,4vw,46px);--fs-h3:19px;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{background:var(--bf-black);scroll-behavior:smooth;scrollbar-color:var(--bf-lead) var(--bf-black)}
body.backfire-site{margin:0;min-width:320px;background:var(--bf-black);color:var(--bf-white);font-family:'Tajawal','Segoe UI',Tahoma,sans-serif;overflow-x:hidden;-webkit-font-smoothing:antialiased}
/* One quiet film-grain layer across the whole page, blended so it reads on paper and black alike. */
body.backfire-site::after{content:'';position:fixed;inset:0;z-index:120;pointer-events:none;opacity:.05;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.backfire-site a,.backfire-site button,.backfire-site input{font:inherit;color:inherit}
.backfire-site a{cursor:pointer;text-decoration:none}
.backfire-site a,.backfire-site button{touch-action:manipulation}
.backfire-site ::selection{background:var(--bf-red);color:var(--bf-white)}
:focus-visible{outline:2px solid var(--bf-red-soft);outline-offset:3px}
img,svg{max-width:100%}
em{font-style:normal;color:var(--bf-red)}

.scene{display:block;width:100%;height:100%}
[data-reveal]{opacity:0;transform:translateY(22px);transition:opacity .8s var(--e-out),transform .8s var(--e-out)}
[data-reveal].revealed{opacity:1;transform:none}
.rl-draw{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1.15s var(--e-out) .15s}
.revealed .rl-draw{stroke-dashoffset:0}
.rl-head,.cs-head,.cs-return,.fs-head,.rl-src,.cs-src,.cs-impact{opacity:0;transition:opacity .5s var(--e-out) .9s}
.revealed .rl-head,.revealed .cs-head,.revealed .cs-return,.revealed .fs-head,.revealed .rl-src,.revealed .cs-src,.revealed .cs-impact{opacity:1}
.pv-secret{opacity:0;transition:opacity .55s var(--e-out) .45s}.revealed .pv-secret{opacity:1}

.skip-link{position:fixed;z-index:1000;inset-block-start:10px;inset-inline-start:10px;transform:translateY(-160%);background:var(--bf-white);color:var(--bf-black);padding:10px 14px;border-radius:4px;font-weight:800}
.skip-link:focus{transform:none}

/* ---------------- header ---------------- */
.site-head{position:fixed;z-index:60;inset-block-start:0;inset-inline:0;height:74px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding-inline:var(--pad);transition:background var(--t-fast),border-color var(--t-fast),height var(--t-fast);border-block-end:1px solid transparent}
.site-head.scrolled{height:64px;background:rgba(8,8,8,.86);backdrop-filter:blur(10px);border-block-end-color:var(--line)}
.bf-word{display:inline-block;font:900 clamp(1.35rem,2vw,1.7rem)/1 'Arial Black','Segoe UI',sans-serif;letter-spacing:.03em;color:var(--bf-white);direction:ltr}
.head-nav{display:flex;align-items:center;gap:clamp(14px,2vw,28px)}
.head-nav a{font-size:14px;font-weight:700;color:var(--bf-muted)}
.head-nav a:hover{color:var(--bf-white)}
.head-actions{display:flex;align-items:center;gap:10px}.nav-logo{display:inline-flex;align-items:center;align-self:stretch}
.head-account{display:inline-flex;align-items:center;height:42px;padding-inline:14px;border:1px solid var(--line-2);color:var(--bf-white);font-weight:700;border-radius:4px;font-size:14px}
.head-account:hover,.head-account.on{border-color:var(--bf-white);background:rgba(255,255,255,.05)}
.head-cta{display:inline-flex;align-items:center;height:42px;padding-inline:18px;background:var(--bf-red);color:var(--bf-white);font-weight:800;border-radius:4px;font-size:14px}
.head-cta:hover{background:var(--bf-red-soft)}
.mobile-panel .mpanel-account{color:var(--bf-white)}
.mobile-panel .mpanel-cta{color:var(--bf-red);font-weight:800}
.head-menu{display:none;width:44px;height:44px;border:1px solid var(--line-2);background:transparent;border-radius:4px;place-items:center;cursor:pointer}
.head-menu span{position:absolute;width:18px;height:2px;background:var(--bf-white);transition:.2s}
.head-menu span:first-child{transform:translateY(-4px)}.head-menu span:last-child{transform:translateY(4px)}
.menu-open .head-menu span:first-child{transform:rotate(45deg)}.menu-open .head-menu span:last-child{transform:rotate(-45deg)}
.mobile-panel{position:fixed;z-index:59;inset-block-start:64px;inset-inline:12px;padding:8px;background:rgba(13,13,14,.98);border:1px solid var(--line-2);border-radius:8px}
.mobile-panel a{display:block;padding:15px;color:var(--bf-white);font-weight:700;border-block-end:1px solid var(--line)}
.mobile-panel a:last-child{border:0}

/* ---------------- buttons ---------------- */
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding-inline:24px;border:1px solid transparent;border-radius:5px;font-weight:800;cursor:pointer;transition:transform var(--t-micro) var(--e-out),background var(--t-micro),border-color var(--t-micro),color var(--t-micro)}
.btn.lg{min-height:56px;padding-inline:30px;font-size:16px}
.btn.wide{width:100%}
.btn.primary{background:var(--bf-red);color:var(--bf-white)}
.btn.primary:hover{background:var(--bf-red-soft);transform:translateY(-2px)}
.btn.ghost{background:transparent;border-color:var(--line-3);color:var(--bf-white)}
.btn.ghost:hover{border-color:var(--bf-white);transform:translateY(-2px)}
.on-paper .btn.ghost{border-color:rgba(13,13,14,.28);color:var(--bf-ink)}
.on-paper .btn.ghost:hover{border-color:var(--bf-ink)}
.btn[disabled]{opacity:.55;cursor:wait;transform:none}
.text-link{color:var(--bf-red-soft);font-weight:700;text-underline-offset:5px}
.on-paper .text-link{color:var(--bf-red)}

/* ---------------- section scaffolding + tonal rhythm ---------------- */
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:13px;font-weight:800;letter-spacing:.04em;color:var(--bf-red-soft);text-transform:uppercase}
.eyebrow::before{content:'';width:26px;height:2px;background:currentColor}
.on-paper .eyebrow{color:var(--bf-red)}
.poster{position:relative;min-height:clamp(560px,84svh,880px);display:grid;align-items:center;padding-block:clamp(80px,12vh,148px);padding-inline:var(--pad)}
.poster-inner{width:100%;max-width:var(--maxw);margin-inline:auto;display:grid;gap:clamp(28px,5vw,80px);align-items:center}
.poster h2{font-size:clamp(2.2rem,4.2vw,4.8rem);line-height:1;letter-spacing:-.025em;margin:14px 0 18px;text-wrap:balance}
.poster p{font-size:clamp(17px,1.35vw,21px);line-height:1.7;max-width:34ch;margin:0}
.on-dark{color:var(--bf-white)}.on-dark p{color:var(--bf-muted)}
.on-paper{color:var(--bf-ink)}.on-paper p{color:var(--bf-lead)}

/* hero */
.hero-noir{position:relative;min-height:100svh;overflow:hidden;background:radial-gradient(130% 100% at 50% 8%,#141416,var(--bf-black) 60%);display:flex;align-items:flex-start}
.hero-inner{position:relative;z-index:2;width:100%;max-width:var(--maxw);margin-inline:auto;padding:clamp(110px,14vh,172px) var(--pad) 0}
.hero-copy{max-width:min(620px,92%)}
.hero-noir h1{font-size:clamp(3rem,6vw,6.4rem);line-height:.98;letter-spacing:-.035em;margin:18px 0 20px;text-wrap:balance}
.hero-lead{font-size:clamp(17px,1.35vw,21px);line-height:1.7;color:var(--bf-muted);max-width:34ch;margin:0}
.hero-cta{display:flex;gap:12px;flex-wrap:wrap;margin-block-start:30px}
.hero-note{display:flex;align-items:center;gap:9px;margin-block-start:22px;color:var(--bf-gray);font-size:12px}
.hero-note i{width:7px;height:7px;border-radius:50%;background:var(--bf-red);flex:0 0 auto}
.hero-facts{display:flex;flex-wrap:wrap;align-items:center;gap:9px 18px;list-style:none;margin:20px 0 0;padding:0;color:var(--bf-muted);font-size:13px;font-weight:700}
.hero-facts li{display:inline-flex;align-items:center;gap:8px}
.hero-facts li::before{content:'';width:5px;height:5px;background:var(--bf-red);transform:rotate(45deg);flex:0 0 auto}
.hero-art{position:absolute;z-index:1;left:calc(var(--pad) - 10px);bottom:8%;width:min(52%,880px)}
.hero-art .hero-scene{width:100%;height:auto;display:block}
.scroll-cue{position:absolute;z-index:2;inset-block-end:22px;inset-inline-start:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:6px;color:var(--bf-gray);font-size:10px}
.scroll-cue i{width:1px;height:26px;background:linear-gradient(var(--bf-red),transparent)}

/* Poster 01 — incomplete picture: a paper editorial panel framed by a dark section,
   so the jump from black is a bridge, not a wall. A red seam carries the eye across. */
.poster-incomplete{position:relative;background:var(--bf-charcoal)}
.poster-incomplete .poster-inner{grid-template-columns:1.05fr .95fr;background:var(--bf-paper);color:var(--bf-ink);padding:clamp(34px,4.4vw,70px);box-shadow:0 46px 100px rgba(0,0,0,.5)}
.poster-incomplete .poster-art{order:-1}
.incomplete-scene{aspect-ratio:660/560;filter:drop-shadow(0 14px 30px rgba(0,0,0,.16))}

/* Poster 02 — private knowledge (graphite) */
.poster-private{background:var(--bf-graphite)}
.poster-private .poster-inner{grid-template-columns:.92fr 1.08fr}
.private-scene{aspect-ratio:640/520}

/* Social tension — one editorial, typographic beat: a statement + a wall of overheard accusations. No cards, no chat UI. */
.social-noir{position:relative;min-height:clamp(520px,76svh,800px);display:grid;align-items:center;padding:clamp(80px,12vh,146px) var(--pad);background:radial-gradient(78% 72% at 28% 42%,#150a0c,var(--bf-black) 60%)}
.social-inner{width:100%;max-width:var(--maxw);margin-inline:auto;display:grid;grid-template-columns:1.02fr .98fr;gap:clamp(28px,5vw,66px);align-items:center}
.social-copy{max-width:22ch}
.social-head{font-size:clamp(2.2rem,4.4vw,4.8rem);line-height:1;letter-spacing:-.025em;margin:14px 0 18px;text-wrap:balance}
.social-note{color:var(--bf-muted);font-size:clamp(15px,1.2vw,18px);line-height:1.7;max-width:44ch;margin:0}
.social-lines{position:relative;height:clamp(300px,44vh,430px)}
.sl{position:absolute;white-space:nowrap;font-weight:900;color:var(--bf-white);letter-spacing:-.01em}
.sl-1{top:3%;inset-inline-end:2%;font-size:clamp(19px,2.4vw,32px);transform:rotate(-2deg)}
.sl-2{top:31%;inset-inline-start:0;font-size:clamp(16px,1.9vw,25px);color:var(--bf-muted);transform:rotate(1deg)}
.sl-3{top:55%;inset-inline-end:5%;font-size:clamp(17px,2.1vw,27px);transform:rotate(-1deg)}
.sl-4{bottom:2%;inset-inline-start:3%;font-size:clamp(22px,2.9vw,40px);color:var(--bf-red-soft);transform:rotate(2deg)}

/* Consequence (black, the red event) */
.poster-consequence{background:radial-gradient(88% 78% at 60% 52%,#160a0c,var(--bf-black) 62%)}
.poster-consequence .poster-inner{grid-template-columns:.94fr 1.06fr}
.poster-consequence h2{font-size:clamp(2.3rem,4vw,4.5rem)}
.consequence-scene{aspect-ratio:1000/580}

/* ---------------- product reality (paper) — the only devices on the site ---------------- */
.product-noir{background:var(--bf-paper);color:var(--bf-ink);padding-block:clamp(84px,13vh,150px);padding-inline:var(--pad)}
.product-inner{width:100%;max-width:var(--maxw);margin-inline:auto}
.product-head{max-width:min(620px,92%);margin-bottom:clamp(38px,5vw,62px)}
.product-head h2{font-size:clamp(2.2rem,4vw,4.4rem);line-height:1;letter-spacing:-.025em;margin:14px 0 16px}
.product-head p{font-size:clamp(17px,1.3vw,20px);line-height:1.7;color:var(--bf-lead);margin:0;max-width:46ch}
.product-stage{display:grid;grid-template-columns:1.55fr 1fr;gap:clamp(30px,4vw,64px);align-items:center;max-width:1180px}
.stage-tv{position:relative}
.stage-tv figcaption,.stage-phones figcaption{margin-block-start:16px;display:flex;gap:9px;align-items:baseline;color:var(--bf-lead);font-size:14px}
.stage-tv figcaption b,.stage-phones figcaption b{color:var(--bf-ink);font-weight:800}
.stage-phones{display:grid;grid-template-columns:1fr 1fr;gap:clamp(16px,2vw,28px);align-items:center}
.stage-phones .phone-unit{width:100%}
.product-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;margin:clamp(40px,6vw,68px) 0 0;padding:0;list-style:none;background:rgba(13,13,14,.14);counter-reset:none}
.product-steps li{list-style:none;display:flex;align-items:center;justify-content:center;gap:14px;padding:26px 12px;background:var(--bf-paper);border-block-start:2px solid var(--bf-red)}
.product-steps span{font-size:clamp(17px,1.6vw,20px);font-weight:700;color:var(--bf-ink)}

/* ---------------- final CTA (black) ---------------- */
.final-noir{position:relative;min-height:clamp(560px,80svh,820px);display:grid;place-items:center;overflow:hidden;padding:clamp(90px,12vh,150px) var(--pad);text-align:center;background:radial-gradient(80% 70% at 50% 46%,#140a0c,var(--bf-black) 60%)}
.final-art{position:absolute;z-index:0;inset:0;display:grid;place-items:center;opacity:.9}
.final-art .final-scene{width:min(760px,92%)}
.final-inner{position:relative;z-index:2;display:grid;justify-items:center;gap:22px}
.final-noir h2{font-size:clamp(2.6rem,6vw,6rem);line-height:.98;letter-spacing:-.035em;margin:0;text-wrap:balance}
.final-noir p{color:var(--bf-muted);font-size:18px;margin:0}

/* ---------------- footer ---------------- */
.foot-noir{background:var(--bf-black);border-block-start:1px solid var(--line);padding:clamp(46px,7vw,72px) var(--pad) 26px}
.foot-inner{max-width:var(--maxw);margin-inline:auto;display:flex;flex-wrap:wrap;gap:24px 60px;align-items:flex-start;justify-content:space-between}
.foot-brand{display:grid;gap:8px;max-width:34ch}
.foot-brand p{color:var(--bf-gray);font-size:13px;line-height:1.6;margin:0}
.foot-links{display:flex;gap:44px;flex-wrap:wrap}
.foot-links div{display:grid;gap:11px}
.foot-links b{color:var(--bf-muted);font-size:12px;letter-spacing:.06em}
.foot-links a{color:var(--bf-gray);font-size:14px}
.foot-links a:hover{color:var(--bf-white)}
.foot-cap{max-width:var(--maxw);margin:36px auto 0;padding-block-start:20px;border-block-start:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;color:#5a5a5e;font-size:12px}

/* ---------------- entry pages: create / join ---------------- */
.door{min-height:100svh;display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,.82fr);background:var(--bf-black)}
.door-form{display:flex;flex-direction:column;justify-content:center;gap:6px;padding:clamp(110px,14vh,150px) var(--pad) 60px}
.door-form .eyebrow{margin-bottom:8px}
.door-form h1{font-size:clamp(2.4rem,4.6vw,4.4rem);line-height:1;letter-spacing:-.03em;margin:0 0 14px}
.door-form>p{color:var(--bf-muted);font-size:17px;line-height:1.7;max-width:40ch;margin:0 0 26px}
.field{display:grid;gap:8px;margin-bottom:16px}
.field span{font-size:13px;font-weight:700;color:var(--bf-muted)}
.input{width:100%;min-height:54px;padding:13px 15px;border:1px solid var(--line-2);border-radius:5px;background:var(--bf-ink);color:var(--bf-white);outline:none;transition:border-color var(--t-micro),box-shadow var(--t-micro)}
.input:focus{border-color:var(--bf-red);box-shadow:0 0 0 3px rgba(179,32,45,.22)}
.input.err{border-color:var(--bf-red-soft)}
.input.mono{direction:ltr;text-align:center;font-family:ui-monospace,monospace;letter-spacing:.16em;font-weight:800}
.door-specs{display:flex;gap:26px;margin:6px 0 24px}
.door-specs span{display:grid;gap:3px;font-size:12px;color:var(--bf-gray)}
.door-specs b{font-size:15px;color:var(--bf-white);font-weight:800}
.j-err{min-height:20px;color:var(--bf-red-soft);font-size:13px;font-weight:700}
.door-form .text-link{margin-block-start:20px}
.door-aside{position:relative;overflow:hidden;display:grid;place-items:center;padding:60px;background:var(--bf-graphite)}
.door-aside .scene{width:min(88%,420px)}
.door-caption{position:absolute;inset-block-end:8%;inset-inline:8%;display:grid;gap:5px}
.door-caption span{color:var(--bf-red-soft);font-size:12px;font-weight:800}
.door-caption b{font-size:clamp(18px,2.4vw,30px);color:var(--bf-white);max-width:20ch}
.spinner{width:17px;height:17px;border:2px solid rgba(255,255,255,.35);border-block-start-color:#fff;border-radius:50%;animation:spin .7s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}

/* create scene uses the product TV; join scene uses a private phone */
.door-aside .tv-stage{width:100%}
.door-aside .phone-unit{width:min(62%,230px)}

/* ---------------- how to play ---------------- */
.how-noir{background:var(--bf-black)}
.how-hero{min-height:64svh;display:grid;align-content:center;gap:12px;padding:clamp(118px,16vh,180px) var(--pad) clamp(50px,7vh,80px);max-width:var(--maxw);margin-inline:auto}
.how-hero h1{font-size:clamp(2.6rem,5.4vw,5rem);line-height:1;letter-spacing:-.03em;margin:0;max-width:16ch}
.how-hero p{color:var(--bf-muted);font-size:18px;line-height:1.7;max-width:48ch;margin:6px 0 0}
.how-steps{max-width:var(--maxw);margin-inline:auto;padding:0 var(--pad) clamp(70px,10vh,120px);display:grid;gap:1px;background:var(--line)}
.how-step{display:grid;grid-template-columns:1fr auto;gap:clamp(16px,3vw,44px);align-items:center;padding:clamp(26px,4vw,44px) 4px;background:var(--bf-black)}
.how-step h3{position:relative;padding-inline-start:22px}
.how-step h3::before{content:"";position:absolute;inset-inline-start:0;top:.32em;width:9px;height:9px;background:var(--bf-red);transform:rotate(45deg)}
.how-step h3{font-size:clamp(20px,2.4vw,28px);margin:0 0 6px}
.how-step p{color:var(--bf-muted);font-size:16px;line-height:1.6;margin:0;max-width:48ch}
.how-step .step-art{width:120px;height:78px}
.how-cta{max-width:var(--maxw);margin:0 auto;padding:0 var(--pad) clamp(80px,12vh,130px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:22px}
.how-cta h2{font-size:clamp(2rem,4vw,3.4rem);margin:0;letter-spacing:-.02em}
/* how-to-play: what you need */
.how-needs{max-width:var(--maxw);margin:0 auto;padding:0 var(--pad) clamp(50px,7vh,86px);display:grid;grid-template-columns:.9fr 1.1fr;gap:clamp(28px,5vw,64px);align-items:center}
.how-needs-copy h2{font-size:clamp(1.9rem,3.4vw,3.2rem);line-height:1;letter-spacing:-.025em;margin:12px 0 12px}
.how-needs-copy p{color:var(--bf-muted);font-size:17px;line-height:1.7;max-width:38ch;margin:0}
.how-need-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line)}
.how-need-list li{list-style:none;display:grid;gap:6px;padding:26px 20px;background:var(--bf-black)}
.how-need-list b{font:900 clamp(26px,3vw,40px)/1 'Arial',sans-serif;color:var(--bf-red)}
.how-need-list span{font-weight:800;font-size:16px;color:var(--bf-white)}
.how-need-list small{color:var(--bf-gray);font-size:13px;line-height:1.5}
/* how-to-play: endgame band */
.how-endgame{position:relative;padding:clamp(70px,10vh,120px) var(--pad);background:radial-gradient(80% 80% at 24% 40%,#160a0c,var(--bf-black) 62%);border-block:1px solid var(--line)}
.how-endgame-inner{max-width:var(--maxw);margin:0 auto;display:grid;grid-template-columns:1.15fr .85fr;gap:clamp(28px,5vw,66px);align-items:center}
.he-copy h2{font-size:clamp(2rem,3.8vw,3.6rem);line-height:1;letter-spacing:-.025em;margin:12px 0 14px;text-wrap:balance}
.he-copy p{color:var(--bf-muted);font-size:clamp(16px,1.3vw,19px);line-height:1.8;max-width:52ch;margin:0}
.he-facts{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.he-facts li{list-style:none;display:flex;align-items:baseline;gap:16px;padding:18px 22px;border:1px solid var(--line);border-radius:var(--r-3);background:rgba(255,255,255,.02)}
.he-facts b{font:900 24px/1 'Arial',sans-serif;color:var(--bf-red-soft);min-width:2.4em}
.he-facts span{color:var(--bf-white);font-weight:700}
/* how-to-play: tips */
.how-tips{max-width:var(--maxw);margin:0 auto;padding:clamp(60px,9vh,110px) var(--pad) 0}
.how-tips-grid{margin-block-start:24px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.how-tips-grid article{padding:26px 22px;border:1px solid var(--line);border-radius:var(--r-3);background:var(--bf-ink)}
.how-tips-grid b{display:block;font-size:18px;color:var(--bf-white);margin-bottom:8px;letter-spacing:-.01em}
.how-tips-grid p{color:var(--bf-muted);font-size:15px;line-height:1.65;margin:0}
/* how-to-play: faq */
.how-faq{max-width:var(--maxw);margin:0 auto;padding:clamp(56px,8vh,100px) var(--pad) 0}
.how-faq .faq-list{margin:0}
.how-faq .faq-list>h2{font-size:clamp(1.8rem,3vw,2.6rem);margin:0 0 8px;letter-spacing:-.02em}
@media(max-width:900px){
  .how-needs{grid-template-columns:1fr;gap:26px}
  .how-endgame-inner{grid-template-columns:1fr;gap:28px}
  .how-tips-grid{grid-template-columns:1fr}
}
@media(max-width:560px){
  .how-need-list{grid-template-columns:1fr}
}

/* ---------------- devices (restyled neutral; used only in product + create) ---------------- */
.tv-stage{position:relative;width:100%;padding-bottom:6.5%}
.tv-frame{position:relative;padding:.8%;border-radius:12px;background:linear-gradient(160deg,#3a3a3e,#161618 44%,#0c0c0d);box-shadow:0 40px 100px rgba(0,0,0,.5)}
.tv-frame::before{content:'';position:absolute;inset:0;border-radius:12px;padding:1px;background:linear-gradient(160deg,rgba(255,255,255,.22),transparent 34%,transparent 66%,rgba(0,0,0,.5));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
.tv-bezel{position:relative;overflow:hidden;aspect-ratio:16/9;border-radius:5px;background:#050505;box-shadow:0 0 0 1px #000,0 0 0 3px #1c1c1f}
.tv-glare{position:absolute;inset:0;z-index:6;pointer-events:none;background:linear-gradient(132deg,rgba(255,255,255,.05) 0 7%,transparent 22%)}
.tv-led{position:absolute;width:5px;height:5px;border-radius:50%;background:var(--bf-red);inset-block-end:-1%;inset-inline-start:50%;transform:translateX(-50%);box-shadow:0 0 9px var(--bf-red)}
.tv-neck{position:absolute;width:6%;height:4.2%;inset-block-end:1.1%;inset-inline-start:47%;background:linear-gradient(#242427,#0d0d0e);border-radius:0 0 3px 3px}
.tv-foot{position:absolute;width:24%;height:1.4%;inset-block-end:0;inset-inline-start:38%;border-radius:0 0 46% 46%/0 0 100% 100%;background:#1d1d20;box-shadow:0 14px 28px rgba(0,0,0,.6)}
.game-screen{height:100%;padding:4.4% 4.8%;display:flex;flex-direction:column;color:var(--bf-white);background:radial-gradient(120% 92% at 84% 6%,rgba(179,32,45,.16),transparent 46%),linear-gradient(155deg,#111112,#070707 76%);container-type:inline-size;font-size:clamp(6px,3.05cqw,16px);line-height:1.3}
.gs-hud{display:flex;align-items:center;gap:.7em;color:var(--bf-gray)}
.gs-brand{font:900 1.1em/1 'Arial Black',sans-serif;letter-spacing:.05em;color:var(--bf-white)}
.gs-phase{font-weight:900;color:var(--bf-red-soft)}
.gs-round{margin-inline-start:auto;color:var(--bf-muted);font-weight:800;letter-spacing:.04em}
.gs-chip{margin-inline-start:auto;padding:.32em .68em;border:1px solid rgba(210,72,80,.4);border-radius:.4em;color:var(--bf-red-soft);font-weight:800}
.gs-chip.live::before{content:'';display:inline-block;width:.48em;height:.48em;border-radius:50%;background:var(--bf-red-soft);margin-inline-end:.42em;box-shadow:0 0 6px var(--bf-red-soft)}
.gs-ring{width:2.1em;height:2.1em;flex:0 0 auto;border-radius:50%;background:conic-gradient(var(--bf-red) calc(var(--p)*360deg),rgba(250,250,247,.14) 0);-webkit-mask:radial-gradient(farthest-side,transparent 60%,#000 62%);mask:radial-gradient(farthest-side,transparent 60%,#000 62%)}
.p-av{width:2.4em;height:2.4em;border-radius:.58em;display:grid;place-items:center;background:var(--av,var(--bf-red));color:var(--bf-white);font-weight:900;font-style:normal;flex:0 0 auto;font-size:.92em}
.p-av.ghost{background:transparent;border:1px dashed var(--line-2);color:var(--bf-gray)}
.tv-lobby-screen{padding:4% 5.4%}.lobby-body{flex:1;display:grid;grid-template-columns:auto 1fr;gap:6%;align-items:center}
.lobby-qr{width:min(34%,140px);aspect-ratio:1;padding:3.5%;background:var(--bf-paper);border-radius:6px}
.lobby-qr svg{display:block;width:100%;height:100%}
.lobby-join{display:flex;flex-direction:column;gap:.5em}.lobby-join small{color:var(--bf-gray)}
.lobby-join strong{font:900 3.4em/1 ui-monospace,monospace;letter-spacing:.14em;color:var(--bf-white)}
.lobby-count{color:var(--bf-red-soft);font-weight:800}
.lobby-roster{display:flex;gap:.7em;margin-block-start:auto;padding-block-start:4%}
.round-prompt{display:flex;flex-direction:column;align-items:center;text-align:center;gap:.1em;margin:.5em 0 .7em}
.round-prompt small{color:var(--bf-red-soft);font-weight:900;font-size:1.05em}
.round-count{font:900 2.4em/1 ui-monospace,monospace;color:var(--bf-white)}
.round-floor{flex:1;display:flex;align-items:flex-end;justify-content:center;gap:3.5%;padding-block-end:.2em}
.round-floor .p-av{width:1.9em;height:1.9em;border-radius:.42em}
.rf-col{flex:1;max-width:15%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.55em}
.rf-intent{width:1.5em;height:1.5em;color:var(--bf-gray)}.rf-intent.up{color:var(--bf-muted)}.rf-intent.dn{color:var(--bf-red-soft)}.rf-intent svg{width:100%;height:100%}
.rf-bar{width:48%;height:var(--h);max-height:62%;min-height:8%;border-radius:3px 3px 0 0;background:linear-gradient(180deg,var(--bf-red-soft),var(--bf-red-dark))}
.rf-col.wait .rf-bar{background:linear-gradient(180deg,#45454a,#232326)}
.tv-reveal-screen{padding:4% 5%}.reveal-list{flex:1;display:flex;flex-direction:column;justify-content:center;gap:.7em}
.rv{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.9em;padding:.85em 1em;border:1px solid var(--line);border-radius:.7em;background:rgba(255,255,255,.02)}
.rv.dassa{border-color:rgba(210,72,80,.5);background:rgba(179,32,45,.08)}
.rv-copy{display:grid;gap:.12em;min-width:0}.rv-copy small{color:var(--bf-gray)}.rv-copy b{color:var(--bf-white);font-size:1.12em}
.rv-tag{padding:.34em .72em;border-radius:.5em;font-weight:900;font-size:.86em}.rv-tag.dassa{background:var(--bf-red);color:#fff}.rv-tag.kept{border:1px solid var(--line-2);color:var(--bf-muted)}
.reveal-foot{display:flex;align-items:center;justify-content:space-between;color:var(--bf-gray);padding-block-start:.6em;margin-block-start:.4em;border-block-start:1px solid var(--line)}
.reveal-foot strong{color:var(--bf-red-soft)}
.tv-conseq-screen{padding:4.4% 5.2%}.conseq-body{display:flex;flex-direction:column;justify-content:center;gap:.15em}
.conseq-eyebrow{color:var(--bf-red-soft);font-weight:900}.tv-conseq-screen h3{margin:.2em 0 0;font-size:2.3em;line-height:1.08}
.conseq-bars{display:flex;align-items:stretch;justify-content:space-between;gap:3%;height:44%;margin-block-start:auto}
.conseq-bars .p-av{width:1.9em;height:1.9em;border-radius:.42em}
.cb{flex:1;display:grid;grid-template-rows:1fr auto auto;justify-items:center;align-items:end;gap:.35em}
.cb::before{content:'';grid-row:1;align-self:end;width:54%;height:var(--h);min-height:8%;border-radius:3px 3px 0 0;background:linear-gradient(180deg,var(--bf-red-soft),var(--bf-red-dark))}
.cb.down::before{background:linear-gradient(180deg,#4a3033,#232326)}.cb.flat::before{background:linear-gradient(180deg,#55474a,#232326)}
.cb i{font-style:normal;font-weight:900;color:var(--bf-muted);font-size:.86em}.cb.up i{color:var(--bf-white)}.cb.down i{color:var(--bf-red-soft)}
.phone-unit{position:relative;width:210px;flex:0 0 auto}
.device-label{position:absolute;z-index:7;inset-block-start:-11px;inset-inline-start:50%;transform:translateX(-50%);white-space:nowrap;padding:5px 9px;border-radius:3px;background:var(--bf-ink);color:var(--bf-white);font-size:10px;font-weight:800;box-shadow:0 8px 22px rgba(0,0,0,.5)}
.on-paper .device-label{background:var(--bf-ink);color:var(--bf-paper)}
.phone-shell{position:relative;aspect-ratio:9/19;padding:2.9%;border-radius:14%;background:linear-gradient(152deg,#2c2c30,#0d0d0e 60%);box-shadow:0 30px 60px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.05) inset,0 1.4px 0 rgba(255,255,255,.12) inset}
.phone-island{position:absolute;z-index:4;inset-block-start:5.5%;inset-inline-start:50%;transform:translateX(-50%);width:30%;height:3.4%;border-radius:99px;background:#040404}
.phone-btn{position:absolute;width:2px;border-radius:2px;background:#3d3d42}.phone-btn.vol{height:9%;inset-block-start:23%;inset-inline-start:-2px}.phone-btn.pow{height:6%;inset-block-start:25%;inset-inline-end:-2px}
.phone-screen{position:relative;height:100%;overflow:hidden;border-radius:11%;background:radial-gradient(120% 58% at 88% 3%,rgba(179,32,45,.18),transparent 44%),#0a0a0b;display:flex;flex-direction:column;container-type:inline-size;font-size:5.2cqw;line-height:1.4}
.app-top{display:flex;align-items:center;justify-content:space-between;padding:11cqw 8cqw 4cqw;color:var(--bf-gray)}
.app-brand{display:flex;align-items:center;gap:1.4cqw}.app-mark{width:2.6cqw;height:2.6cqw;border:.7cqw solid var(--bf-red)}
.app-brand b{font:900 3.1cqw/1 'Arial Black',sans-serif;color:var(--bf-white);letter-spacing:.02em}
.app-chip{font-size:2.7cqw;font-weight:800;color:var(--bf-red-soft);padding:.7cqw 2.4cqw;border:1px solid rgba(210,72,80,.35);border-radius:99px}.app-chip.ghost{color:var(--bf-gray);border-color:var(--line)}
.app-body{flex:1;display:flex;padding:2cqw 8cqw 9cqw}
.home-ind{position:absolute;z-index:5;inset-block-end:3%;inset-inline-start:50%;transform:translateX(-50%);width:26%;height:1.4%;border-radius:99px;background:rgba(250,250,247,.5)}
.scr{flex:1;display:flex;flex-direction:column;font-size:3.5cqw}
.scr-eyebrow{font-size:.85em;font-weight:900;color:var(--bf-red-soft);letter-spacing:.02em}.scr-eyebrow.warn{color:var(--bf-red-soft)}
.scr-lead{margin:.5em 0;font-size:1.55em;font-weight:800;line-height:1.22;color:var(--bf-white)}.scr-note{font-size:.82em;color:var(--bf-gray)}
.scr-secret{justify-content:center;gap:.2em}.scr-secret .scr-lead{margin:.5em 0}
.scr-seal{margin-block-start:1em;display:flex;align-items:center;gap:.5em;padding-block-start:.9em;border-block-start:1px solid var(--line);color:var(--bf-muted);font-size:.82em}
.seal-mark{width:.7em;height:.7em;background:var(--bf-red);transform:rotate(45deg);flex:0 0 auto}
.scr-pick .scr-eyebrow{margin-block-end:.8em}
.pick-acts{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em}
.pa{display:flex;flex-direction:column;align-items:center;gap:.34em;padding:.7em .2em;border:1.5px solid var(--line);border-radius:.6em;color:var(--bf-gray);font-size:.82em;font-weight:800}
.pa svg{width:1.5em;height:1.5em}.pa b{color:var(--bf-muted)}
.pa.up{--c:var(--bf-muted)}.pa.dn{--c:var(--bf-red-soft)}.pa.gd{--c:var(--bf-red-soft)}
.pa.on{border-color:var(--c);color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent)}.pa.on b{color:var(--bf-white)}
.pick-label{margin:.9em 0 .5em;font-size:.82em;color:var(--bf-gray);font-weight:800}
.pick-chips{display:flex;flex-direction:column;gap:.45em}
.pchip{display:flex;align-items:center;gap:.5em;padding:.5em .6em;border:1.5px solid var(--line);border-radius:.55em;font-weight:800;color:var(--bf-muted)}
.pchip.on{border-color:var(--bf-red);background:rgba(179,32,45,.12);color:var(--bf-white)}
.p-av.sm{width:2em;height:2em;border-radius:.45em;font-size:.9em}
.scr-confirm{margin-block-start:auto;margin-block-end:1em;padding:.85em;text-align:center;border-radius:.6em;background:var(--bf-red);color:#fff;font-weight:900}
.scr-wait{align-items:center;justify-content:center;text-align:center;gap:1em}
.wait-seal{width:3.4em;height:3.4em;border-radius:1em;display:grid;place-items:center;color:var(--bf-red-soft);border:1px solid rgba(210,72,80,.4);background:rgba(179,32,45,.08)}
.wait-seal svg{width:1.7em;height:1.7em}.scr-wait .scr-lead{margin:0}
.wait-dots{display:flex;gap:.5em}.wait-dots i{width:.62em;height:.62em;border-radius:50%;border:1px solid var(--bf-gray)}.wait-dots i.on{background:var(--bf-red-soft);border-color:var(--bf-red-soft)}
.scr-result{align-items:center;justify-content:center;text-align:center;gap:.4em}
.result-arrow{font-size:3.4em;line-height:1;color:var(--bf-red-soft);transform:rotate(-8deg)}
.result-delta{font:900 3.2em/1 ui-monospace,monospace;color:var(--bf-red-soft)}.scr-result .scr-lead{margin:.1em 0;font-size:1.42em}
.scr-join{gap:.7em}.scr-title{font-size:1.85em;font-weight:900;color:var(--bf-white)}
.join-field{padding:.85em .8em;border:1px solid var(--line-2);border-radius:.55em;color:var(--bf-white)}
.join-field.mono{font-family:ui-monospace,monospace;letter-spacing:.14em;font-weight:900;text-align:center}.join-field.ghost{color:var(--bf-gray)}
.scr-join .scr-confirm{margin-block-start:.2em;margin-block-end:0}

/* ---------------- error / misc ---------------- */
.network-notice{position:fixed;z-index:200;inset-block-end:16px;inset-inline-start:50%;transform:translateX(-50%);padding:11px 16px;background:var(--bf-white);color:var(--bf-black);box-shadow:var(--shadow);font-weight:800;font-size:12px;border-radius:4px}
.cinema-page{min-height:100svh;display:grid;place-items:center;padding:130px var(--pad)}
.door-card{width:min(560px,100%);padding:44px;background:var(--bf-charcoal);border:1px solid var(--line);border-radius:8px;text-align:center}
.door-card h1{font-size:44px;margin:.2em 0}
.panel{background:var(--surface);border-color:var(--line-2)!important}.muted{color:var(--bf-gray)!important}

/* ---------------- responsive ---------------- */
@media(max-width:1080px){
  .head-nav{display:none}.head-menu{display:grid}
  .poster-inner,.poster-incomplete .poster-inner,.poster-private .poster-inner,.poster-consequence .poster-inner{grid-template-columns:1fr;gap:34px}
  .social-inner{grid-template-columns:1fr;gap:28px}.social-copy{max-width:100%}.social-lines{height:clamp(240px,40vh,340px)}
  .poster-incomplete .poster-art,.poster-private .poster-art,.poster-consequence .poster-art{order:0}
  .poster .poster-art{max-width:560px}
  .product-stage{grid-template-columns:1fr;gap:34px}
  .door{grid-template-columns:1fr}
  .door-aside{min-height:auto;padding:60px var(--pad)}
}
@media(max-width:760px){
  .site-head{height:60px}.site-head.scrolled{height:56px}.mobile-panel{inset-block-start:58px}
  .hero-noir{display:flex;flex-direction:column;min-height:auto}
  .hero-inner{padding-block-start:clamp(104px,15vh,150px);padding-block-end:8px}
  .hero-art{position:relative;left:auto;bottom:auto;width:100%;margin-block-start:22px}
  .hero-copy{max-width:100%}
  .scroll-cue{display:none}
  .poster{min-height:auto;padding-block:clamp(70px,11vh,110px)}
  .poster .poster-art{max-width:440px;margin-inline:auto}
  .product-steps{grid-template-columns:1fr}
  .stage-phones{max-width:420px}
  .how-step{grid-template-columns:1fr;gap:16px}
  .how-step .step-art{display:none}
  .foot-links{gap:30px}
  .door{display:flex;flex-direction:column}
  .door-form{order:1;padding:96px var(--pad) 40px}
  .door-aside{order:2}
}
@media(max-width:430px){
  .hero-noir h1{font-size:clamp(2.6rem,12vw,3.4rem)}
  .hero-cta{display:grid;grid-template-columns:1fr}
  .foot-inner{flex-direction:column}
  .foot-cap{flex-direction:column;gap:6px}
}

/* ---------------- reduced motion & a11y ---------------- */
@media(prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  [data-reveal]{transition:none;opacity:1;transform:none}
  .rl-draw{transition:none;stroke-dashoffset:0}
  .rl-head,.cs-head,.cs-return,.fs-head,.rl-src,.cs-src,.cs-impact,.pv-secret{transition:none;opacity:1}
  .spinner{animation:none}
}
.dass-reduced-motion *{animation-duration:.001ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important}
.dass-high-contrast{--bf-muted:#d0d0d2;--bf-gray:#b8b8ba;--line:rgba(250,250,247,.3);--line-2:rgba(250,250,247,.5)}
.dass-large-text{font-size:112%}
`;Pt();document.documentElement.dataset.siteTheme="backfire";document.body.classList.add("backfire-site");Ne(gr);Ne(Jt());Ne(or());var $e=document.getElementById("app"),Ba=new Set(["/","/create","/join","/how-to-play",...bt,...ut]),qe=[],fr='<span class="bf-word" dir="ltr">BACKFIRE</span>';function kt(e){let t=new URL(e,location.origin);if(!Ba.has(t.pathname)){location.href=`${t.pathname}${t.search}${t.hash}`;return}history.pushState({},"",`${t.pathname}${t.search}${t.hash}`),_e(),requestAnimationFrame(()=>{t.hash?document.querySelector(t.hash)?.scrollIntoView({behavior:fe()?"auto":"smooth"}):scrollTo({top:0,behavior:fe()?"auto":"smooth"}),ie("#main")?.focus({preventScroll:!0})})}addEventListener("click",e=>{let t=e;if(t.button!==0||t.metaKey||t.ctrlKey||t.shiftKey||t.altKey)return;let r=e.target.closest("[data-link]");r?.dataset.link&&(e.preventDefault(),Ce.tick(),kt(r.dataset.link))});addEventListener("popstate",_e);function za(){for(let e of qe)e();qe=[],delete document.body.dataset.route,document.body.classList.remove("menu-open")}function _e(){za(),Da();try{switch(location.pathname){case"/":ke("لعبة جماعية عن الشك والعواقب","كل لاعب يرى جزءًا مختلفًا. القرار سري، والنتيجة أمام الجميع."),_a();break;case"/create":ke("ابدأ لعبة","افتح غرفة BACKFIRE على الشاشة الكبيرة، ثم أدخل الشلة من جوالاتهم."),ja();break;case"/join":ke("انضم بكود","أدخل رمز الغرفة واسمك للانضمام إلى BACKFIRE من جوالك."),Na();break;case"/how-to-play":ke("كيف تلعب","الشاشة تحكي، والجوالات تخبّي. خمس خطوات للبدء."),Fa();break;default:bt.has(location.pathname)?Ha(location.pathname):Oa(location.pathname)}}catch(e){console.error("[BACKFIRE site] route render failed",e),ke("تعذّر فتح الصفحة","حدث خطأ آمن أثناء عرض الصفحة."),$e.innerHTML=`${Me()}<main id="main" class="cinema-page" tabindex="-1"><section class="door-card"><span class="eyebrow">خطأ آمن</span><h1>المشهد ما اكتمل.</h1><p>لم نرسل أي بيانات. حدّث الصفحة أو ارجع للرئيسية.</p><button id="retry" class="btn primary wide">إعادة المحاولة</button><a data-link="/" class="text-link">العودة للرئيسية</a></section></main>`,ie("#retry")?.addEventListener("click",_e)}Va(),Ua()}function Da(){try{let e=R.getSettings();document.documentElement.classList.toggle("dass-high-contrast",e.highContrast),document.documentElement.classList.toggle("dass-large-text",e.textScale==="large"),document.documentElement.classList.toggle("dass-reduced-motion",e.reducedMotion||!e.animations)}catch{document.documentElement.classList.remove("dass-high-contrast","dass-large-text","dass-reduced-motion")}}function qa(){try{if(R.getSession())return{href:"/account/profile",label:"حسابي",on:!0}}catch{}return{href:"/login",label:"دخول",on:!1}}function Me(e=""){let t=qa(),r=e==="account"?"head-account on":"head-account";return`<a class="skip-link" href="#main">تخطَّ إلى المحتوى</a>
    <header class="site-head" id="site-head">
      <a class="nav-logo" data-link="/" aria-label="BACKFIRE — الرئيسية">${fr}</a>
      <nav class="head-nav" aria-label="التنقل الرئيسي"><a data-link="/modes" class="${e==="modes"||e==="store"?"on":""}">الأطوار</a><a data-link="/how-to-play" class="${e==="how"?"on":""}">كيف تلعب</a><a data-link="/join">انضم بكود</a></nav>
      <div class="head-actions"><a data-link="${t.href}" class="${r}">${t.label}</a><a data-link="/create" class="head-cta">ابدأ لعبة</a><button id="menu" class="head-menu" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="mpanel"><span></span><span></span></button></div>
      <div id="mpanel" class="mobile-panel" hidden><a data-link="/modes">الأطوار</a><a data-link="/how-to-play">كيف تلعب</a><a data-link="/join">انضم بكود</a><a data-link="${t.href}" class="mpanel-account">${t.label}</a><a data-link="/create" class="mpanel-cta">ابدأ لعبة</a></div>
    </header>`}function je(){return`<footer class="foot-noir" data-reveal>
    <div class="foot-inner">
      <div class="foot-brand">${fr}<p>كل حركة لها عواقب. لعبة جماعية على شاشة واحدة وجوالات اللاعبين.</p></div>
      <div class="foot-links">
        <div><b>اللعب</b><a data-link="/create">ابدأ لعبة</a><a data-link="/join">انضم بكود</a><a data-link="/how-to-play">كيف تلعب</a></div>
        <div><b>العوالم</b><a data-link="/modes">الأطوار</a><a data-link="/pricing">الأسعار</a></div>
        <div><b>الموقع</b><a data-link="/about">عن اللعبة</a><a data-link="/faq">الأسئلة</a><a data-link="/support">الدعم</a></div>
        <div><b>قانوني</b><a data-link="/legal/privacy">الخصوصية</a><a data-link="/legal/terms">الشروط</a><a data-link="/legal/refunds">الاسترجاع</a></div>
      </div>
    </div>
    <div class="foot-cap"><span>BACKFIRE — كل حركة لها عواقب.</span><span>٢٠٢٦</span></div>
  </footer>`}function _a(){document.body.dataset.route="home",$e.innerHTML=`${Me()}<main id="main" tabindex="-1">
    <section class="hero-noir">
      <div class="hero-inner"><div class="hero-copy" data-reveal>
        <span class="eyebrow">لعبة جماعية على شاشة وجوالات</span>
        <h1>كل حركة<br>لها <em>عواقب.</em></h1>
        <p class="hero-lead">كل لاعب يشوف معلومة غير. القرار في جوالك، والعاقبة قدّام الكل.</p>
        <ul class="hero-facts" aria-label="مواصفات سريعة"><li>٤–٨ لاعبين</li><li>شاشة وحدة</li><li>جوال لكل لاعب</li><li>ادخل كضيف</li></ul>
        <div class="hero-cta"><a data-link="/create" class="btn primary lg">ابدأ لعبة</a><a data-link="/how-to-play" class="btn ghost lg">شوف كيف تلعب</a></div>
        <div class="hero-note"><i></i><span>نسخة تجريبية — نظام السيناريو الجديد لسه تحت التطوير.</span></div>
      </div></div>
      <div class="hero-art" data-reveal>${cr()}</div>
      <a class="scroll-cue" data-link="/#poster01"><span>انزل</span><i></i></a>
    </section>

    <section id="poster01" class="poster poster-incomplete on-paper" data-reveal>
      <div class="poster-inner">
        <div class="poster-copy"><h2>ما أحد يشوف<br>الصورة كاملة.</h2><p>المعلومة مفرّقة بينكم، والثقة قرار.</p></div>
        <div class="poster-art">${dr()}</div>
      </div>
    </section>

    <section class="poster poster-private on-dark" data-reveal>
      <div class="poster-inner">
        <div class="poster-copy"><h2>اللي تعرفه<br>يغيّر كل شي.</h2><p>كل واحد يعرف شي، وما أحد يعرف كل شي. على جوالك جزء ما يشوفه غيرك.</p></div>
        <div class="poster-art">${pr()}</div>
      </div>
    </section>

    <section class="social-noir on-dark" data-reveal>
      <div class="social-inner">
        <div class="social-copy">
          <span class="eyebrow">اللعبة الحقيقية بينكم</span>
          <h2 class="social-head">المشكلة مو في المعلومة.<br>المشكلة: <em>مين تصدّق؟</em></h2>
          <p class="social-note">الكذب، ونص الحقيقة، والثقة المؤقتة، والاتهام المتأخر — هذي اللعبة الحقيقية بينكم، مو داخل جوالك.</p>
        </div>
        <div class="social-lines" aria-hidden="true">
          <span class="sl sl-1">«مين عطّل المسار؟»</span>
          <span class="sl sl-2">«أنت كنت تعرف من البداية.»</span>
          <span class="sl sl-3">«قلت لكم لا ترسلونها له.»</span>
          <span class="sl sl-4">«خطتك قلبت عليك.»</span>
        </div>
      </div>
    </section>

    <section class="poster poster-consequence on-dark" data-reveal>
      <div class="poster-inner">
        <div class="poster-copy"><h2>القرار يطلع منك.<br>والعاقبة <em>ترجع لك.</em></h2><p>كل جولة تتذكّر اللي سويتوه قبلها.</p></div>
        <div class="poster-art">${ur()}</div>
      </div>
    </section>

    <section class="product-noir on-paper" data-reveal>
      <div class="product-inner">
        <div class="product-head"><span class="eyebrow">المنتج</span><h2>شاشة وحدة.<br>أسرار مختلفة.</h2><p>الشاشة تعرض اللي يشوفه الكل. وجوالك يحتفظ باللي يخصّك إنت.</p></div>
        <div class="product-stage">
          <figure class="stage-tv">${yt("reveal")}<figcaption><b>التلفزيون</b><span>المشهد اللي يشوفه الكل.</span></figcaption></figure>
          <div class="stage-phones"><figure>${rt("secret","معلومة خاصة")}</figure><figure>${rt("decision","قرار سرّي")}</figure></div>
        </div>
        <ol class="product-steps"><li><span>افتح غرفة</span></li><li><span>امسح الرمز</span></li><li><span>اختر بسرية</span></li></ol>
      </div>
    </section>

    ${ir()}

    <section class="final-noir" data-reveal>
      <div class="final-art">${mr()}</div>
      <div class="final-inner"><span class="eyebrow">BACKFIRE</span><h2>ابدأ قبل لا<br>تكتمل الصورة.</h2><p>حطّ الشاشة قدّام الكل، وادخلوا من جوالاتكم.</p><div class="hero-cta"><a data-link="/create" class="btn primary lg">ابدأ لعبة</a><a data-link="/join" class="btn ghost lg">انضم بكود</a></div></div>
    </section>
  </main>${je()}`,$t()}function ja(){document.body.dataset.route="create",$e.innerHTML=`${Me()}<main id="main" class="door" tabindex="-1">
    <section class="door-form" data-reveal>
      <span class="eyebrow">غرفة جديدة</span>
      <h1>افتح الشاشة.<br>واجمع الشلة.</h1>
      <p>بننقلك إلى شاشة التلفزيون. هناك يطلع رمز الغرفة عشان يدخلون اللاعبون من جوالاتهم.</p>
      <div class="door-specs"><span><b>٤–٨</b>لاعبين</span><span><b>رمز</b>أو كود</span><span><b>بلا</b>تحميل</span></div>
      <button id="startbtn" class="btn primary lg wide">افتح الغرفة على التلفاز</button>
      <a data-link="/" class="text-link">العودة للرئيسية</a>
    </section>
    <aside class="door-aside">${yt("lobby")}<div class="door-caption"><span>شاشة واحدة</span><b>رمز الدخول وحالة اللاعبين.</b></div></aside>
  </main>${je()}`,it(),ie("#startbtn")?.addEventListener("click",e=>{let t=e.currentTarget;Tt(t),Ce.cta(),t.disabled=!0,t.innerHTML='<span class="spinner"></span><span>جاري فتح الشاشة…</span>',window.setTimeout(()=>{location.href="/tv"},260)})}function Na(){document.body.dataset.route="join";let e=new URLSearchParams(location.search).get("code")??"";$e.innerHTML=`${Me()}<main id="main" class="door join-door" tabindex="-1">
    <section class="door-form" data-reveal>
      <span class="eyebrow">انضمام من الجوال</span>
      <h1>ادخل الغرفة.<br>ولا تكشف شيئًا.</h1>
      <p>اكتب الرمز اللي على التلفزيون، وبعده الاسم اللي بيشوفه باقي اللاعبين.</p>
      <label class="field"><span>رمز الغرفة</span><input id="code" class="input mono" placeholder="AB12CD" value="${Le(e)}" maxlength="12" autocapitalize="characters" autocorrect="off" autocomplete="off" inputmode="text"></label>
      <label class="field"><span>اسم اللاعب</span><input id="name" class="input" placeholder="اسمك" maxlength="20" autocomplete="off"></label>
      <button id="joinbtn" class="btn primary lg wide">انضم إلى الغرفة</button>
      <div id="jerr" class="j-err" role="alert" aria-live="polite"></div>
      <a data-link="/" class="text-link">العودة للرئيسية</a>
    </section>
    <aside class="door-aside">${rt("secret")}<div class="door-caption"><span>لك وحدك</span><b>ما تعرفه لا يظهر على الشاشة العامة.</b></div></aside>
  </main>${je()}`,it();let t=ie("#code"),r=ie("#name");(e?r:t).focus();let i=()=>{let n=t.value.trim(),a=r.value.trim();if(!n)return hr(t,"اكتب رمز الغرفة");if(!a)return hr(r,"اكتب اسمك");Ce.cta(),location.href=`/play?code=${encodeURIComponent(n)}&name=${encodeURIComponent(a)}`};ie("#joinbtn")?.addEventListener("click",i),r.addEventListener("keydown",n=>{n.key==="Enter"&&i()}),t.addEventListener("keydown",n=>{n.key==="Enter"&&r.focus()})}function Fa(){document.body.dataset.route="how",$e.innerHTML=`${Me("how")}<main id="main" class="how-noir" tabindex="-1">
    <header class="how-hero" data-reveal>
      <span class="eyebrow">كيف تلعب</span>
      <h1>الشاشة تحكي.<br>الجوالات تخبّي.</h1>
      <p>شاشة وحدة قدّام الكل، وجوال بيد كل لاعب. الشاشة تحكي المشهد العام، والجوال يحفظ اللي يخصّك إنت. هذي رحلة جولة كاملة، من فتح الغرفة إلى العاقبة.</p>
    </header>

    <section class="how-needs" data-reveal>
      <div class="how-needs-copy"><span class="eyebrow">وش تحتاجون</span><h2>تجهيز بسيط،<br>بلا تحميل.</h2><p>شاشة كبيرة يشوفها الكل، وجوال لكل لاعب على نفس الشبكة. بلا حسابات وبلا تطبيقات.</p></div>
      <ul class="how-need-list">
        <li><b>١</b><span>شاشة أو تلفاز</span><small>تعرض المشهد العام ورمز الدخول.</small></li>
        <li><b>٤–٨</b><span>جوالات اللاعبين</span><small>كل جوال يحمل معلومة وقرار سرّي.</small></li>
        <li><b>١٥–٢٥</b><span>دقيقة للمباراة</span><small>جولات متتابعة، كل جولة تتذكّر اللي قبلها.</small></li>
      </ul>
    </section>

    <div class="how-steps">
      <article class="how-step" data-reveal><div><h3>افتح الغرفة على الشاشة</h3><p>افتح الغرفة من تلفاز أو متصفح كبير يشوفه الكل، ويطلع رمز الغرفة و QR.</p></div>${De("room")}</article>
      <article class="how-step" data-reveal><div><h3>ادخلوا بمسح الرمز</h3><p>كل لاعب يمسح الـ QR أو يكتب الكود من جواله — تدخلون كضيوف على طول، بلا انتظار.</p></div>${De("scan")}</article>
      <article class="how-step" data-reveal><div><h3>استلم معلومتك السرّية</h3><p>توصل لكل جوال بطاقة خاصة ما يشوفها غيره: دور، أو معلومة، أو ورقة ضغط.</p></div>${De("secret")}</article>
      <article class="how-step" data-reveal><div><h3>تناقشوا واتفقوا</h3><p>الكلام على الطاولة: وعود، وتحالفات، ونص حقائق. اللعبة الحقيقية بينكم، مو في جوالكم.</p></div>${De("discuss")}</article>
      <article class="how-step" data-reveal><div><h3>قرّر بسرّك</h3><p>تقفل حركتك على جوالك بعيد عن العيون، وتضل مخفية إلى ما تكشفها الشاشة.</p></div>${De("decide")}</article>
      <article class="how-step" data-reveal><div><h3>واجه العاقبة… وتذكّرها</h3><p>النتيجة تطلع قدّام الكل على الشاشة، وقرارك ينحفظ يمكن يرجع لك أو عليك في جولة جاية.</p></div>${De("return")}</article>
    </div>

    <section class="how-endgame on-dark" data-reveal>
      <div class="how-endgame-inner">
        <div class="he-copy"><span class="eyebrow">النهاية</span><h2>كل شي مترابط.<br><em>وكل قرار محسوب.</em></h2><p>في نهاية المباراة، الشاشة تجمع كل اللي سويتوه: مين التزم بوعده، ومين انقلب، ومين نجا لأن قرار قديم رجع في اللحظة الصح. الفايز مو الأذكى في جولة، الفايز اللي قرأ العواقب قبل لا تصير.</p></div>
        <ul class="he-facts">
          <li><b>متتابعة</b><span>جولات تبني على بعضها</span></li>
          <li><b>سري</b><span>القرار حتى الكشف</span></li>
          <li><b>يعود</b><span>أثر كل قرار</span></li>
        </ul>
      </div>
    </section>

    <section class="how-tips" data-reveal>
      <span class="eyebrow">عشان أحسن جلسة</span>
      <div class="how-tips-grid">
        <article><b>خلّوا الشاشة قدّام الكل</b><p>المشهد العام هو مرجعكم المشترك — خلّوه واضح لكل اللاعبين.</p></article>
        <article><b>احموا جوالكم</b><p>اللي على جوالك يخصّك إنت. نظرة وحدة تكفي تكشف سرّ يقلب الجولة.</p></article>
        <article><b>تكلّموا… واكذبوا بذكاء</b><p>النقاش سلاح. الوعد والاتهام والسكوت كلها قرارات لها عواقب.</p></article>
      </div>
    </section>

    <section class="how-faq" data-reveal>
      <div class="faq-list wide">
        <h2>أسئلة سريعة</h2>
        <details open><summary>كم لاعب نحتاج؟</summary><p>من ٤ إلى ٨ لاعبين، كل واحد على جواله. وكل ما زاد العدد، زاد الشك.</p></details>
        <details><summary>لازم نحمّل تطبيق أو نسوي حساب؟</summary><p>ما تحتاج حساب عشان تلعب. تدخلون الغرفة كضيوف على طول من المتصفح على الشاشة والجوال، بلا تحميل. الحساب اختياري — يفيدك بس لحفظ مشترياتك وإعداداتك.</p></details>
        <details><summary>كم تاخذ المباراة؟</summary><p>غالبًا ١٥–٢٥ دقيقة عبر جولات متتابعة. وتقدرون تلعبون أكثر من مباراة ورا بعض.</p></details>
        <details><summary>وش يصير لو فصل جوال واحد؟</summary><p>يقدر يرجع لنفس مقعده بنفس معلوماته السرّية عبر إعادة الاتصال، بدون ما تختلط الأوراق.</p></details>
      </div>
    </section>

    <div class="how-cta" data-reveal><h2>والباقي عليكم.</h2><div class="hero-cta"><a data-link="/create" class="btn primary lg">ابدأ لعبة</a><a data-link="/join" class="btn ghost lg">انضم بكود</a></div></div>
  </main>${je()}`,$t()}function De(e){let t=a=>`<svg class="step-art" viewBox="0 0 120 78" aria-hidden="true">${a}</svg>`,r="#b3202d",i="#707075",n="#38383d";switch(e){case"room":return t(`<rect x="16" y="12" width="88" height="48" rx="4" fill="none" stroke="${i}" stroke-width="2"/><rect x="52" y="62" width="16" height="4" fill="${n}"/><rect x="44" y="66" width="32" height="3" fill="${n}"/>`);case"scan":return t(`<path d="M22 30 V20 H32 M88 20 H98 V30 M98 48 V58 H88 M32 58 H22 V48" fill="none" stroke="${i}" stroke-width="2"/><line x1="32" y1="39" x2="88" y2="39" stroke="${r}" stroke-width="2"/>`);case"secret":return t(`<rect x="34" y="12" width="52" height="54" fill="${n}"/><rect x="44" y="32" width="32" height="8" fill="${r}"/><rect x="44" y="46" width="20" height="5" fill="${i}"/>`);case"discuss":return t(`<rect x="18" y="20" width="42" height="28" rx="5" fill="none" stroke="${i}" stroke-width="2"/><path d="M30 48 l0 8 8 -8z" fill="${i}"/><rect x="62" y="34" width="40" height="26" rx="5" fill="none" stroke="${r}" stroke-width="2"/><path d="M90 60 l0 7 -7 -7z" fill="${r}"/><line x1="26" y1="30" x2="50" y2="30" stroke="${i}" stroke-width="2"/><line x1="70" y1="44" x2="94" y2="44" stroke="${r}" stroke-width="2"/>`);case"decide":return t(`<rect x="36" y="14" width="48" height="50" rx="6" fill="none" stroke="${i}" stroke-width="2"/><rect x="44" y="24" width="14" height="12" rx="2" fill="none" stroke="${i}" stroke-width="1.6"/><rect x="62" y="24" width="14" height="12" rx="2" fill="${r}"/><rect x="44" y="46" width="32" height="8" rx="2" fill="${r}"/>`);case"return":return t(`<path d="M28 42 C 50 18 80 20 92 38 C 99 48 90 58 78 52" fill="none" stroke="${r}" stroke-width="2.4" stroke-linecap="round"/><path d="M78 52 l11 -2 -3 10z" fill="${r}"/><circle cx="28" cy="42" r="3.4" fill="${r}"/>`);default:return t("")}}function hr(e,t){e.classList.add("err");let r=ie("#jerr");r&&(r.textContent=t),Ce.error(),fe()||e.animate({transform:["translateX(-6px)","translateX(5px)","translateX(0)"]},{duration:180}),window.setTimeout(()=>e.classList.remove("err"),700)}function $t(){it(),Ct(".btn.primary").forEach(e=>e.addEventListener("pointerenter",()=>Ce.cta(),{once:!0}))}function it(){let e=jt();qe.push(()=>e.disconnect())}function Ha(e){document.body.dataset.route="modes";let t=nr(e,location.search);ke(t.title,t.description),$e.innerHTML=`${Me(t.active)}${t.html}${je()}`,t.bind?.(kt,_e),$t()}function Oa(e){document.body.dataset.route="product";let t=Qt(e,location.search);ke(tt(t.title),tt(t.description)),$e.innerHTML=`${Me(t.active)}${tt(t.html)}${je()}`,t.bind?.(kt,_e),it()}function ke(e,t){document.title=`${xt} — ${e}`,document.querySelector('meta[name="description"]')?.setAttribute("content",t);let r=document.querySelector('link[rel="canonical"]')??document.head.appendChild(Object.assign(document.createElement("link"),{rel:"canonical"}));r.href=new URL(location.pathname,Fe||location.origin).href,document.querySelector('meta[property="og:url"]')?.setAttribute("content",r.href),document.querySelector('meta[property="og:title"]')?.setAttribute("content",document.title),document.querySelector('meta[property="og:description"]')?.setAttribute("content",t);let i=new URL(sr,Fe||location.origin).href;document.querySelector('meta[property="og:image"]')?.setAttribute("content",i),document.querySelector('meta[name="twitter:image"]')?.setAttribute("content",i)}function Va(){let e=ie("#site-head"),t=()=>{e?.classList.toggle("scrolled",scrollY>12)};t(),addEventListener("scroll",t,{passive:!0}),qe.push(()=>removeEventListener("scroll",t));let r=ie("#menu"),i=ie("#mpanel"),n=()=>{i&&(i.hidden=!0),r?.setAttribute("aria-expanded","false"),document.body.classList.remove("menu-open")};r?.addEventListener("click",l=>{l.stopPropagation(),i&&(i.hidden=!i.hidden,r.setAttribute("aria-expanded",String(!i.hidden)),document.body.classList.toggle("menu-open",!i.hidden))});let a=l=>{let d=l.target;!i?.contains(d)&&!r?.contains(d)&&n()},o=l=>{l.key==="Escape"&&(n(),r?.focus())};document.addEventListener("click",a),document.addEventListener("keydown",o),qe.push(()=>document.removeEventListener("click",a),()=>document.removeEventListener("keydown",o))}function Ua(){let e=()=>{if(ie("#network-notice")?.remove(),navigator.onLine)return;let t=document.createElement("div");t.id="network-notice",t.className="network-notice",t.setAttribute("role","status"),t.textContent="أنت غير متصل — إنشاء الغرف والانضمام يحتاجان اتصالًا بالإنترنت.",document.body.append(t)};addEventListener("online",e),addEventListener("offline",e),e(),qe.push(()=>{removeEventListener("online",e),removeEventListener("offline",e),ie("#network-notice")?.remove()})}queueMicrotask(_e);
//# sourceMappingURL=bundle.js.map
