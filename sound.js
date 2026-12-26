// All sounds synthesized locally. Stereo panners, distance falloff and two impulse responses.
const SFX=(()=>{
 let ctx,noise,master,bus={},reverb,irs=[],eng,engineGain,wind,last=0,interior=-1;
 function buffer(sec,decay=0){
 let b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*sec),ctx.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=rand(-1,1)*Math.pow(1-i/a.length,decay);
 return b
 }
 function start(){
 if(ctx){ctx.resume();return}
 ctx=new AudioContext();master=ctx.createDynamicsCompressor();master.threshold.value=-15;master.connect(ctx.destination);
 for(let id of ['volume','ambient','motor']){let g=bus[id]=ctx.createGain();g.connect(master);$(id).oninput=()=>g.gain.setTargetAtTime($(id).value*.009,ctx.currentTime,.02);$(id).oninput()}
 noise=buffer(3);irs=[buffer(.65,4),buffer(2.68,3)];reverb=ctx.createConvolver();let send=ctx.createGain();send.gain.value=.23;reverb.connect(send).connect(master);bus.volume.connect(reverb);
 wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;let filter=ctx.createBiquadFilter();filter.frequency.value=509;
 let gain=ctx.createGain();gain.gain.value=.23;wind.connect(filter).connect(gain).connect(bus.ambient);wind.start();
 eng=ctx.createOscillator();eng.type='sawtooth';engineGain=ctx.createGain();engineGain.gain.value=0;let lp=ctx.createBiquadFilter();lp.frequency.value=189;eng.connect(lp).connect(engineGain).connect(bus.motor);eng.start();ctx.resume()
 }
 function sound(kind,hz,end,duration,amp,p=null,delay=0,path='volume'){
 if(!ctx)return;
 let t=ctx.currentTime+delay,src,filt,g=ctx.createGain(),out=bus[path],dest=out;
 if(p){
 let d=p.clone().sub(cam.position),len=d.length();amp*=1/(1+.098*len);
 dest=ctx.createStereoPanner();dest.pan.value=clamp(d.normalize().dot(V(1,0,0).applyQuaternion(cam.quaternion)),-1,1);dest.connect(out)
 }
 g.connect(dest);let variance=rand(.91,1.08);
 if(kind==='noise'||kind==='band'){src=ctx.createBufferSource();src.buffer=noise;filt=ctx.createBiquadFilter();filt.type=kind==='band'?'bandpass':'lowpass';filt.frequency.setValueAtTime(hz*variance,t);filt.frequency.exponentialRampToValueAtTime(end,t+duration);src.connect(filt).connect(g);src.start(t,rand(0,.61))}
 else{src=ctx.createOscillator();src.type=kind;src.frequency.setValueAtTime(hz*variance,t);src.frequency.exponentialRampToValueAtTime(end,t+duration);src.connect(g);src.start(t)}
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(amp,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration);src.stop(t+duration+.01)
 }
 function click(delay=0){sound('band',4100,1340,.132,.64,null,delay);sound('square',342,118,.074,.094,null,delay+.035)}
 return {start,pause(){ctx?.suspend()},get state(){return ctx?.state},
 update(){
 if(!ctx)return;if(level!==interior){interior=level;reverb.buffer=irs[level];wind.playbackRate.value=level?.18:.84}
 engineGain.gain.setTargetAtTime(ride?.34:0,ctx.currentTime,.058);eng.frequency.setTargetAtTime(ride?38+Math.abs(ride.speed)*6.4:37,ctx.currentTime,.071);
 if(last<time){last=time+rand(.54,1.8);let p=cam.position.clone().add(V(rand(-7,7),0,-3));
 sound('sine',1161,1650,.18,.081,p,0,'ambient');sound('band',121,76,2.1,.53,p,0,'ambient')}
 },
 click,shot(p){sound('noise',10900,375,.263,1.43,p);sound('sine',168,40,.31,.94,p);sound('noise',818,76,.73,1.64,p,.018);sound('band',5300,2564,.11,.56,p,.077)},
 load(){click();click(.39);sound('band',664,2314,.39,.5,null,.73);click(1.18);click(1.45)},
 step(wet){sound('noise',level?1480:wet?3700:890,165,.224,.63);sound('sine',103,46,.12,.216);if(wet)sound('band',4340,1268,.26,.43,null,.067)},
 impact(k,p){sound('noise',2467,268,.24,.84,p);if(['glass','metal','water'].includes(k))for(let i=0;i<4;i++)sound('sine',rand(1100,5100),rand(790,2790),.29,.081,p,i*.049)},
 boom(p){sound('noise',8800,154,.59,4,p);sound('sine',121,23,1.63,3.32,p);sound('noise',539,55,2.37,6,p,.067);sound('band',1312,288,1.78,1.3,p,.19);if($('ring').checked&&p.distanceTo(cam.position)<17)sound('sine',3155,3000,2.1,.056,null,.19)},
 flag(){sound('noise',2372,230,1.56,.72);sound('sine',88,32,1.83,.49);click(.21)}
 }
})();
