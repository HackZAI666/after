let english=true,spoken=null,caption='';
try{english=localStorage.getItem('afterRain.lang')!=='zh'}catch{}
const lines=['北岸联络处　 /　 通往议院的路上只剩你了。','议院的钟声已经停了。到屋顶升起我们的旗帜。','北岸联络处　 /　 看见了。灰港，欢迎回家。'];
const words={
 [lines[0]]:'North Bank  /  You’re the last one on the road to Parliament.',
 [lines[1]]:'The bells have fallen silent. Raise our flag on the roof.',
 [lines[2]]:'North Bank  /  We see the flag. Welcome home, Greyhaven.',
 '已返回检查点':'Checkpoint restored','点击画面锁定鼠标':'Click to capture the mouse','空间不足，移动车辆后再下车':'Move the vehicle to make room to exit.',
 '已抵达检查点　 /　 补给已恢复':'Checkpoint reached  /  Resupplied','转运站留有车辆。靠近后按 E 驾驶。':'Vehicles at the depot. Press E nearby to drive.',
 '穿过电报街，抵达路口':'Cross Telegraph Street','沿街向北，前往转运站':'Head north to the depot','右转，进入北岸大道':'Turn right onto North Bank Avenue','突破封锁，向议院推进':'Break through to Parliament','抵达议院正门':'Reach the main entrance',
 '穿过前厅，登上主阶梯':'Cross the foyer and climb the stairs','通过上层回廊':'Cross the upper gallery','进入议事厅':'Enter the chamber','肃清守军，夺回议坛':'Secure the chamber and reach the dais',
 'E　下车　　V　视角':'E  Exit    V  Camera','　　左键　开火':'    LMB  Fire','E　驾驶':'E  Drive ','履带战车':'Tank','巡道车':'Patrol car','更换弹鼓':'Reloading','肃清议事厅　 /　 剩余 ':'Clear the chamber  /  Remaining  ','E　前往屋顶升旗':'E  Head to the rooftop',
 '01　 灰港街区':'01  Greyhaven','02　 北岸议院':'02  North Bank Parliament'
};
const tr=s=>english?(words[s]??s):s;
function radio(s){
 let n=lines.indexOf(s);if(n<0)return;
 spoken?.pause();spoken=new Audio('ru'+n+'.wav');spoken.volume=$('volume').value/100;spoken.play().catch(()=>{})
}
function language(){
 if(typeof touchPanel!=='undefined')updateTouchLabels();$('aimLabel').textContent=english?'Show mobile aim button':'显示手机开镜按钮';document.documentElement.lang=english?'en':'zh-CN';document.title=english?'After Rain':'余烬 · AFTER RAIN';
 $('language').value=english?'en':'zh';
 let items=['North Bank Campaign  /  1948','Options & Controls','Restart campaign','Options & Controls','Graphics','Mouse sensitivity','Camera shake','Motion blur','FPS counter','Effects','Ambience','Engine','Ear ringing','Low','Medium','High','Ultra','Back'];
 let selectors=['#eyebrow','#options','#restart','#settings h2','#settings label:not(.lang)','#quality option','#back'];
 selectors.flatMap(s=>[...document.querySelectorAll(s)]).forEach((o,i)=>{o.dataset.zh??=o.firstChild.nodeValue;o.firstChild.nodeValue=english?items[i]:o.dataset.zh});
 let p=document.querySelector('#settings p');p.dataset.zh??=p.innerHTML;p.innerHTML=english?'WASD Move / Drive · Shift Sprint · Space Jump · Ctrl Crouch<br>LMB Fire · RMB Aim · R Reload · Esc Pause<br>E Interact / Enter / Exit · V Camera · LMB Tank fire':p.dataset.zh;
 $('chapter').textContent=tr(level?'02　 北岸议院':'01　 灰港街区');sub.textContent=tr(caption)
}
$('language').onchange=()=>{
 english=$('language').value==='en';try{localStorage.setItem('afterRain.lang',english?'en':'zh')}catch{}
 language();show(mode);$('options').click()
};
$('volume').addEventListener('input',()=>{if(spoken)spoken.volume=$('volume').value/100});


