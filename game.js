const keys={},player=V(),velocity=V(),ray=new T.Ray(),up=V(0,1,0);
let mode='menu',yaw=0,pitch=0,ads=0,crouch=0,grounded=true,bob=0,landing=0,swayX=0,swayY=0,kick=0,recoil=0,shakeAmount=0,shooting=false,aim=false;
let hp=100,ammo=48,reserve=288,loading=0,cooldown=0,hurt=0,hitTime=0,stepTime=0,kills=0,ride=null,third=false,checkpoint=0,progress=0,ending=0,captionUntil=0,started=0,elapsed=0;
const objectives=[
 [[0,-33,'穿过电报街，抵达路口'],[2,-52,'沿街向北，前往转运站'],[26,-57,'右转，进入北岸大道'],[26,-93,'突破封锁，向议院推进'],[26,-134,'抵达议院正门']],
 [[0,-16,'穿过前厅，登上主阶梯'],[0,-36,'通过上层回廊'],[0,-49,'进入议事厅'],[0,-73,'肃清守军，夺回议坛']]
];
const $hud=$('hud'),menu=$('menu'),sub=$('sub');
for(let name of ['mid','hit'])for(let j=0;j<4;j++)$(name).insertAdjacentHTML('beforeend','<i style="--n:'+j+'"></i>');
function message(str,d=4){caption=str;sub.textContent=tr(str);radio(str);captionUntil=time+d}
function release(){if(document.pointerLockElement)document.exitPointerLock();shooting=aim=false;for(let k in keys)keys[k]=false}
function show(state){
 mode=state;updateTouchUI();menu.hidden=['playing','ending'].includes(mode);$hud.hidden=mode!=='playing';$('film').hidden=mode!=='ending';
 $('home').hidden=false;$('settings').hidden=true;
 if(menu.hidden)return;
 release();spoken?.pause();SFX.pause();sub.style.opacity=0;
 let t={menu:['余烬','AFTER RAIN','暴雨停了。穿过灰港，夺回议事厅。','开始战役'],paused:['暂停','PAUSED',objectives[level][progress][2],'继续战役'],failed:['阵亡','SIGNAL LOST','北岸仍在等待。','从检查点继续'],won:['破晓','VICTORY','灰港议院已收复　 /　 击倒 '+kills+' 人　 /　 '+Math.floor(elapsed/60)+' 分 '+Math.floor(elapsed%60)+' 秒','重玩战役']}[mode];
 if(english)t={menu:['AFTER RAIN','GREYHAVEN','The storm has passed. Cross Greyhaven and retake the chamber.','Start campaign'],paused:['PAUSED','AFTER RAIN',tr(objectives[level][progress][2]),'Resume'],failed:['FALLEN','SIGNAL LOST','North Bank is still waiting.','Retry checkpoint'],won:['VICTORY','AFTER RAIN','Parliament secured  /  '+kills+' kills  /  '+Math.floor(elapsed/60)+'m '+Math.floor(elapsed%60)+'s','Replay campaign']}[mode];
 ['title','english','synopsis','play'].forEach((v,i)=>$(v).textContent=t[i]);
 $('restart').hidden=['menu','won'].includes(mode);$('location').textContent=english?tr(level?'02　 北岸议院':'01　 灰港街区'):level?'02　 /　 北岸议院':'01　 /　 灰港街区'
}
function loadLevel(id,cp=0){
 build(id);clearFX();checkpoint=progress=cp;ride=null;third=false;
 nextShadow=0;player.set(...(id?(cp?[0,2.4,-35]:[0,0,2]):(cp?[26,0,-57]:[0,0,1])));
 velocity.setScalar(0);hp=100;ammo=48;reserve=288;grounded=true;
 pitch=yaw=kick=ads=crouch=loading=cooldown=hurt=hitTime=landing=recoil=shakeAmount=swayX=swayY=0;
 if(cp)for(let e of enemies)if(e.p.z>player.z+1){e.hp=0;e.fall=2;e.a.visible=false}
 $('chapter').textContent=tr(id?'02　 北岸议院':'01　 灰港街区');
 message(cp?'已返回检查点':id?'议院的钟声已经停了。到屋顶升起我们的旗帜。':'北岸联络处　 /　 通往议院的路上只剩你了。',5);
}
function play(reset=false){
 SFX.start();if(!reset&&mode==="paused"&&time<captionUntil&&spoken&&!spoken.ended)spoken.play().catch(()=>{});if(reset||mode==='menu'||mode==='won'){elapsed=kills=0;loadLevel(0)}else if(mode==='failed')loadLevel(level,checkpoint);
 show('playing');if(!touchMode)canvas.requestPointerLock()?.catch(()=>message('点击画面锁定鼠标'));started=performance.now()
}
$('options').onclick=()=>{$('settings').hidden=false;$('home').hidden=true};
$('back').onclick=()=>{$('settings').hidden=true;$('home').hidden=false};
$('play').onclick=()=>play();$('restart').onclick=()=>play(true);
document.onpointerlockchange=()=>{if(!touchMode&&mode==='playing'&&!document.pointerLockElement)show('paused')};
onblur=()=>{if(mode==='playing')show('paused')};
oncontextmenu=()=>false;
onmousemove=e=>{
 if(mode!=='playing'||document.pointerLockElement!==canvas)return;
 let s=$('sens').value*.000029*(1-.39*ads);
 let x=e.movementX*s,y=e.movementY*s;yaw-=x;pitch=clamp(pitch-y,-1.36,1.32);
 swayX=clamp(swayX+x,-.22,.22);swayY=clamp(swayY+y,-.22,.22)
};
canvas.onmousedown=e=>{
 if(mode!=='playing'||touchMode)return;
 if(document.pointerLockElement!==canvas){canvas.requestPointerLock()?.catch(()=>{});return}
 if(e.button===0){shooting=true;fire()}if(e.button===2)aim=true
};
onmouseup=e=>{if(!e.button)shooting=false;if(e.button===2)aim=false};
onkeydown=e=>{
 if(mode!=='playing')return;
 if(e.code==='Escape'){show('paused');return}
 if(e.ctrlKey||['Space','ControlLeft','ControlRight'].includes(e.code))e.preventDefault();
 keys[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyR')reload();
 if(e.code==='KeyE')interact();
 if(e.code==='KeyV'&&ride)third=!third;
 if(e.code==='Space'&&grounded&&!ride){velocity.y=5.4;grounded=false}
};
onkeyup=e=>keys[e.code]=false;
function reload(){if(!ride&&!loading&&ammo<48&&reserve){loading=1.71;SFX.load()}}
function nearby(){return cars.find(c=>c.o.position.distanceTo(player)<3.95)}
function interact(){
 if(ride){
 for(let dx of [-2.56,2.56,0])for(let dz of [0,3.6,-3.6]){
 let p=player.clone().add(V(dx,0,dz));if(!blocked(p,.41,null)){player.copy(p);ride.speed=0;ride=null;third=false;SFX.click();return}}
 message('空间不足，移动车辆后再下车');return
 }
 let c=nearby();if(c){
 ride=c;loading=0;velocity.setScalar(0);player.copy(c.o.position);yaw=c.angle;pitch=0;SFX.click();return
 }
 if(level&&progress===3&&player.z<-69&&Math.abs(player.x)<4&&!remaining().length)beginEnding()
}
function blocked(p,r,skip){
 for(let b of colliders){
 if(b.dead||b===skip||b.h<.09||b.y+b.h/2<=p.y+.18||b.y-b.h/2>p.y+1.78)continue;
 if(Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r)return true
 }return false
}
function move(dt){
 let f=touchMode?touchAxis.y:+!!keys.KeyW-!!keys.KeyS,s=touchMode?touchAxis.x:+!!keys.KeyD-!!keys.KeyA;
 if(ride){
 let c=ride;
 c.speed=smooth(c.speed,f*(c.tank?9:14),f?1.91:3.74,dt);
 let delta=-s*dt*1.54*clamp(c.speed*.38,-1,1);c.angle+=delta;yaw+=delta;
 let p=player.clone().addScaledVector(V(-Math.sin(c.angle),0,-Math.cos(c.angle)),dt*c.speed);
 if(!blocked(p,c.tank?2.19:1.81,c.b))player.copy(p);else c.speed=0;
 c.o.position.copy(player);c.o.rotation.y=c.angle;c.b.x=player.x;c.b.z=player.z;
 c.b.bb.setFromCenterAndSize(V(player.x,1,player.z),V(c.b.w,2,c.b.d));
 bob+=dt*c.speed;return
 }
 crouch=smooth(crouch,+(keys.ControlLeft||keys.ControlRight||false),13,dt);
 let run=(keys.ShiftLeft||keys.ShiftRight)&&!aim&&f>0&&!shooting;
 let speed=(run?7.73:4.66)*(1-crouch*.48)*(1-ads*.41);
 let v=V(s,0,-f).normalize().multiplyScalar(touchMode?Math.min(1,Math.hypot(s,f)):1).applyAxisAngle(up,yaw).multiplyScalar(speed);
 for(let k of ['x','z']){
 velocity[k]=smooth(velocity[k],v[k],grounded?16:5,dt);
 let last=player[k];player[k]+=velocity[k]*dt;
 if(blocked(player,.36)){player[k]=last;velocity[k]=0}
 }
 velocity.y-=15.7*dt;player.y+=velocity.y*dt;
 let y=floorAt(player.x,player.z);
 if(player.y<=y+.13&&velocity.y<=0){
 if(!grounded&&velocity.y<-2){landing=.129;SFX.step(false)}
 grounded=true;player.y=y;velocity.y=0
 }else grounded=false;
 let pace=Math.hypot(velocity.x,velocity.z);
 bob+=pace*dt*1.97;if(grounded&&pace>1&&time>stepTime){stepTime=time+(run?.291:.414);
 SFX.step(colliders.some(b=>b.type==='water'&&Math.abs(player.x-b.x)<b.w/2&&Math.abs(player.z-b.z)<b.d/2))}
}
function cameraStep(dt){
 let speed=ride?0:Math.hypot(velocity.x,velocity.z)/6,run=clamp((speed-.82)*2);
 ads=smooth(ads,+!!(aim&&!loading&&!ride),18,dt);landing*=Math.exp(-13*dt);
 let motion=$('shake').value*.01,shake=shakeAmount*motion;
 cam.position.copy(player);cam.position.y+=ride?(third?4.45:ride.tank?2.73:2.19):1.68-.62*crouch-landing+Math.sin(time*1.94)*.007+Math.sin(bob*2)*.044*speed*motion;
 if(ride&&third)cam.position.addScaledVector(V(Math.sin(yaw),0,Math.cos(yaw)),6.75);
 cam.rotation.set(pitch+recoil*motion+rand(-shake,shake)-(third?.27:0),yaw+rand(-shake,shake),motion*.012*Math.sin(bob)*speed+rand(-shake,shake)*.37,'YXZ');
 cam.fov=smooth(cam.fov,67-20*ads+run*6,12,dt);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 let a=1-ads,k=kick,sw=Math.sin(loading/1.71*pi),wave=Math.sin(time*1.94);
 weapon.position.set(.211*a+swayX*.16*a+.023*Math.sin(bob)*speed*a,-.199+.131*ads-.068*run-.109*sw+.017*Math.cos(bob*2)*speed*a+.003*wave*a-.011*k,-.14+.069*ads+.084*k+.057*sw);
 weapon.rotation.set(.048*a+.103*k-.47*run-.28*sw+swayY*.23,.141*a-.43*run+.263*sw+swayX*.23,-.088*a-.915*sw-speed*.042*Math.sin(bob));
 hand.position.set(-.065-sw*.085,-.106-sw*.156,-.61+sw*.185);drum.position.y=-.103-Math.pow(sw,5)*.337;
 drum.rotation.z=-.26*sw;
 kick*=Math.exp(-21*dt);recoil*=Math.exp(-13*dt);shakeAmount*=Math.exp(-9*dt);
 flash.visible=time-flashTime<.054;flash.rotation.z=rand(-pi,pi);flash.scale.setScalar(rand(.173,.333));
 finalPass.uniforms.motion.value.set($('blur').checked?swayX*.068:0,$('blur').checked?swayY*.068:0);
 swayX*=Math.exp(-14*dt);swayY*=Math.exp(-14*dt);
}
const flashMat=basic(new T.Color(9,4,.79),{map:paint(128,128,a=>{let g=a.createRadialGradient(64,64,1,64,64,62);g.addColorStop(0,'#ffffff');g.addColorStop(.24,'#ffdf91cc');g.addColorStop(1,'#ff690000');a.fillStyle=g;a.fillRect(0,0,128,128);a.translate(64,64);for(let i=0;i<7;i++){a.rotate(.89);a.fillRect(0,-2,r(26,59),4)}}),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
const flash=part(muzzle,baseQuad,flashMat,0,0,0,.26,.26,.26);
function trace(origin,dir,enemy=true,max=165){
 ray.set(origin,dir);let found={p:ray.at(max,V()),n:up,d:max},v=V();
 function test(bb,b,e){
 if(!ray.intersectBox(bb,v))return;
 let d=v.distanceTo(origin);if(d>=found.d)return;
 let n=V();for(let k of ['x','y','z']){if(Math.abs(v[k]-bb.min[k])<.0001)n[k]=-1;if(Math.abs(v[k]-bb.max[k])<.0001)n[k]=1}
 found={p:v.clone(),n:n.normalize(),d,b,e}
 }
 for(let b of colliders)if(!b.dead&&b!==ride?.b)test(b.bb,b);
 if(enemy)for(let e of enemies)if(e.hp>0)test(new T.Box3(e.p.clone().add(V(-.377,0,-.29)),e.p.clone().add(V(.377,1.94,.29))),null,e);
 if(dir.y<0){
 for(let y of (level?[0,2.42]:[0])){
 let d=(y-origin.y)/dir.y;if(d<0||d>found.d)continue;let p=ray.at(d,V());if(Math.abs(floorAt(p.x,p.z)-y)<.09)found={p,d,n:up}
 }}
 return found
}
function hurtEnemy(e,n){
 e.flinch=1;e.hp-=n;e.alert=true;e.delay=.33;hitTime=.163;
 if(e.hp<=0){kills++;reserve+=12;hitTime=.29}
}
function fire(){
 if(cooldown>0||loading||mode!=='playing'||(ride&&!ride.tank))return;
 if(!ammo&&!ride){reload();return}
 let forward=cam.getWorldDirection(V()),origin=cam.position.clone();
 if(ride){cooldown=1.73;let h=trace(origin,forward);explode(h.p);if(h.e&&h.e.hp>0)hurtEnemy(h.e,150);return}
 ammo--;cooldown=.087;flashTime=time;kick=rand(.74,1.09);recoil+=rand(.017,.037);shakeAmount+=.007;
 let spread=(.005+Math.hypot(velocity.x,velocity.z)*.0016)*(.99-.77*ads);
 let dir=forward.clone().add(V(rand(-spread,spread),rand(-spread,spread),rand(-spread,spread))).normalize(),h=trace(origin,dir);
 let p=V(.188*(1-ads),-.121+.066*ads,-1.17).applyQuaternion(cam.quaternion).add(origin);
 shotLight.position.copy(p);handLight.position.copy(weapon.position).add(V(0,.18,-.68));SFX.shot();
 particle(p,V(rand(-.22,.22),.529,-.05),0,.356,.7,0,[.48,.48,.46],.29);
 particle(p,dir.clone().multiplyScalar(87),2,.034,Math.min(.069,h.d/87),0,hot,.72);
 let shell=V(.27,-.112,-.49).applyQuaternion(cam.quaternion).add(origin);
 particle(shell,V(rand(1,2.3),rand(1,2),-.15).applyQuaternion(cam.quaternion),6,.056,.61,8,[1,.53,.17]);
 if(h.e){hurtEnemy(h.e,h.p.y-h.e.p.y>1.54?115:41);spray(h.p,6,6,dust,2,.06,.286,6)}
 else if(h.d<165)impact(h);
 if(!ammo)reload()
}
function damage(n,p){
 if(mode!=='playing')return;hp=Math.max(0,hp-n*(ride?.27:1));hurt=.96;shakeAmount+=.026;
 $('arc').style.transform='translate(-50%,-50%) rotate('+(Math.atan2(p.x-player.x,player.z-p.z)+yaw)+'rad)';
 if(hp<=0)show('failed')
}
function AI(dt){
 for(let e of enemies){
 let {a,p,body,legs}=e;
 if(e.hp<=0){e.fall+=dt;a.rotation.x=-1.53*clamp(e.fall*2.7);a.position.y=floorAt(p.x,p.z)+.21*clamp(e.fall*2.7);continue}
 let target=player.clone().add(V(0,ride?1.87:1.34-crouch*.58,0)),origin=p.clone().add(V(0,1.46,0)),dir=target.sub(origin),dist=dir.length();
 let see=dist<34&&trace(origin,dir.normalize(),false,dist).d>=dist-.1;
 if(see)e.alert=true;
 if(dist>55){a.visible=false;continue}a.visible=true;body.children.forEach(o=>{if(o.isMesh&&!o.isInstancedMesh)o.visible=dist<37||o.scale.y>.14});
 let speed=e.alert?1.48:.74,old=p.x,oldZ=p.z;p.x+=e.dir*speed*dt;
 if(blocked(p,.39)||Math.abs(p.x-e.base)>e.range){p.x=old;e.dir*=-1}
 if(see&&dist>9){let z=p.z;p.z+=dir.z*dt*.86;if(blocked(p,.39))p.z=z}
 p.y=floorAt(p.x,p.z);
 pose(e,dt,p.x-old,p.z-oldZ,e.alert?Math.atan2(p.x-player.x,p.z-player.z):-e.dir*pi*.5,e.alert);
 if(!see)continue;
 if((e.delay-=dt)<=0){e.bolt=1;e.delay=rand(1.25,2.41);
 let point=origin.addScaledVector(dir,.92);SFX.shot(point);particle(point,V(),3,.74,.084,0,hot);
 particle(point,dir.clone().multiplyScalar(46),2,.059,dist/46,0,hot);
 if(Math.random()<(crouch>.5?.38:.62))damage(rand(5,10),p)
 }
 }
}
function remaining(){return enemies.filter(e=>e.hp>0&&e.guard)}
function missions(dt){
 let obj=objectives[level], [x,z,txt]=obj[progress],d=Math.hypot(player.x-x,player.z-z);
 let hint=ride?tr('E　下车　　V　视角')+(ride.tank?tr('　　左键　开火'):''):nearby()?tr('E　驾驶')+(nearby().tank?tr('履带战车'):tr('巡道车')):loading?tr('更换弹鼓'):'';
 if(progress<obj.length-1&&(d<7||(player.z<z&&Math.abs(player.x-x)<13)||(!level&&progress===1&&player.x>10))){
 progress++;
 if(progress===(level?2:3)){checkpoint=progress;hp=100;reserve+=96;message('已抵达检查点　 /　 补给已恢复')}
 else if(!level&&progress===1)message('转运站留有车辆。靠近后按 E 驾驶。');
 }else if(!level&&progress===4&&d<5){loadLevel(1);return}
 if(level&&progress===3){
 let e=remaining()[0];
 if(e){x=e.p.x;z=e.p.z;txt=tr('肃清议事厅　 /　 剩余 ')+remaining().length;d=player.distanceTo(e.p)}
 else if(player.z<-69&&Math.abs(player.x)<4)hint=tr('E　前往屋顶升旗')
 }
 let v=V(x,floorAt(x,z)+3.12,z).project(cam);
 $('marker').style.opacity=ads>.26?'0':'.88';
 $('marker').textContent=Math.ceil(d)+' m';$('marker').style.left=clamp(v.z>1?(v.x<0?.96:.04):v.x*.5+.5,.04,.96)*100+'%';$('marker').style.top=clamp(v.z>1?.5:Math.min(.39,.5-v.y*.5),.2,.8)*100+'%';
 $('task').textContent=tr(txt);$('hint').textContent=hint;
 $('hp').textContent=Math.ceil(hp);$('life').style.width=hp+'%';$('life').style.background=hp<30?'#ff7844':'white';
 $('ammo').innerHTML=ride?'<small>'+(ride.tank?'T 04　'+tr('履带战车'):'M 12　'+tr('巡道车'))+'</small><br>'+Math.round(Math.abs(ride.speed)*3.6)+' <span>km/h</span>':'<small>R 48　 /　 AUTO</small><br><b>'+String(ammo).padStart(2,'0')+'</b> <span> / '+reserve+'</span>';
 $('mid').style.opacity=ride&&!ride.tank?0:1-ads;
 $('mid').style.setProperty('--gap',5+kick*8+velocity.length()+'px');$('hit').style.opacity=hitTime*8;
 $('arc').style.opacity=hurt;$('shade').style.opacity=hurt*.51;
 if(time>captionUntil)sub.style.opacity=0;else sub.style.opacity=1;
}
let actor;
function beginEnding(){
 mode='ending';updateTouchUI();release();ending=0;$hud.hidden=true;$('film').hidden=false;$('shade').style.opacity=0;
 scene.fog=new T.FogExp2(0xb79c91,.012);scene.environmentIntensity=.59;sun.intensity=2.72;hemi.intensity=1.13;
 const roof=group(world);
 box(roof,darkStone,0,19,-61,45,2,38);
 for(let j=-10;j<=10;j++)box(roof,cement,j*2.1,20,-61,.029,.014,37);
 for(let j=-8;j<=8;j++){
 let x=j*2.57;
 box(roof,pale,x,20.48,-79,2.55,.954,.67);box(roof,bone,x,21,-79,2.57,.14,.89);
 if(j%2===0){box(roof,cement,x,20.65,-79,.93,1.31,.98);box(roof,pale,x,21.35,-79,1.09,.154,1.11)}
 }
 for(let s of [-1,1]){
 for(let j=0;j<4;j++)cyl(roof,iron,s*(7+j*.45),20.24,-68,.3,21,pi/2);
 box(roof,brickM,s*11,21,-73,3,2,4);box(roof,iron,s*11,22,-73,3.4,.25,4.4)
 }
 for(let j=0;j<93;j++){
 let x=r(-97,97),z=r(-193,-94),h=r(10,31),w=r(4,10);
 box(roof,darkStone,x,h/2,z,w,h,7);box(roof,cement,x,h,z,w+.48,.59,7.5);
 if(j%4===0)cyl(roof,brickM,x,h,z,1.46,r(4,17));
 for(let k=0;k<6;k++)box(roof,r()<.13?lamp:glass,x+w*((k%3)-1)*.269,h-2-(k>>1)*3,z+3.54,.84,1.47,.1)
 }
 cyl(roof,iron,-1.5,20.12,-74,.66,.24);cyl(roof,gold,-1.5,23.6,-73.91,.019,7.2);
 ball(roof,gold,-1.5,27.25,-74,.21,.25,.21);batch(roof,true);
 pole.visible=goalFlag.visible=true;
 actor=soldier(world,true);actor.a.position.set(-1.81,20,-73.43);
 message('');finalPass.uniforms.motion.value.set(0,0);SFX.flag()
}
function movie(dt){
 let last=ending;ending+=dt;let t=ending;
 function ease(a,b){let k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
 let pull=ease(.43,2.5),drop=ease(2.51,3.9),lift=ease(4,6.9);
 let fold=ease(1.65,2.52);
 goalFlag.position.set(.23-1.37*fold+2.76*drop,25.7-4.27*pull+.54*Math.sin(drop*pi)-1.28*drop,-74+1.58*drop);
 goalFlag.rotation.set(-1.56*drop,-drop,.4*drop);goalFlag.scale.set(1-.78*fold,1-.67*fold,.99-.81*drop);
 newFlag.visible=t>3.76;let open=ease(3.76,5.34);
 newFlag.position.set(-1.5+1.73*open,21.34+4.42*lift,-74);newFlag.scale.set(open,.29+.71*open,open);
 pose(actor,dt,0,0,-.48,false,true);
 let reach=ease(0,.5)-ease(2.7,3.26)+ease(3.79,4.42)-ease(6.93,7.93);
 for(let {arm,elbow,s} of actor.arms){
 arm.rotation.set(-1.42+reach*(1.18+.49*s*Math.sin(t*6)),s*.38,0,'YXZ');
 elbow.rotation.set(.27+reach*.21,s*.16,0,'YXZ')
 }
 actor.head.rotation.x=.5*(1-pull+lift);actor.body.rotation.y=-.82*Math.sin(drop*pi);
 if(last<2.51&&t>=2.51||last<4&&t>=4||last<6.86&&t>=6.86)SFX.flag();
 if(last<7&&t>=7)message('北岸联络处　 /　 看见了。灰港，欢迎回家。',5);
 sub.style.opacity=t>7?1:0;
 let wide=ease(5,12);
 cam.position.set(2.3-5.3*ease(0,12),23.15-1.51*pull+1.46*lift,-66-3.21*pull+7.85*wide);
 cam.lookAt(-.4-.83*pull+1.41*lift,23.92-2.71*pull+4.33*lift,-74);cam.fov=53;cam.updateProjectionMatrix();
 if(t>12.6)show('won')
}
function tick(dt){
 if(mode==='paused'||mode==='failed'||mode==='won')return;
 time+=dt;
 if(mode==='menu'){
 for(let e of enemies)pose(e,Math.max(dt,.001),0,0,0,false);cam.position.set(-1.93+Math.sin(time*.12)*.42,1.33,1.64);cam.lookAt(-3.2,2.78,-18);cam.fov=64;cam.updateProjectionMatrix()
 }else if(mode==='playing'){
 elapsed+=dt;cooldown=Math.max(0,cooldown-dt);hurt=Math.max(0,hurt-dt);hitTime=Math.max(0,hitTime-dt);
 if(loading>0){loading=Math.max(0,loading-dt);if(!loading){let n=Math.min(reserve,48-ammo);ammo+=n;reserve-=n}}
 move(dt);cameraStep(dt);if(shooting)fire();AI(dt);if(mode==='playing')missions(dt);
 if(time<captionUntil)sub.style.opacity=1;
 if(hurt===0)hp=Math.min(100,hp+dt*2.3);
 }else if(mode==='ending')movie(dt);
 SFX.update();updateFlags();illuminate();animateFX()
}
let previous=0,frames=0,fpsAt=0;
function loop(now){
 requestAnimationFrame(loop);
 let dt=Math.min(.09,(now-previous)*.001);previous=now;
 if(mode==='paused'||mode==='won'||mode==='failed')return;
 tick(dt);draw(mode==='playing'&&!ride);
 if(++frames&&now-fpsAt>600){$('fps').textContent=$('monitor').checked?Math.round(frames*1000/(now-fpsAt))+' FPS':'';frames=0;fpsAt=now}
}
build(0);for(let j=0;j<78;j++){time+=.08;cam.position.set(-2,1,1);animateFX()}
language();show('menu');$('play').disabled=false;requestAnimationFrame(loop);



