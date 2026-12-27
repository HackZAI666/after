"use strict";
const $=id=>document.getElementById(id), V=(...p)=>new T.Vector3(...p),pi=Math.PI,TAU=pi*2,rand=(a=0,b=1)=>a+Math.random()*(b-a),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
let seed=1992;function r(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false}),canvas=renderer.domElement;
document.body.prepend(canvas);renderer.autoClear=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(),view=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.06,330),handsCam=new T.PerspectiveCamera(58,1,.012,6);
cam.rotation.order='YXZ';
let level=0,quality=2,time=0;
const noiseGL=`
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float f=0.,a=.52;for(int i=0;i<5;i++){f+=a*noise(p);p=mat2(1.62,1.23,-1.23,1.62)*p+5.1;a*=.5;}return f;}
`;
const clockU={value:0},sunDir=V(.10,.158,-1).normalize();
const sky=new T.Mesh(new T.SphereGeometry(280,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
uniforms:{sun:{value:sunDir},t:clockU},vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:noiseGL+`varying vec3 dir;uniform vec3 sun;uniform float t;
void main(){vec3 d=normalize(dir);float h=max(.008,d.y),g=max(0.,dot(d,sun));
vec2 p=d.xz/(h+.04)*.76+vec2(t*.004,0.);
float v=fbm(p+fbm(p*1.6)), cloud=smoothstep(.29,.69,v+.13*smoothstep(.12,.5,h));
vec3 sky=mix(vec3(.97,.56,.30),vec3(.095,.19,.29),smoothstep(.03,.48,h));
sky+=vec3(2.,.87,.37)*pow(g,13.);
vec3 dark=mix(vec3(.48,.34,.30),vec3(.052,.076,.11),smoothstep(.02,.43,h))*(1.28-v);
sky=mix(sky,dark,cloud)+vec3(1.,.52,.21)*(pow(g,75.)*2.+pow(g,850.)*5.+smoothstep(.99985,.99994,g)*15.)*(1.-cloud*.9);
gl_FragColor=vec4(sky,1.);}`}));sky.renderOrder=-5;
const sun=new T.DirectionalLight(0xffc18a,3.3),hemi=new T.HemisphereLight(0xc4ddff,0xa58172,1);
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:.3,far:165});sun.shadow.normalBias=.028;sun.shadow.bias=-.00022;
const envScene=new T.Scene();envScene.add(sky);const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromScene(envScene,.025,.1,320);pmrem.dispose();scene.environment=view.environment=env.texture;
scene.add(sky,sun,sun.target,hemi);
const key=new T.DirectionalLight(0xffdbac,2.2);key.position.set(-2,4,-3);view.add(key,new T.HemisphereLight(0xc1dbff,0x977c66,1.3));
const hdr=renderer.extensions.has('EXT_color_buffer_float'),target=()=>new T.WebGLRenderTarget(2,2,{type:hdr?T.HalfFloatType:T.UnsignedByteType});
const frame=target(),output=target();frame.depthTexture=new T.DepthTexture(2,2);
const quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;
const post=(uniforms,code)=>new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:noiseGL+`varying vec2 v;uniform sampler2D src;uniform vec2 px;uniform float t;uniform int quality;`+code});
const common={t:clockU,px:{value:new T.Vector2()},quality:{value:2}};
const pass=post({...common,src:{value:frame.texture},dep:{value:frame.depthTexture},sunUV:{value:new T.Vector2()},blast:{value:new T.Vector4()},interior:{value:0}},
`uniform sampler2D dep;uniform vec2 sunUV;uniform vec4 blast;uniform float interior;
float depth(vec2 p){return .06/(1.-texture2D(dep,p).r*.99981818);}
void main(){
vec2 p=v;float z=depth(p);
if(blast.w>0. && z>blast.z*.82){vec2 d=p-blast.xy;d.x*=px.y/px.x;float radial=length(d)*blast.z;
p+=normalize(d+.0001)*(.008*exp(-pow(abs(radial-5.*(1.-blast.w))*1.8,2.))+.009*(noise(p*95.+t*10.)-.5)*max(0.,1.-radial*.22))*blast.w;}
vec3 c=texture2D(src,p).rgb;
if(quality>0 && z<65.){
 float occ=0.; vec2 dir=vec2(.8,.6);float rad=clamp(.36/z,.004,.09);
 for(int i=0;i<5;i++){vec2 off=dir*rad*vec2(px.x/px.y,1.)*(float(i)+1.)*.2;
 float a=z-depth(p+off),b=z-depth(p-off);
 occ+=max(0.,smoothstep(.01,.13,a)+smoothstep(.01,.13,b)-1.)/(1.+a*a+b*b)
 +.23*(smoothstep(.01,.18,a)/(1.+a*a)+smoothstep(.01,.18,b)/(1.+b*b));dir=mat2(.36,.933,-.933,.36)*dir;}
 c*=1.-min(.55,occ*.21);
}
if(quality>1&&sunUV.x>-1.){
vec2 d=sunUV-p;float shaft=0.;float j=hash(gl_FragCoord.xy);
for(int i=0;i<14;i++){vec2 q=p+d*((float(i)+j)*.059);shaft+=smoothstep(mix(90.,16.,interior),mix(180.,28.,interior),depth(q));}
c+=vec3(.024,.013,.006)*shaft*mix(1.,.18,interior)*exp(-length(d)*3.4)*smoothstep(0.,6.,z);}
gl_FragColor=vec4(c,1.);}`);
const finalPass=post({...common,src:{value:output.texture},motion:{value:new T.Vector2()}},`
uniform vec2 motion;
float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 c=texture2D(src,v).rgb;
vec3 a=texture2D(src,v+px).rgb,b=texture2D(src,v-px).rgb,d=texture2D(src,v+px*vec2(-1,1)).rgb,e=texture2D(src,v+px*vec2(1,-1)).rgb;
vec2 g=vec2(l(a+d-b-e),l(e+a-b-d));
if(length(g)>.06){vec2 off=normalize(vec2(-g.x,g.y))*px*.62;
c=mix(c,.5*(texture2D(src,v+off).rgb+texture2D(src,v-off).rgb),.66);}
if(quality>0){vec3 glow=vec3(0.);for(int i=0;i<10;i++){float f=float(i)*2.4;glow+=max(vec3(0.),min(vec3(6.),texture2D(src,v+vec2(sin(f),cos(f))*px*(1.+float(i)*1.35)).rgb-1.25));}c+=glow*.009;}
if(length(motion)>0.){for(int i=1;i<=4;i++)c+=texture2D(src,v+motion*float(i)*.25).rgb;c*=.2;}
c*=1.-.68*dot(v-.5,v-.5);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(t)*300.)-.5)*.029;
}`);finalPass.toneMapped=true;
function resize(){
 quality=$('quality').selectedIndex;common.quality.value=quality;
 const sc=Math.min(devicePixelRatio,1.3)*[.53,.69,1,1.12][quality],w=Math.max(1,Math.floor(canvas.clientWidth*sc)),h=Math.max(1,Math.floor(canvas.clientHeight*sc));
 renderer.setSize(w,h,false);frame.setSize(w,h);output.setSize(w,h);common.px.value.set(1/w,1/h);
 cam.aspect=handsCam.aspect=w/h;cam.updateProjectionMatrix();handsCam.updateProjectionMatrix();
 renderer.shadowMap.enabled=quality>0;const n=[512,1024,2048,3072][quality];if(n!==sun.shadow.mapSize.x){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(n,n)}
}
const gl=renderer.getContext(),gpuInfo=gl.getExtension('WEBGL_debug_renderer_info');
if(gpuInfo&&/Intel|SwiftShader|Mali/i.test(gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL)))$('quality').selectedIndex=1;
onresize=resize;new ResizeObserver(()=>resize()).observe(canvas);window.visualViewport?.addEventListener("resize",resize);$('quality').onchange=resize;resize();
let nextShadow=0;
function draw(showHands){
 renderer.shadowMap.autoUpdate=quality>=2;
 if(quality===1&&time>=nextShadow){renderer.shadowMap.needsUpdate=true;nextShadow=time+.086}
 if(!level){
 for(let o of statics.children)if(o.isInstancedMesh){
 if(!o.boundingSphere)o.computeBoundingSphere();
 let s=o.boundingSphere;o.visible=s.center.distanceTo(cam.position)<(quality===0?58:quality===1?78:102)+s.radius;
 }}

 clockU.value=time;sky.position.copy(cam.position);sun.target.position.copy(cam.position);sun.position.copy(cam.position).addScaledVector(level?V(-.33,.76,-.48):sunDir,78);
 cam.updateMatrixWorld();const s=cam.position.clone().addScaledVector(sunDir,100).project(cam);
 pass.uniforms.sunUV.value.set(s.z>1?-2:s.x*.5+.5,s.y*.5+.5);pass.uniforms.interior.value=level;
 renderer.setRenderTarget(frame);renderer.clear();renderer.render(scene,cam);
 renderer.setRenderTarget(output);renderer.clear();quad.material=pass;renderer.render(quad,quadCam);
 drawFX();if(showHands){renderer.clearDepth();renderer.render(view,handsCam)}
 renderer.setRenderTarget(null);quad.material=finalPass;renderer.render(quad,quadCam)
}

