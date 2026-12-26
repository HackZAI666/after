let pole,world,statics,colliders,enemies,cars,drums,flags,fires,lights,signs,goalFlag,newFlag,groundMesh;
const darkStone=mat(0x665e57),cement=mat(0x9e9585),brickM=mat(0xa17358,'brick'),pale=mat(0xc7b599),asphalt=mat(0x42484b,'road',.27),mud=mat(0x554134),tileM=mat(0xb8ae9e,'tile',.27),carpet=mat(0x7e2520),gold=mat(0xc69854,'metal',.77),panel=mat(0x674631,'wood'),glazing=new T.MeshPhysicalMaterial({color:0xaed9eb,metalness:.37,roughness:.19,transparent:true,opacity:.43,side:T.DoubleSide});
const B=(...p)=>box(statics,...p),C=(...p)=>cyl(statics,...p);
function solid(x,y,z,w,h,d,type='stone',obj){
 let b={x,y,z,w,h,d,type,obj,bb:new T.Box3(V(x-w/2,y-h/2,z-d/2),V(x+w/2,y+h/2,z+d/2))};colliders.push(b);return b
}
function wall(m,x,y,z,w,h,d,k){let o=B(m,x,y,z,w,h,d);return solid(x,y,z,w,h,d,k,o)}
function sign(text,x,y,z,w,h,angle=0,bg='#253436'){
 let map=paint(768,128,(a,w,h)=>{a.fillStyle=bg;a.fillRect(0,0,w,h);a.strokeStyle='#998568';a.lineWidth=4;a.strokeRect(9,9,w-18,h-18);a.fillStyle='#e5d3ad';a.font='bold 70px Georgia';a.textAlign='center';a.fillText(text,384,87,720);
 for(let i=0;i<3000;i++){a.fillStyle='#0f0c0977';a.fillRect(r(0,w),r(0,h),r(1,4),r(1,3))}});
 let m=basic(0xffffff,{map});signs.push(m);B(m,x,y,z,w,h,.1,0,angle)
}
const xmap=paint(256,384,(a,w,h)=>{a.fillStyle='#b51b14';a.fillRect(0,0,w,h);a.strokeStyle='#111012';a.lineWidth=37;a.beginPath();a.moveTo(41,93);a.lineTo(215,291);a.moveTo(215,93);a.lineTo(41,291);a.stroke()});
const enemyBanner=new T.MeshStandardMaterial({map:xmap,side:T.DoubleSide}),victoryBanner=new T.MeshStandardMaterial({color:0xc00604,roughness:1,side:T.DoubleSide,emissive:0x340000});
function flag(x,y,z,w,h,ang=0,plain=false){
 let o=at(world,new T.Mesh(new T.PlaneGeometry(w,h,26,20),plain?victoryBanner:enemyBanner),x,y,z);o.rotation.y=ang;o.castShadow=true;flags.push({o,w,h,phase:r(0,6)});return o
}
function updateFlags(){
 for(let {o,w,h,phase} of flags){if(!o.visible)continue;let p=o.geometry.attributes.position;
 for(let i=0;i<p.count;i++){let u=i%27/26,v=(i/27|0)/20,t=time*3+phase;
 let k=level&&[goalFlag,newFlag].includes(o)?u:v;
 if(mode==='ending'&&k===u&&(o===goalFlag||o===newFlag)){
 let gust=.77+.23*Math.sin(time*1.69),q=u*8.4-time*4.51+v*.87;
 p.setXYZ(i,w*(u-.5)-.124*u*Math.sin(q)**2,h*(.5-v)+u*(.132*Math.sin(q+.81)+.058*Math.cos(q*2.2)-.192),u*gust*(.389*Math.sin(q)+.107*Math.sin(2.14*q+v*3)));continue}
 p.setZ(i,k*(Math.sin(u*8+v*4-t)*.13+Math.sin(u*16-v*7-t*1.72)*.064)*Math.min(w,4));
 p.setY(i,h*(.5-v)+k*.087*Math.sin(8*u-t))}p.needsUpdate=true;o.geometry.computeVertexNormals()}
}
function spawn(x,z,range=3){let y=floorAt(x,z),s=soldier(world);s.a.position.set(x,y,z);pose(s,.016,0,0,0,false);enemies.push({...s,p:s.a.position,base:x,hp:100,delay:r(.6,1.6),range,guard:z<-43,dir:1,alert:false,fall:0})}
function barrel(x,z){
 let y=floorAt(x,z),o=group(world,x,y,z);cyl(o,red,0,.55,0,.741,1.1);
 for(let j of [.033,.331,.752,1.088])cyl(o,iron,0,j,0,.775,.044);cyl(o,bone,0,.59,0,.749,.132);
 let b=solid(x,y+.55,z,.76,1.1,.76,'barrel',o);drums.push(b)
}
function car(x,z,tank=false,wreck=false,ang=0){
 let o=vehicle(world,tank,wreck);o.position.set(x,0,z);o.rotation.y=ang;let b=solid(x,1,z,tank?3:2.22,2,tank?5:4.4,'metal',o);
 o.userData.parked=true;if(!wreck)cars.push({o,b,tank,speed:0,angle:ang})
}
function wire(x,y,z,X,Y,Z,sag=.65,rad=.023){
 let curve=new T.CatmullRomCurve3([V(x,y,z),V((x+X)/2,(y+Y)/2-sag,(z+Z)/2),V(X,Y,Z)]);
 let geo=new T.TubeGeometry(curve,16,rad,5);part(world,geo,black,0,0,0,1,1,1)
}
function light(x,y,z,power=28,dist=11){
 lights.push({p:V(x,y,z),power,dist,phase:r(0,100)})
}
function streetLamp(x,z,s){
 C(iron,x,3.28,z,.121,6.56);C(black,x,.63,z,.268,1.26);C(iron,x+s*.88,6.5,z,.093,1.84,0,pi/2);
 C(iron,x+s*1.76,6.37,z,.529,.217);C(lamp,x+s*1.76,6.238,z,.406,.079);light(x+s*1.76,6.05,z,53,14)
}
function facade(x,z,s,d,n,id){
 let h=n*3.4+4,m=[brickM,cement,mat(0x697573),mat(0xb49372,'brick'),darkStone][id%5],a=-s*pi/2;
 const f=(m,off,y,dz,w,h,l)=>B(m,x+s*off,y,z+dz,w,h,l);
 wall(m,x+s*6,h/2,z,12,h,d);
 f(darkStone,-.08,2,0,.26,4,d);f(bone,-.17,.38,0,.42,.76,d);f(black,-.27,3.85,0,.64,.24,d+.08);
 for(let j=0;j<=n;j++)f(j===n?darkStone:cement,-.11,4.02+j*3.4,0,j===n?.76:.28,j===n?.5:.14,d+.2);
 for(let t of [-1,1]){
 f(cement,-.17,h*.5,t*(d/2-.32),.46,h,.57);C(iron,x-s*.42,h*.5,z+t*(d/2-.62),.149,h);
 for(let j=1;j<n;j++)f(iron,-.36,j*3.4,t*(d/2-.62),.25,.081,.31)
 }
 let cols=Math.floor(d/3);
 for(let i=0;i<cols;i++){
 let dz=(i-(cols-1)/2)*(d-1.8)/cols;
 for(let j=0;j<n;j++){
 let y=5.76+3.4*j;
 f(pale,-.09,y,dz,.25,2.14,1.71);f(black,-.234,y,dz,.088,1.949,1.55);
 f(r()<.06?lamp:r()<.58?glass:rubber,-.285,y,dz,.04,1.76,1.39);
 f(darkStone,-.327,y-.99,dz,.61,.161,1.97);
 if(r()<.82){f(black,-.322,y,dz,.048,1.88,.065);f(iron,-.321,y+.31,dz,.05,.073,1.47)}
 if(r()<.155){f(iron,-.72,y-.91,dz,1.25,.095,2.45);f(iron,-1.27,y-.15,dz,.065,.075,2.45);
 for(let k=-4;k<=4;k++)f(iron,-1.27,y-.52,dz+k*.281,.047,.787,.047)}
 }
 f(black,-.179,1.65,dz,.149,2.79,2.58);f(glass,-.269,1.61,dz,.046,2.43,2.38);
 if(r()<.28)wall(glazing,x-s*.376,1.611,z+dz,.037,2.32,2.25,'glass');
 else for(let k=0;k<3;k++)B(id%2?panel:iron,x-s*(.33+k*.04),r(.86,2.31),z+dz,.083,.169,2.52,r(-.42,.42));
 f(iron,-.32,1.66,dz,.084,2.67,.082)
 }
 sign(['D E P O T   6','M A R E N','T E L E G R A F','C A F E   U N I O','A R C O','H O T E L','F E R R U M'][id%7],x-s*.43,3.399,z,Math.min(8,d*.78),.824,a,id%2?'#67332a':'#283436');
 if(id%3!==1){B(id%2?olive:carpet,x-s*1.07,2.88,z,1.78,.091,d*.76,0,0,s*.21);f(black,-1.924,2.59,0,.07,.241,d*.76)}
 if(id%4===1)flag(x-s*.82,8.727,z,2.36,6.74,a);
 if(id%3===2){for(let j=0;j<16;j++){B(iron,x-s*1.49,j*.213,z+j*.318-2,1.45,.117,.367);
 if(j%3===0)C(iron,x-s*2.16,j*.213+.527,z+j*.318-2,.046,1.1)}
 B(iron,x-s*2.16,2.65,z+.39,.072,.072,5.94,-.59);solid(x-s*1.47,1.45,z+.45,1.56,2.9,5.23,'metal')}
 for(let j=0;j<14;j++){let w=r(.25,2.7);B(m,x+s*r(.2,4),h+r(.04,.53),z+r(-d*.45,d*.45),w,r(.4,1.79),r(.6,2.2),r(-.22,.22),r(-.33,.33),r(-.3,.3))}
}
function cover(x,z,w=3,y=floorAt(x,z),height=1.12){
 wall(cement,x,y+height/2,z,w,height,.84);B(darkStone,x,y+.18,z,w+.22,.36,1);
 for(let i=0;i<4;i++)B(black,x-w*.38+i*w*.24,y+height*.59,z+.424,.181,.439,.026,0,0,-.57)
}
function street(cx,start,end,width,id){
 for(let s of [-1,1]){
 let x=cx+width*s;
 let k=start;while(k>end+1){let d=r(10,18);if(k-d<end+6)d=k-end;facade(x,k-d*.5,s,d,Math.floor(r(2,6)),id++);k-=d}
 B(cement,x-s*1.46,.068,(start+end)/2,3,.14,start-end);
 for(let z=start-1;z>end;z-=2)B(darkStone,x-s*3,.092,z,.21,.19,1.985);
 for(let z=start-5;z>end;z-=18){
 streetLamp(x-s*2.38,z,s);wire(x,11,z,cx-width*s,8,z-6,2.6);wire(x,10.68,z,cx-width*s,8.3,z-6,2.36);
 if(z-18>end)wire(x-s*2.38,6.47,z,x-s*2.38,6.47,z-18,1.21)
 }
 for(let i=0;i<(start-end)*6;i++){
 let z=r(end,start),xx=x-s*r(.7,5.85),w=r(.06,.66);B(i%2?darkStone:brickM,xx,.083+w*.22,z,w,w*r(.28,.86),w*r(.42,1.5),r(-.65,.65),r(0,4),r(-.56,.56))
 }
 }
 for(let z=start;z>end;z-=5)B(mat(0xafa28a),cx,.009,z,.113,.01,2.24)
}
const ripples={value:new T.Vector4(0,0,-50,0)},puddle=new T.MeshStandardMaterial({color:0x26343c,roughness:.17,metalness:.58,transparent:true,depthWrite:false});
puddle.onBeforeCompile=s=>{
 s.uniforms.ripples=ripples;s.uniforms.waterTime=clockU;
 s.vertexShader='varying vec2 wuv; varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwuv=uv;wp=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='varying vec2 wuv; varying vec3 wp;uniform vec4 ripples; uniform float waterTime;\n'+noiseGL+s.fragmentShader.replace('#include <normal_fragment_maps>',`
 float shore=length((wuv-.5)*2.)+fbm(wp.xz*1.91)*.66;
 diffuseColor.a=.81*(1.-smoothstep(.83,1.13,shore));
 vec2 d=wp.xz-ripples.xy; float t=waterTime-ripples.z;
 float wave=sin(length(d)*32.-t*27.)*max(0.,1.-t*.46)*exp(-abs(length(d)-t)*3.);
 normal=normalize(normal+vec3(.065*(noise(wp.xz*33.)-.5)+wave*.28,0.,wave*.23));
 `);
};
function city(){
 groundMesh=B(asphalt,10,-.124,-65,115,.247,158);groundMesh.userData.keep=true;groundMesh.castShadow=false;
 // Scale textured pavement independently of instancing
 for(let t of new Set(Object.values(surfaces.road)))t.repeat.set(19,26);
 street(0,9,-43,10,0);street(26,-61,-139,12,8);
 wall(brickM,-16,7,-52,12,14,19);wall(darkStone,44,5,-52,12,10,19);
 wall(cement,0,3.1,-66,28,6.2,10);wall(brickM,26,6,-37,24,12,12);
 wall(darkStone,0,4,9,26,8,1);
 sign('N O R D   /   0 2     →',2,4.4,-60.91,8,1.22);
 for(let j=0;j<3;j++)C(iron,1,2+j*.49,-60.54,.38,24,0,pi/2);
 for(let i=0;i<21;i++){
 let x=r(-32,53),z=r(-166,-142),h=r(13,38);B(darkStone,x,h/2,z,r(5,12),h,10);
 C(brickM,x,h*.68,z,1.87,h*1.36)
 }
 for(let i=0;i<3;i++){let x=-8+i*4;C(brickM,x,9,-82-i*7,2.31,18+i*6);for(let j=0;j<3;j++)C(cement,x,16+3*i+j*.65,-82-i*7,2.35,.27)}
 car(4.56,-9,false,true,-.24);car(-5,-27,false,true,.2);car(-4.1,-39);
 car(28.8,-66,true);car(31,-99,false,true,.13);car(21,-118,false,true,-.25);
 for(let [x,z,w] of [[-4,-14,4],[3,-24,3],[-2,-34,3],[4,-48,4],[18,-57,4],[21,-80,3],[30,-91,3],[22,-104,3],[29,-123,5]])cover(x,z,w);
 for(let [x,z] of [[2.4,-15],[-3,-23],[5,-37],[11,-51],[22,-74],[29,-87],[21,-99],[27,-117]])barrel(x,z);
 for(let [x,z] of [[-1,-19],[4,-29],[-3,-44],[8,-56],[20,-49],[26,-78],[22,-88],[28,-102],[24,-113],[29,-130]])spawn(x,z);
 for(let [x,z] of [[5,-10],[-5,-28],[10,-57],[30,-98],[19,-120]]){
 fires.push(V(x,.81,z));light(x,1.69,z,58,12)}
 for(let [x,z] of [[-2,-10],[4,-32],[14,-53],[23,-83],[28,-111]]){
 const m=B(mud,x,.013,z,4,.021,3,0,.12);solid(x,.01,z,4,.023,3,'dirt',m)}
 for(let [x,z] of [[1,-5],[-1,-17],[5,-32],[6,-53],[24,-72],[27,-93],[24,-126]]){
 let o=part(world,baseQuad,puddle,x,.016,z,6.44,4.16,1,-pi/2,0,r(-.36,.36));o.castShadow=false;solid(x,.008,z,5.32,.018,3.26,'water',o)}
 wall(pale,26,9,-143,52,18,8);wall(panel,26,3.4,-138.73,6,6.8,.48,'metal');
 for(let j of [-4,-3,-2,-1,1,2,3,4])column(26+j*4.49,0,-136,12);
 B(pale,26,12.4,-136,42,1.69,6);sign('C O N C I L I A　 /　 A R C A',26,12.5,-132.89,14,1.46);
 for(let s of [-1,1])flag(26+7*s,7.25,-134.91,3.17,9.42);
 light(26,5,-136,102,19);
}
function floorAt(x,z){return level?clamp((-z-18)/8)*2.4:0}
function column(x,y,z,h){
 C(pale,x,y+h/2,z,1.44,h);solid(x,y+h/2,z,1.48,h,1.48);
 for(let j of [0,.23,.5,h-1,h-.57,h-.27])C(j===.5||j===h-1?gold:bone,x,y+j+.12,z,j===0||j>h-.6?2:1.733,.234);
 for(let j=0;j<14;j++)C(cement,x+.69*Math.cos(j*TAU/14),y+h/2,z+.69*Math.sin(j*TAU/14),.098,h-1.62)
}
function chandelier(x,y,z){
 for(let rad of [1.46,2.66]){
 tor(statics,gold,x,y+rad*.51,z,rad,.082,pi/2);
 for(let j=0;j<18;j++){let dx=rad*Math.cos(j*TAU/18),dz=rad*Math.sin(j*TAU/18);
 C(lamp,x+dx,y+rad*.51+.21,z+dz,.128,.435);
 if(j%6===0)wire(x+dx,y+rad*.51,z+dz,x,y+5,z,0,.037)}
 }
 C(gold,x,y+3,z,.142,6);light(x,y,z,265,24)
}
function hall(){
 // Foyer, rising passage, cross gallery and oval seating
 B(tileM,0,-.1,-6,44,.2,24);B(tileM,0,2.29,-53,80,.22,54);
 B(carpet,0,.016,-6,5,.031,24);B(carpet,0,2.421,-52,5,.041,52);
 wall(cement,0,6,6,44,14,1);wall(darkStone,0,9,-79,81,19,1);
 for(let s of [-1,1]){
 wall(cement,s*21,7,-6,1,14,24);wall(pale,s*14,7,-18,20,14,1);
 wall(panel,s*4.5,7,-26,1,14,16);wall(cement,s*26,8,-34,44,16,1);
 wall(cement,s*39,9,-56,1,18,46);wall(pale,s*22,8,-44,34,16,1);
 wall(panel,s*18,8,-38.8,1,14,11);
 wall(panel,s*22,9,-61.5,1,17,35);
 for(let j=0;j<4;j++){
 column(s*7.8,0,2-j*5.6,13);
 column(s*14.8,2.4,-50-j*7.47,15);
 B(gold,s*21.28,10,-50-j*7.47,.52,12,5);
 B(glass,s*20.99,10,-50-j*7.47,.16,11.6,4.62);
 for(let k=-2;k<=2;k++)B(lamp,s*20.78,10,-50-j*7.47,.09,11.4,.105,0,0,0).position.z+=k*.87;
 flag(s*14.8,11.2,-49-j*7.47,2.6,8.7);
 B(panel,s*20.14,3.76,1-j*5.36,.91,7.52,4.88);B(gold,s*19.62,3.61,1-j*5.36,.13,6.73,4.45);B(brickM,s*19.5,3.61,1-j*5.36,.176,6.41,4.12)
 }
 for(let z of [-21,-24,-28,-31,-39]){
 B(gold,3.91*s,5,z,.16,10,.3);B(lamp,s*3.83,5,z,.25,1.51,.23);light(3.53*s,5,z,17,8)}
 for(let j=0;j<5;j++)for(let k=0;k<4;k++){
 let x=s*(4.4+2.69*k),z=-49-j*4.18-.178*k*k;
 wall(panel,x,2.99,z,2.55,1.18,.76,'wood');B(gold,x,3.58,z,2.64,.053,.836);
 B(carpet,x,3.04,z-1.21,1.375,1.295,.298);B(panel,x,2.83,z-.953,1.398,.192,.8)
 }
 B(panel,s*10,6,-78,19,8,.8);flag(s*7.5,11,-77,4.36,11.12);column(s*4.89,2.4,-75,15);
 for(let j=0;j<5;j++)B(gold,s*(6.3+3.29*j),7,-17.3,.13,13,.2)
 }
 for(let j=0;j<16;j++){let y=(j+1)*.15,z=-18.25-j*.5;B(pale,0,y*.5,z,8,y,.502);B(carpet,0,y,z,5,.036,.502);B(gold,0,y,z+.24,5,.038,.044)}
 for(let j=0;j<2;j++){
 let y=j?17.5:13,z=j?-61:-6;
 for(let k=-4;k<=4;k++){B(panel,k*5,y,z,4.93,.6,j?36:25);B(gold,k*5+2.5,y-.38,z,.19,.46,j?36:25)}
 for(let k=-2;k<=2;k++)B(gold,0,y-.53,z+5*k,43,.38,.25);
 chandelier(0,j?10:7,z);
 }
 B(panel,0,11,-31,38,1,26);
 for(let z of [-18,-44]){B(pale,0,10,z,12,5,1);sign(z===-18?'A R C A　 /　 I I':'C O N C I L I A',0,8.3,z+.6,7,1)}
 for(let j=0;j<8;j++)tor(statics,gold,0,11,-77.31,2+j*.17,.046);
 for(let x of [-5,5])for(let z of [-5,-12,-38]){let y=floorAt(x,z);wall(panel,x,y+.63,z,3.64,1.26,1.15,'wood');B(bone,x,y+1.28,z,3.8,.13,1.19)}
 for(let [x,z] of [[-4,-8],[4,-15],[1,-25],[-2,-34],[6,-40],[-3,-49],[3,-56],[-3,-63],[2,-71]])spawn(x,z,2);
 for(let [x,z] of [[3,-10],[-2,-29],[3,-42],[-3,-53],[3,-64]])barrel(x,z);
 for(let j=0;j<460;j++){let x=r(-12,12),z=r(-74,2);B(j%3?bone:darkStone,x,floorAt(x,z)+.064,z,r(.06,.31),j%3?.009:.15,r(.1,.43),0,r(-3,3))}
 pole=cyl(world,gold,-1.5,23.6,-74,.102,7.2);pole.visible=false;
 goalFlag=flag(.23,7.65,-74,3.46,2.27);newFlag=flag(.23,7.65,-74,3.46,2.27,0,true);goalFlag.visible=newFlag.visible=false;light(0,7,-70,44,18);
}
const practicals=Array.from({length:3},()=>at(scene,new T.PointLight(0xffa35b,0,15)));
function illuminate(){
 if(!level)for(let o of world.children)if(o.userData.parked)o.visible=cam.position.distanceToSquared(o.position)<4900;
 lights.sort((a,b)=>a.p.distanceToSquared(cam.position)-b.p.distanceToSquared(cam.position));
 practicals.forEach((o,i)=>{let l=lights[i];o.position.copy(l.p);o.distance=l.dist;o.intensity=l.power*(.92+.08*Math.sin(time*16+l.phase))})
}
function build(id){
 if(world){
 scene.remove(world);world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry?.type==='PlaneGeometry'||o.geometry?.type==='TubeGeometry')o.geometry.dispose()});
 for(let m of signs){m.map.dispose();m.dispose()}
 }
 seed=1992;level=id;world=group(scene);statics=group(world);colliders=[];cars=[];enemies=[];flags=[];lights=[];drums=[];signs=[];fires=[];
 scene.fog=new T.FogExp2(id?0x6c6259:0xae9690,id?.016:.018);
 scene.environmentIntensity=id?.31:.58;hemi.intensity=id?.69:1.1;sun.intensity=id?1.24:3.9;
 renderer.toneMappingExposure=id?1.04:1.03;
 if(id)hall();else city();batch(statics,true);
}


