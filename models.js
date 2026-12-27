// Shared tileable surface maps and reusable model parts.
function paint(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx}
function field(n){
 const h=new Float32Array(n*n);
 for(let scale=4;scale<=n;scale*=2){let v=Float32Array.from({length:scale*scale},()=>r(-1,1)),a=(x,y)=>v[(x%scale)+(y%scale)*scale];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=x*scale/n,w=y*scale/n,i=u|0,j=w|0,f=u-i,g=w-j;
 h[x+y*n]+=((a(i,j)*(1-f)+a(i+1,j)*f)*(1-g)+(a(i,j+1)*(1-f)+a(i+1,j+1)*f)*g)*(.32/Math.pow(scale/4,.32));}}
 return h
}
function surface(type){
 let n=512,h=field(n),al=new Uint8Array(n*n*4),nor=al.slice(),orm=al.slice();
 const metal=type==='metal',road=type==='road',brick=type==='brick',wood=type==='wood',tile=type==='tile';
 for(let i=0;i<h.length;i++){
 let x=i%n,y=i/n|0;
 if(brick)h[i]-=(y%32<2||(x+(y>>5)%2*48)%96<2)?.29:0;
 if(tile)h[i]=h[i]*.37-(x%128<2||y%128<2?.32:0);
 if(wood)h[i]+=.14*Math.sin(y*.9+3*h[i]+Math.cos(x*.025));
 if(metal&&r()<.001)for(let k=0;k<r(4,28);k++)h[(i+k)%h.length]+=.24;
 }
 for(let i=0;i<h.length;i++){
 let b=h[i],v=clamp(195+b*(metal?125:road?160:brick?119:72)+r(-15,15),35,255),s=metal?.85:tile?1:road?3:2;
 al.set([v,v,v,255],4*i);
 let normal=V((b-h[(i+1)%h.length])*s,(h[(i+n)%h.length]-b)*s,1).normalize();
 nor.set([128+normal.x*127,128+normal.y*127,128+normal.z*127,255],i*4);
 orm.set([clamp(230+b*80,95,255),clamp((road?110:metal?142:tile?93:224)+b*(road?320:110),23,255),clamp(200+b*120,80,255),255],i*4);
 }
 function tx(a,color){let t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.anisotropy=4;t.needsUpdate=true;if(color)t.colorSpace=T.SRGBColorSpace;return t}
 const map=tx(al,true),normalMap=tx(nor),roughnessMap=tx(orm);return {map,normalMap,roughnessMap,metalnessMap:roughnessMap,aoMap:roughnessMap}
}
let surfaces={},materials=new Map();
function mat(color,type='stone',metal=0,rough=1){
 const id=[color,type,metal,rough].join();if(materials.has(id))return materials.get(id);
 const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:rough,...(surfaces[type]??=surface(type))});
 m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
 vec2 tileUV=uv;
 #ifdef USE_INSTANCING
 vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 tileUV=uv*vec2(abs(normal.x)>.5?sz.z:sz.x,abs(normal.y)>.5?sz.z:sz.y)*.32+instanceMatrix[3].xz*.17;
 #endif
 #define uv tileUV
 #include <uv_vertex>
 #undef uv
 `)};
 materials.set(id,m);return m
}
const basic=(color,props={})=>new T.MeshBasicMaterial({color,...props}),iron=mat(0x454c52,'metal',.88),edge=mat(0x818587,'metal',.85),black=mat(0x232628,'metal',.5),rubber=mat(0x15181a),brass=mat(0xce9b54,'metal',.78),walnut=mat(0x955232,'wood',0,.72),olive=mat(0x556045),webbing=mat(0x747652),leather=mat(0x382e26,'wood'),cloth=mat(0x22262a),bone=mat(0xb8ab91),red=mat(0xad3424,'metal',.5),glass=mat(0x30404a,'metal',.7,.25),lamp=basic(new T.Color(5,2.36,.77)),white=basic(0xeee6c8);
const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,24),oval=new T.SphereGeometry(.5,20,14),rounded=new T.RoundedBoxGeometry(1,1,1,3,.11),geoCache=new Map();
function at(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
function group(g,...p){return at(g,new T.Group(),...p)}
function part(g,geo,m,x,y,z,a,b,c,rx=0,ry=0,rz=0){let o=at(g,new T.Mesh(geo,m),x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(a,b,c);o.castShadow=o.receiveShadow=true;return o}
const box=(g,...p)=>part(g,cube,...p),round=(g,...p)=>part(g,rounded,...p),ball=(g,...p)=>part(g,oval,...p),cyl=(g,m,x,y,z,w,h,rx=0,rz=0)=>part(g,cylinder,m,x,y,z,w,h,w,rx,0,rz);
function tor(g,m,x,y,z,r,d,rx=0,ry=0){let id=r+','+d;if(!geoCache.has(id))geoCache.set(id,new T.TorusGeometry(r,d,10,36));return part(g,geoCache.get(id),m,x,y,z,1,1,1,rx,ry)}
// Batch static parts by material, geometry and district
function batch(g,spatial=false){
 let sets=new Map();for(let o of [...g.children]){if(!o.isMesh||o.material.transparent||o.userData.keep)continue;
 const key=o.geometry.id+'/'+o.material.id+(spatial?'/'+Math.floor(o.position.z/32):'');if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)}
 for(let list of sets.values()){if(list.length<2)continue;
 let a=list[0],inst=new T.InstancedMesh(a.geometry,a.material,list.length);inst.castShadow=a.castShadow;inst.receiveShadow=true;
 list.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);g.remove(o)});g.add(inst)}
}
const weapon=group(view),gunbody=group(weapon),drum=group(weapon,0,-.103,-.46),hand=group(weapon,-.065,-.106,-.61),muzzle=group(weapon,0,.015,-1.03);
function arm(parent,x,y,z,rx,ry){
 let a=group(parent,x,y,z);a.rotation.set(rx,ry,0);
 ball(a,olive,0,0,.225,.153,.151,.58);cyl(a,webbing,0,0,.005,.144,.064,pi/2);
 for(let j=0;j<5;j++)tor(a,j===0?leather:olive,0,0,.054+.051*j,.068,.009);
 ball(a,leather,0,.02,-.075,.114,.107,.178);
 for(let j=0;j<4;j++)round(a,leather,.046,.046,-.136+j*.035,.055,.09,.033,-.2,0,.3);
 ball(a,leather,-.033,.076,-.068,.057,.062,.135,-.3,-.35);return a
}
function makeGun(){
 let g=gunbody;
 round(g,walnut,0,-.061,-.275,.098,.114,.59,.046);
 round(g,walnut,0,-.149,-.197,.085,.194,.103,.38);
 cyl(g,iron,0,0,-.394,.099,.464,pi/2);round(g,black,0,-.016,-.405,.107,.057,.45);
 for(let s of [-1,1]){
 box(g,edge,s*.046,.016,-.405,.006,.005,.42);
 for(let j=0;j<5;j++)cyl(g,j===2?brass:edge,s*.055,-.016,-.235-j*.083,.011,.006,0,pi/2);
 }
 cyl(g,edge,0,0,-.17,.097,.013,pi/2);cyl(g,iron,0,0,-.159,.091,.016,pi/2);
 cyl(g,black,0,0,-.792,.044,.415,pi/2);
 // Perforated barrel jacket
 for(let i=0;i<10;i++){
 let a=TAU*i/10;box(g,iron,.042*Math.cos(a),.042*Math.sin(a),-.797,.009,.014,.39,0,0,a)}
 for(let i=0;i<9;i++)cyl(g,iron,0,0,-.61-i*.046,.094,.017,pi/2);
 cyl(g,edge,0,0,-.982,.096,.012,pi/2);cyl(g,iron,0,.003,-1,.091,.034,pi/2);
 round(g,iron,0,.049,-.317,.065,.024,.121);
 for(let s of [-1,1]){round(g,iron,.018*s,.058,-.275,.024,.021,.022);box(g,edge,s*.008,.064,-.263,.004,.006,.002)}
 tor(g,iron,0,.067,-.943,.023,.004);box(g,black,0,.055,-.943,.005,.027,.009);box(g,brass,0,.069,-.943,.004,.004,.01);
 round(g,black,-.027,.033,-.447,.041,.02,.122);cyl(g,edge,-.067,.013,-.424,.019,.072,0,pi/2);
 cyl(g,iron,-.104,.014,-.424,.034,.021,0,pi/2);
 for(let j=0;j<9;j++)box(g,black,0,.05,-.34-j*.005,.045,.003,.002);
 cyl(drum,iron,0,0,0,.255,.104,pi/2);
 for(let s of [-1,1]){for(let rad of [.046,.09,.12])tor(drum,edge,0,0,s*.053,rad,.004);
 cyl(drum,black,0,0,.055*s,.065,.012,pi/2)}
 for(let j=0;j<24;j++){let a=TAU*j/24;round(drum,black,.104*Math.cos(a),.104*Math.sin(a),.054,.02,.006,.006,0,0,a)}
 arm(hand,-.016,.002,.073,.48,-.46);arm(g,.045,-.17,-.117,.44,.57);
 batch(g);batch(drum)
}
makeGun();

// Articulated field uniform. Feet keep world-space contact during stance.
function soldier(g,hero=false){
 const a=group(g),body=group(a,0,.91,0),head=group(body,0,.615,-.033),legs=[],arms=[],coat=hero?olive:cloth,strap=hero?webbing:black;
 ball(body,coat,0,.301,0,.481,.698,.335);
 ball(body,coat,0,.492,0,.56,.258,.311);
 ball(body,strap,0,.301,-.067,.444,.488,.299);
 ball(body,coat,0,.027,0,.398,.251,.316);
 part(body,cylinder,leather,0,.083,0,.426,.083,.346);
 round(body,edge,0,.083,-.17,.078,.059,.017);
 round(body,strap,0,.32,.182,.346,.417,.168);
 round(body,coat,0,.391,.272,.308,.137,.045);
 cyl(body,coat,0,.592,0,.224,.123);
 ball(head,rubber,0,.113,0,.239,.322,.266);
 ball(head,strap,0,.206,.016,.308,.217,.362);
 part(head,cylinder,iron,0,.181,0,.316,.028,.369);
 round(head,black,0,.105,-.114,.223,.079,.064);
 ball(head,coat,0,.029,-.101,.186,.138,.114);
 for(let s of [-1,1]){
 ball(head,glass,s*.054,.109,-.146,.102,.055,.028);
 ball(head,strap,s*.123,.095,.019,.058,.134,.093);
 round(body,strap,s*.146,.403,-.156,.068,.41,.065,.091,0,-.116*s);
 round(body,iron,s*.148,.437,-.195,.057,.053,.015);
 for(let j=0;j<2;j++){let x=s*(.053+j*.104);round(body,strap,x,.213,-.198,.096,.157,.079);round(body,coat,x,.253,-.243,.096,.058,.021)}
 let thigh=group(a),shin=group(a),foot=group(a);
 ball(thigh,coat,0,-.5,0,.207,1.34,.236);
 round(thigh,strap,s*.09,-.57,0,.073,.397,.17);
 ball(shin,coat,0,-.47,0,.165,1.21,.197);
 ball(shin,strap,0,0,-.066,.169,.443,.125);
 ball(shin,leather,0,-.855,0,.16,.52,.188);
 ball(foot,leather,0,.084,-.043,.16,.15,.297);
 round(foot,rubber,0,.025,-.05,.163,.05,.302);
 legs.push({thigh,shin,foot,s});
 let arm=group(body,s*.248,.482,-.017),elbow=group(arm,0,0,-.313);
 ball(arm,coat,0,0,-.147,.167,.182,.416);
 ball(arm,strap,0,0,-.286,.156,.161,.17);
 ball(elbow,coat,0,0,-.131,.139,.152,.343);
 cyl(elbow,strap,0,0,-.264,.137,.061,pi/2);
 ball(elbow,leather,0,0,-.329,.131,.134,.164);
 arms.push({arm,elbow,s})
 }
 let rifle=group(body,.081,.437,-.417);
 if(!hero){
 round(rifle,iron,0,0,0,.096,.108,.531);round(rifle,black,0,-.102,-.086,.061,.174,.089,-.19);
 cyl(rifle,edge,0,.014,-.358,.041,.291,pi/2);round(rifle,black,0,.078,-.056,.048,.062,.139);
 box(body,red,0,.381,-.22,.107,.023,.008)
 }
 batch(body);batch(head);
 return {a,body,legs,head,arms,rifle,stride:0,pace:0,ready:0,flinch:0,bolt:0}
}
function pose(e,dt,dx,dz,angle,alert,hero=false){
 let {a,body,head,legs,arms,rifle}=e,dist=Math.hypot(dx,dz);
 let da=angle-a.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));
 a.rotation.y+=da*(1-Math.exp(-dt*10));
 e.pace=smooth(e.pace,dist/Math.max(dt,.001),7,dt);e.ready=smooth(e.ready,+alert,8,dt);
 let run=clamp((e.pace-.8)/.78),walk=clamp(e.pace/.62),breath=Math.sin(time*2.9+a.id);
 e.stride+=dist/(.819+.27*run);
 e.flinch*=Math.exp(-8*dt);e.bolt*=Math.exp(-19*dt);
 body.position.y=.901+.008*breath-.029*run+.021*walk*Math.sin(e.stride*TAU*2);
 body.rotation.set(-.14*run+.27*e.flinch,.068*walk*Math.sin(e.stride*TAU),.04*walk*Math.cos(e.stride*TAU)+.13*e.flinch);
 head.rotation.set(.087*run+.04*breath,.19*clamp(da,-1,1),0);
 let lowered=(1-e.ready)*.49;
 rifle.rotation.x=-lowered+.09*e.bolt;rifle.position.z=-.417+.059*e.bolt;
 for(let {arm,elbow,s} of arms){
 arm.rotation.set(s===1?-.98:-.598,s*.27,0,'YXZ');
 elbow.rotation.set((s===1?1.81:.95)-lowered,s*.177,0,'YXZ')
 }
 a.updateMatrixWorld(true);
 for(let l of legs){
 let {s,foot,thigh,shin}=l,phase=(e.stride+(s>0?.5:0))%1;
 let home=V(s*.121,0,.039*s).applyQuaternion(a.quaternion).add(a.position);
 if(!l.anchor||hero)l.anchor=home.clone();
 if(phase>.5&&walk>.01){
 let u=(phase-.5)*2;
 if(!l.start)l.start=l.anchor.clone();
 let target=home.clone().addScaledVector(V(dx,0,dz).normalize(),(.21+.067*run)*walk);
 l.anchor.lerpVectors(l.start,target,u*u*(3-2*u));l.anchor.y+=Math.sin(pi*u)*(.09+run*.078)
 }else l.start=null;
 if(l.anchor.distanceTo(home)>.46)l.anchor.lerp(home,1-Math.exp(-dt*26));
 foot.position.copy(l.anchor).sub(a.position).applyQuaternion(a.quaternion.clone().invert());
 let hip=V(s*.112,body.position.y,0),ankle=foot.position.clone().add(V(0,.108,0)),axis=ankle.clone().sub(hip);
 let bend=V(0,0,-1).projectOnPlane(axis).normalize(),knee=hip.clone().lerp(ankle,.5).addScaledVector(bend,Math.sqrt(Math.max(.001,.423**2-axis.lengthSq()*.25)));
 function bonePose(o,p,q){let d=q.clone().sub(p);o.position.copy(p);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,-1,0),d.normalize())}
 bonePose(thigh,hip,knee);bonePose(shin,knee,ankle)
 }
}
function vehicle(g,tank,wreck=false){
 let a=group(g),painted=wreck?mat(0x663d2a,'metal',.6):mat(tank?0x646a52:0x667474,'metal',.56);
 for(let s of [-1,1]){
 if(tank){
 round(a,rubber,s*1.12,.573,0,.56,1.105,5.04);
 for(let j=-12;j<=12;j++)box(a,iron,s*1.12,1.103,j*.186,.592,.084,.147);
 }
 for(let z of tank?[-1.94,-1.18,-.4,.4,1.18,1.94]:[-1.36,1.34]){
 const x=s*(tank?1.31:.921);
 cyl(a,rubber,x,.438,z,.865,.325,0,pi/2);
 cyl(a,painted,x+s*.167,.438,z,.581,.031,0,pi/2);cyl(a,iron,x+s*.192,.438,z,.259,.08,0,pi/2);
 tor(a,edge,x+s*.187,.438,z,.235,.02,0,pi/2)
 }
 if(!tank){
 round(a,painted,s*.931,.86,0,.315,.215,4.26);
 for(let z of [-.71,.32,1.33])box(a,painted,s*.831,1.607,z,.065,.746,.079,z<0?.31:-.1);
 box(a,painted,s*.909,1.226,.098,.04,.05,3.78);round(a,edge,s*.939,1.138,.154,.047,.043,.224);
 }
 cyl(a,wreck?glass:lamp,s*.647,1.01,tank?-2.451:-2.19,.209,.06,pi/2);
 }
 if(tank){
 round(a,painted,0,1.12,0,2.43,.94,4.9);round(a,iron,0,1.479,.09,2.45,.267,4.13);
 cyl(a,painted,0,1.895,0,2.07,.842);round(a,painted,0,1.923,.122,1.746,.73,2.43);
 cyl(a,iron,0,2.39,.2,.816,.167);cyl(a,painted,0,2.03,-2.243,.228,3.101,pi/2);cyl(a,iron,0,2.03,-3.682,.318,.472,pi/2);
 for(let j=0;j<8;j++)box(a,black,0,1.621,1.59+j*.09,1.87,.079,.046);
 }else{
 round(a,black,0,.431,0,1.635,.346,3.84);round(a,painted,0,.855,0,1.839,.888,4.31);
 round(a,glass,0,1.553,.31,1.657,.708,2.013);round(a,painted,0,1.938,.345,1.833,.147,2.207);
 for(let j=-6;j<=6;j++)box(a,iron,j*.077,.94,-2.161,.04,.49,.05);
 for(let s of [-1,1]){round(a,red,s*.69,.973,2.155,.293,.145,.053);round(a,iron,s*.69,.865,2.157,.301,.047,.059)}
 round(a,bone,0,.82,2.163,.513,.174,.029);
 for(let z of [-2.201,2.201])round(a,edge,0,.548,z,2.146,.178,.163)
 }
 batch(a);return a
}

