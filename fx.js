// GPU billboard pool. Atlas tiles hold consecutive turbulent density fields.
const fxScene=new T.Scene(),capacity=1850,fxGeometry=new T.InstancedBufferGeometry(),baseQuad=new T.PlaneGeometry(1,1);
fxGeometry.index=baseQuad.index;fxGeometry.attributes={...baseQuad.attributes};fxGeometry.instanceCount=capacity;
function attrib(name){let a=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4);a.setUsage(T.DynamicDrawUsage);fxGeometry.setAttribute(name,a);return a}
const births=attrib('birth'),speeds=attrib('velocity'),styles=attrib('style'),tints=attrib('tint');
let cursor=0;
const cloudAtlas=paint(512,512,a=>{
 let f=field(512),img=a.createImageData(512,512);
 for(let j=0;j<16;j++)for(let y=0;y<128;y++)for(let x=0;x<128;x++){
 let i=4*((j%4)*128+x+512*(y+128*(j>>2))),b=f[(x+j*2+(y+j*3)*512)]+.48*f[256+2*x+2*y*512];
 img.data.set([150+b*190,150+b*190,150+b*190,255],i)
 }a.putImageData(img,0,0)
});cloudAtlas.colorSpace=T.NoColorSpace;
const fxMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{t:clockU,atlas:{value:cloudAtlas},dep:{value:frame.depthTexture},px:common.px},
vertexShader:`attribute vec4 birth,velocity,style,tint;uniform float t;
varying vec2 st;varying vec4 info,col;varying float depthV;
void main(){
 float age=t-birth.w,life=age/max(style.x,.001),kind=style.z;
 if(life>=1.||age<0.||style.x==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 p=birth.xyz+velocity.xyz*age;p.y-=velocity.w*.5*age*age;
 float size=style.y;float theta=style.w+age*(.3+fract(style.w)*1.9);
 if(kind==0.||kind==1.||kind==5.){
 p.xz+=age*.23*vec2(sin(theta),cos(theta));size*=.21+1.12*sqrt(life);}
 if(kind==1.){p=birth.xyz+velocity.xyz*(1.-exp(-age*5.))*.5;p.y+=age*1.73;}
 vec4 mv=modelViewMatrix*vec4(p,1.);vec2 q=position.xy;
 if(kind==2.||kind==6.){
 vec2 vv=(viewMatrix*vec4(velocity.xyz-vec3(0.,age*velocity.w,0.),0.)).xy;theta=atan(vv.y,vv.x+.0001);
 q.x*=1.+min(32.,length(vv)*.024/size);q.y*=.56;
 }
 if(kind==4.){mv=modelViewMatrix*vec4(p+vec3(q.x,0.,q.y)*size*sqrt(life),1.);}
 else mv.xy+=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*q*size;
 depthV=-mv.z;st=uv*2.-1.;info=vec4(life,kind,style.w,age);col=tint;gl_Position=projectionMatrix*mv;
}`,fragmentShader:noiseGL+`
varying vec2 st;varying vec4 info,col;varying float depthV;
uniform sampler2D atlas,dep;uniform vec2 px;
vec2 curl(vec2 p){vec2 e=vec2(.054,0.);return vec2(noise(p+e.yx)-noise(p-e.yx),noise(p-e)-noise(p+e))*3.;}
float tile(float i,vec2 p){return texture2D(atlas,(vec2(mod(i,4.),floor(i/4.))+.03+.94*p)*.25).r;}
void main(){
 float l=info.x,k=info.y,age=info.w,r=length(st);if(r>=1.)discard;
 vec2 uv=gl_FragCoord.xy*px;float Z=.06/(1.-texture2D(dep,uv).r*.99981818);
 float soft=clamp((Z-depthV)*(k==4.?125.:k==2.?32.:3.6),0.,1.);if(soft<=.001)discard;
 float alpha=(1.-l)*col.a;vec3 c=col.rgb;
 if(k==1.||k==0.||k==5.){
 vec2 p=st*1.66+info.z+vec2(.17,age*.98);float i=l*14.99;
 float den=mix(tile(floor(i),st*.5+.5),tile(ceil(i),st*.5+.5),fract(i));
 float f=den*.54+fbm(p+curl(p+age)*.93)*.68-r*.76;
 alpha*=smoothstep(-.14,.34,f)*(1.-smoothstep(.63,1.,r));
 if(k==1.){
 float heat=f+.44-l*1.49;
 c=mix(vec3(.048,.035,.029),vec3(1.7,.113,.003),smoothstep(.02,.32,heat));
 c=mix(c,vec3(4.3,.76,.025),smoothstep(.32,.59,heat));
 c=mix(c,vec3(6.1,2.88,.74),smoothstep(.62,.99,heat));alpha*=min(1.,age*48.)*1.56;
 }else{c*=.48+den*.91+st.y*.19;alpha*=min(1.,age*12.);}
 }else if(k==4.)alpha*=1.-smoothstep(.01,.087,abs(r-.82));
 else if(k==3.)alpha*=(1.-smoothstep(.03,.88,r))*(.42+noise(st*19.)*.82);
 else alpha*=1.-smoothstep(.1,.94,r);
 gl_FragColor=vec4(c,clamp(alpha*soft,0.,1.));}`});
