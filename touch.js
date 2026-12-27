// Touch controls share the existing movement, weapon and interaction state.
const touchMode=matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const touchAxis={x:0,y:0};let touchPanel,stickId=null,lookId=null,lookX=0,lookY=0;
const held=new Map();
function resetTouch(){
 touchAxis.x=touchAxis.y=0;stickId=lookId=null;
 if($('knob'))$('knob').style.transform='';
 for(let [id,fn] of held)fn(false);held.clear();
 touchPanel?.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));
}
function updateTouchUI(){
 if(!touchPanel)return;
 touchPanel.hidden=!touchMode||mode!=='playing';const scope=touchPanel.querySelector('.ads');if(scope)scope.hidden=!showAim.checked;
 if(touchPanel.hidden)resetTouch();
}
function initTouch(){
 if(!touchMode)return;
 document.body.classList.add('touch');
 touchPanel=document.createElement('div');touchPanel.id='touchUI';touchPanel.hidden=true;
 touchPanel.innerHTML='<div id="lookPad" style="position:absolute;inset:0;pointer-events:auto;touch-action:none"></div><div id="stick"><div id="knob"></div></div>';
 document.body.append(touchPanel);
 const pad=$('lookPad'),stick=$('stick'),knob=$('knob');
 pad.onpointerdown=e=>{if(lookId!==null)return;lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;pad.setPointerCapture(e.pointerId);e.preventDefault()};
 pad.onpointermove=e=>{if(e.pointerId!==lookId||mode!=='playing')return;
 let k=.0062*(+$('sens').value/75)*(1-.39*ads)*(shooting?.62:1),x=(e.clientX-lookX)*k,y=(e.clientY-lookY)*k;
 yaw-=x;pitch=clamp(pitch-y,-1.36,1.32);swayX=clamp(swayX+x,-.22,.22);swayY=clamp(swayY+y,-.22,.22);
 lookX=e.clientX;lookY=e.clientY};
 pad.onlostpointercapture=e=>{if(e.pointerId===lookId)lookId=null};
 function stickMove(e){
 let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=b.width*.33,d=Math.hypot(x,y);
 let scale=d>r?r/d:1;touchAxis.x=x*scale/r;touchAxis.y=-y*scale/r;
 knob.style.transform='translate('+x*scale+'px,'+y*scale+'px)';
 keys.ShiftRight=touchAxis.y>.91;
 }
 stick.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);e.preventDefault()};
 stick.onpointermove=e=>{if(e.pointerId===stickId)stickMove(e)};
 stick.onlostpointercapture=e=>{if(e.pointerId===stickId){stickId=null;touchAxis.x=touchAxis.y=0;keys.ShiftRight=false;knob.style.transform=''}};
 function button(cls,en,zh,fn,continuous=false){
 let b=document.createElement('button');b.className=cls;b.type='button';b.dataset.en=en;b.dataset.zh=zh;b.textContent=english?en:zh;b.setAttribute('aria-label',b.textContent);touchPanel.append(b);
 b.onpointerdown=e=>{
 e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);b.classList.add('active');
 if(continuous){held.set(e.pointerId,fn);fn(true)}else fn(true)
 };
 b.onlostpointercapture=e=>{b.classList.remove('active');if(continuous){held.delete(e.pointerId);fn(false)}};
 }
 button('fire','Hip fire','腰射',v=>{shooting=v;if(v)fire()},true);
 const fireButton=touchPanel.querySelector('.fire');let fx=0,fy=0;
 fireButton.addEventListener('pointerdown',e=>{fx=e.clientX;fy=e.clientY});
 fireButton.addEventListener('pointermove',e=>{
 if(!held.has(e.pointerId)||mode!=='playing')return;
 let k=.0062*.62*(+$('sens').value/75)*(1-.39*ads),x=(e.clientX-fx)*k,y=(e.clientY-fy)*k;
 yaw-=x;pitch=clamp(pitch-y,-1.36,1.32);swayX=clamp(swayX+x,-.22,.22);swayY=clamp(swayY+y,-.22,.22);
 fx=e.clientX;fy=e.clientY
 });
 button('quick','Quick fire','一键开火',()=>fire());
 button('ads','Aim','瞄准',v=>aim=v,true);
 touchPanel.querySelector('.ads').hidden=!$('showAim').checked;
 button('jump','Jump','跳跃',()=>{if(grounded&&!ride){velocity.y=5.4;grounded=false}});
 button('reload','Reload','换弹',()=>reload());
 button('crouch','Crouch','下蹲',v=>keys.ControlLeft=v,true);
 button('run','Run','奔跑',v=>keys.ShiftLeft=v,true);
 button('use','Use','互动',()=>interact());
 button('view','View','视角',()=>{if(ride)third=!third});
 button('pause','Ⅱ','Ⅱ',()=>show('paused'));
 updateTouchUI();
}
function updateTouchLabels(){
 touchPanel?.querySelectorAll('button').forEach(b=>{b.textContent=english?b.dataset.en:b.dataset.zh;b.setAttribute('aria-label',b.textContent)});
}
addEventListener('blur',()=>{if(touchMode)resetTouch()});
addEventListener('visibilitychange',()=>{if(document.hidden&&touchMode)resetTouch()});