const cloud=at(fxScene,new T.Mesh(fxGeometry,fxMaterial));cloud.frustumCulled=false;
const hot=[8,2.7,.37],ash=[.088,.079,.076],dust=[.38,.306,.246],waterColor=[.6,.79,.98];
function particle(p,v,k,size,life,g,color,alpha=1,delay=0){
 let i=cursor++%capacity;births.setXYZW(i,p.x,p.y,p.z,time+delay);speeds.setXYZW(i,v.x,v.y,v.z,g);
 styles.setXYZW(i,life,size,k,rand(0,40));tints.setXYZW(i,...color,alpha)
}
function spray(p,n,k,col,speed,size,life,g,up=0){
 for(let i=0;i<n;i++){let v=V(rand(-1,1),rand(-.4,1),rand(-1,1)).normalize().multiplyScalar(rand(.16,speed));v.y+=up;particle(p,v,k,size*rand(.4,1.48),life*rand(.53,1.41),g,col,rand(.58,1))}
}
const scorchMap=paint(256,256,(a,w,h)=>{
 let g=a.createRadialGradient(128,128,12,128,128,128);g.addColorStop(0,'#100c07');g.addColorStop(.37,'#1f1713dd');g.addColorStop(1,'#2a231900');a.fillStyle=g;a.fillRect(0,0,w,h);
 for(let j=0;j<600;j++){let t=r(0,TAU),rad=r(6,99);a.fillStyle='#110d0988';a.fillRect(128+rad*Math.cos(t),128+rad*Math.sin(t),r(1,6),r(1,8))}
});
const markMat=basic(0xffffff,{map:scorchMap,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2});
const marks=Array.from({length:75},()=>{let o=part(scene,baseQuad,markMat,0,0,0,1,1,1);o.visible=false;o.castShadow=false;return o});let markIndex=0;
function mark(p,n,size){let o=marks[markIndex++%marks.length];o.visible=true;o.position.copy(p).addScaledVector(n,.023);o.lookAt(o.position.clone().add(n));o.rotateZ(rand(0,6));o.scale.setScalar(size)}
const boomLight=at(scene,new T.PointLight(0xff8b33,0,18)),shotLight=at(scene,new T.PointLight(0xffb262,0,8)),handLight=at(view,new T.PointLight(0xffa446,0,1.8));
let blastP=V(),blastTime=-20,flashTime=-10;
function explode(p){
 blastP.copy(p);blastTime=time;boomLight.position.copy(p);boomLight.position.y+=1;SFX.boom(p);
 let d=p.distanceTo(cam.position);shakeAmount+=clamp(1-d/40)*.094;
 particle(p,V(),3,6,.103,0,[19,11,4]);
 for(let j=0;j<22;j++){
 let angle=rand(0,TAU),s=rand(1,5.6),v=V(s*Math.sin(angle),rand(-.31,4.82),s*Math.cos(angle));
 particle(p,v,1,rand(1.7,4.8),rand(.88,1.79),0,hot,1,rand(.018,.153));
 let ground=p.clone();ground.y=floorAt(p.x,p.z)+.27;
 particle(ground,v.clone().setY(.18),5,rand(1.4,3.8),rand(.93,2.94),0,dust,.58,rand(.08,.34));
 particle(p.clone().addScaledVector(v,.23),V(rand(-.33,.81),rand(.51,1.24),rand(-.42,.43)),0,rand(4,8.8),rand(6,11.4),0,[.055,.051,.054],.78,rand(.24,1.19))
 }
 spray(p,78,2,hot,21,.067,1.97,8,4);spray(p,31,6,ash,14,.18,1.71,13,3);
 mark(V(p.x,floorAt(p.x,p.z)+.038,p.z),V(0,1,0),7);
 for(let e of enemies)if(e.hp>0&&e.p.distanceTo(p)<6)hurtEnemy(e,150);
 if(d<5)damage((5-d)*11,p);
}
function impact(hit){
 let {p,n,b}=hit,k=b?.type||'stone';let q=p.clone().addScaledVector(n,.071);SFX.impact(k,q);
 if(k==='barrel'){b.dead=true;b.obj.visible=false;explode(V(b.x,b.y,b.z));return}
 if(k==='water'){ripples.value.set(p.x,p.z,time,1);
 spray(q,22,6,waterColor,2.71,.071,.61,9,1.9);for(let j=0;j<3;j++)particle(p.clone().addScaledVector(n,.021),V(),4,2.9,1.35,0,waterColor,.69,j*.132);return
 }
 if(k==='glass'){b.dead=true;b.obj.visible=false;spray(q,42,6,waterColor,4.81,.121,.879,9);return}
 if(k==='metal'){spray(q,17,2,hot,7,.044,.561,6,1);spray(q,4,6,ash,3,.074,.8,9);mark(p,n,.24)}
 else{let col=k==='dirt'||k==='wood'?[.16,.092,.044]:dust;spray(q,12,6,col,4,.088,.61,9,1);spray(q,5,5,col,1.1,.83,1.25,0,.46);mark(p,n,.32)}
}
let fxNext=0;
function drawFX(){for(let a of [births,speeds,styles,tints])a.needsUpdate=true;renderer.render(fxScene,cam)}
function clearFX(){styles.array.fill(0);for(let o of marks)o.visible=false;blastTime=flashTime=-30;fxNext=0}
function animateFX(){
 let t=time-blastTime;boomLight.intensity=t<.052?2300:879*Math.exp(-t*4.31);
 let u=pass.uniforms.blast.value;u.w=0;
 if(t<.71){let a=blastP.clone().project(cam);if(a.z<1)u.set(a.x*.5+.5,a.y*.5+.5,cam.position.distanceTo(blastP),1-t/.71)}
 let f=time-flashTime;shotLight.intensity=f<.062?36*Math.exp(-f*48):0;handLight.intensity=shotLight.intensity*.018;
 if(time>fxNext){
 fxNext=time+.074;
 for(let p of fires)if(p.distanceTo(cam.position)<64){
 particle(p,V(rand(-.61,.61),rand(0,1.5),rand(-.45,.46)),1,rand(.94,1.87),rand(.68,1.37),0,hot);
 particle(p,V(rand(.19,.67),rand(1.32,2),rand(-.251,.25)),0,rand(2.5,5.1),rand(5,10),0,ash,.52);
 spray(p,2,2,hot,1.56,.038,1.91,.15,1.33)}
 for(let j=0;j<4;j++)particle(cam.position.clone().add(V(rand(-8,8),rand(-2,6),rand(-9,7))),V(.34,-.12,.03),3,.031,5,0,[1.5,1.38,1.21],.65);
 }
}
