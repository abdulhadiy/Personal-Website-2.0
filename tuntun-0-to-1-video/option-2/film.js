const W = 1920, H = 1080, DURATION = 14.4, FPS = 60;
const canvas = document.querySelector('#film');
const ctx = canvas.getContext('2d', { alpha: false });
const ink = '#191a1d', muted = '#777980', violet = '#6554ed', green = '#24a77c';
const palettes = [
  ['#fbfbfa', '#efedff'], ['#faf9f7', '#f4e9db'], ['#fafafa', '#e9f4ef'],
  ['#f9f9fb', '#eeebff'], ['#fbfbfa', '#f0eefb'],
];
function clamp(x) { return Math.max(0, Math.min(1, x)); }
function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
function out(x) { x = clamp(x); return 1 - (1 - x) ** 3; }
function text(s, x, y, size, color = ink, weight = 600, align = 'center', spacing = -2) {
  ctx.font = `${weight} ${size}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
function enter(s, y, size, color, p, weight = 620) {
  const q = out(p); ctx.save(); ctx.globalAlpha *= q;
  ctx.filter = `blur(${(1-q)*9}px)`;
  ctx.translate(960, y + (1-q)*22); ctx.scale(.99 + .01*q, .99 + .01*q);
  text(s, 0, 0, size, color, weight, 'center', -size*.044); ctx.restore();
}
function bg(scene, t) {
  ctx.fillStyle = palettes[scene][0]; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(960, 680, 25, 960, 680, 760);
  g.addColorStop(0, palettes[scene][1] + 'aa'); g.addColorStop(1, palettes[scene][0] + '00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // A quiet grain-like field of tiny points gives each scene a sense of depth.
  ctx.fillStyle = 'rgba(60,53,115,.12)';
  for (let i=0;i<34;i++) { const x=(i*307+83)%W, y=(i*181+107)%H; const r=1+(i%3)*.4; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
}
function shadow(x,y,rx,ry,alpha=.14) {
  const g=ctx.createRadialGradient(x,y,4,x,y,rx); g.addColorStop(0,`rgba(52,43,120,${alpha})`); g.addColorStop(1,'rgba(52,43,120,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill();
}
function sphere(x,y,r,t,color=violet) {
  const bob=Math.sin(t*1.5)*8; y+=bob;
  ctx.save(); ctx.shadowColor='rgba(54,39,151,.2)'; ctx.shadowBlur=28; ctx.shadowOffsetY=18;
  const g=ctx.createRadialGradient(x-r*.35,y-r*.5,2,x,y,r*1.25);
  g.addColorStop(0,'#fff'); g.addColorStop(.32,color==='#ef9b57'?'#ffd5ad':'#d7d1ff'); g.addColorStop(.75,color); g.addColorStop(1,color==='#ef9b57'?'#c96e31':'#4939cb');
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill(); ctx.shadowColor='transparent';
  ctx.beginPath(); ctx.arc(x-r*.32,y-r*.36,r*.12,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.86)'; ctx.fill(); ctx.restore();
}
function slab(x,y,w,h,t,color='#b6adff') {
  const bob=Math.sin(t*1.1+x*.01)*5; y+=bob; ctx.save(); ctx.translate(x,y);
  ctx.shadowColor='rgba(35,29,92,.13)'; ctx.shadowBlur=24; ctx.shadowOffsetY=14;
  ctx.beginPath(); ctx.roundRect(-w/2,-h/2,w,h,24); const g=ctx.createLinearGradient(-w/2,-h/2,w/2,h/2); g.addColorStop(0,'#fff'); g.addColorStop(.55,color); g.addColorStop(1,'#9387ed'); ctx.fillStyle=g; ctx.fill(); ctx.shadowColor='transparent';
  ctx.beginPath(); ctx.ellipse(0,0,w*.26,h*.22,0,0,Math.PI*2); ctx.strokeStyle='rgba(255,255,255,.73)'; ctx.lineWidth=2; ctx.stroke(); ctx.restore();
}
function label(s,x,y,t,delay,color=violet) {
  const p=out((t-delay)/.36); if(!p)return; ctx.save();ctx.globalAlpha*=p;ctx.translate(x,y+Math.sin(t*1.7+delay)*4+(1-p)*12);ctx.rotate(Math.sin(t+delay)*.02);
  ctx.shadowColor='rgba(20,20,50,.08)';ctx.shadowBlur=16;ctx.shadowOffsetY=7;ctx.beginPath();ctx.roundRect(-87,-23,174,46,12);ctx.fillStyle='#fff';ctx.fill();ctx.shadowColor='transparent';
  ctx.beginPath();ctx.arc(-63,0,4,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();text(s,9,1,16,'#62636a',540,'center',-.2);ctx.restore();
}
function orbitalScene(t) {
  const p=out(t/.55), pulse=1+Math.sin(t*2)*.025;
  shadow(960,770,260,70,.1);
  ctx.save();ctx.globalAlpha*=p;ctx.translate(960,660);ctx.scale(pulse,pulse);
  // Two sculptural arches open toward a glowing starting point.
  ctx.lineWidth=56;ctx.lineCap='round';ctx.strokeStyle='#e4e0ff';ctx.beginPath();ctx.arc(0,0,194,Math.PI*1.13,Math.PI*1.87);ctx.stroke();
  ctx.lineWidth=30;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(0,0,153,Math.PI*1.14,Math.PI*1.86);ctx.stroke();
  ctx.restore();
  sphere(960,625,78,t);
  const x=960+Math.cos(t*1.2)*228,y=657+Math.sin(t*1.2)*95;
  ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle='#b6adff';ctx.fill();
  label('start small',692,654,t,.22); label('feel supported',1224,681,t,.6,green);
}
function confidenceScene(t) {
  shadow(960,791,330,87,.12);
  const drift=Math.sin(t*1.3)*7;
  // Warm-toned coins assemble into a small, reassuring first step.
  for(let i=0;i<4;i++){
    const p=out((t-.08-i*.16)/.42), x=788+i*112, y=753-i*22+drift;
    ctx.save();ctx.globalAlpha*=p;ctx.translate(x,y+(1-p)*45);ctx.rotate(-.09);
    ctx.shadowColor='rgba(104,65,24,.16)';ctx.shadowBlur=18;ctx.shadowOffsetY=11;
    ctx.beginPath();ctx.ellipse(0,0,68,31,0,0,Math.PI*2);ctx.fillStyle=i%2?'#e99554':'#f2ad73';ctx.fill();
    ctx.shadowColor='transparent';ctx.beginPath();ctx.ellipse(0,-10,68,31,0,0,Math.PI*2);
    const g=ctx.createLinearGradient(-60,-28,60,22);g.addColorStop(0,'#ffe2c8');g.addColorStop(.55,'#ef9b57');g.addColorStop(1,'#d77b3c');ctx.fillStyle=g;ctx.fill();
    ctx.beginPath();ctx.ellipse(0,-10,46,18,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.66)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  sphere(1210,667,55,t,'#ef9b57');
  label('confidence',743,598,t,.18,'#df8747');label('one step at a time',1198,820,t,.55,'#df8747');
}
function guidanceScene(t) {
  shadow(960,795,340,85,.1);
  // Three separate stones revolve into a calm triangular constellation.
  const nodes=[[-190,18], [190,18], [0,-142]];
  nodes.forEach(([dx,dy],i)=>{
    const p=out((t-.05-i*.16)/.45), angle=t*.18+i*2.094;
    const x=960+dx+Math.sin(angle)*10,y=675+dy+Math.cos(angle)*8;
    ctx.save();ctx.globalAlpha*=p;ctx.translate(x,y+(1-p)*55);ctx.rotate((i-1)*.06+Math.sin(t+i)*.018);
    ctx.shadowColor='rgba(37,31,98,.13)';ctx.shadowBlur=25;ctx.shadowOffsetY=15;
    ctx.beginPath();ctx.ellipse(0,0,88,63,0,0,Math.PI*2);const g=ctx.createLinearGradient(-80,-50,80,50);g.addColorStop(0,'#fff');g.addColorStop(.5,i===1?'#b4e7d4':'#d7d2ff');g.addColorStop(1,i===1?'#74c9a8':'#9387ed');ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';
    ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  });
  label('learn',750,770,t,.2);label('understand',1175,770,t,.42,green);label('choose',960,485,t,.64);
  const glint=960+Math.sin(t*1.8)*22; sphere(glint,682,23,t);
}
function journeyScene(t) {
  shadow(960,805,370,92,.12);
  // Forms travel from left to right and resolve into one finished coin.
  const x0=650, spacing=155;
  for(let i=0;i<4;i++){
    const p=out((t-.05-i*.12)/.42), x=x0+i*spacing+Math.sin(t*1.2+i)*5, y=720-i*54;
    ctx.save();ctx.globalAlpha*=p;ctx.translate(x,y+(1-p)*35);ctx.rotate(Math.sin(t+i)*.015);
    ctx.shadowColor='rgba(35,29,92,.11)';ctx.shadowBlur=22;ctx.shadowOffsetY=14;
    ctx.beginPath();ctx.roundRect(-54,-42,108,84,22);const g=ctx.createLinearGradient(-55,-42,55,42);g.addColorStop(0,'#fff');g.addColorStop(1,i===3?'#9387ed':'#c9c3fa');ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';ctx.restore();
  }
  // The connecting ribbon glides beneath the forms, ending in a settled coin.
  ctx.beginPath();ctx.moveTo(650,790);ctx.bezierCurveTo(850,870,1080,560,1260,590);ctx.strokeStyle='rgba(101,84,237,.23)';ctx.lineWidth=4;ctx.stroke();
  const q=(t*.31)%1, bx=650+610*q, by=790-210*Math.sin(q*Math.PI);
  sphere(bx,by,26,t);
  label('intent',677,590,t,.12);label('first transaction',1235,755,t,.45,green);
}
function closeScene(t) {
  const p=out(t/.6); shadow(960,778,320,92,.1);
  // A final gathered emblem replaces the sequence of separate forms.
  ctx.save();ctx.globalAlpha*=p;ctx.translate(960,646+Math.sin(t*1.3)*5);
  ctx.shadowColor='rgba(46,36,130,.16)';ctx.shadowBlur=28;ctx.shadowOffsetY=15;
  ctx.beginPath();ctx.arc(0,0,88,0,Math.PI*2);const g=ctx.createRadialGradient(-32,-40,4,0,0,95);g.addColorStop(0,'#fff');g.addColorStop(.4,'#d8d3ff');g.addColorStop(1,violet);ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';
  ctx.beginPath();ctx.arc(0,0,57,0,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-22,4);ctx.lineTo(-4,21);ctx.lineTo(31,-20);ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
  const metrics=[['431K+','DOWNLOADS'],['300K+','USERS ACQUIRED'],['IDR 3T+','TRANSACTION VALUE']];
  metrics.forEach(([n,l],i)=>{const q=out((t-.7-i*.15)/.48),x=600+i*320;ctx.save();ctx.globalAlpha*=q;text(n,x,859,29,i===1?violet:ink,640,'center',-1);text(l,x,895,11,muted,620,'center',1);ctx.restore();});
  const q=out((t-.52)/.46);ctx.save();ctx.globalAlpha*=q;text('Impact figures as reported in the portfolio case study.',960,949,13,'#898a90',440,'center',0);ctx.restore();
}
function title(i,t) {
  if(i===0){enter('Your first investment',184,78,ink,t/.48);enter('should feel clear.',274,78,ink,(t-.13)/.53);enter('A more guided way to begin.',361,24,muted,(t-.32)/.45,470);}
  if(i===1){enter('Confidence',189,101,'#d77b3c',t/.45);enter('starts with a first step.',279,54,ink,(t-.15)/.5,570);}
  if(i===2){enter('Learn what matters.',179,76,ink,t/.45);enter('Make sense of your options.',269,48,violet,(t-.14)/.5,570);}
  if(i===3){enter('From intent',184,81,ink,t/.44);enter('to a first transaction.',276,73,ink,(t-.14)/.5);enter('One connected investing journey.',361,24,muted,(t-.32)/.45,470);}
  if(i===4){enter('Tuntun',143,96,ink,(t-.03)/.45);enter('0 → 1',240,65,violet,(t-.16)/.45);enter('A first investing journey, designed with guidance.',320,23,muted,(t-.3)/.46,470);}
}
const scenes=[orbitalScene,confidenceScene,guidanceScene,journeyScene,closeScene];
function renderAt(seconds) {
  const t=Math.max(0,Math.min(DURATION,seconds)), span=DURATION/5, i=Math.min(4,Math.floor(t/span)), local=t-i*span;
  bg(i,t);
  // Each beat has its own object, palette and layout; short overlaps bridge the scene cuts.
  const incoming=i>0?smooth(local/.22):1, outgoing=i<4?1-smooth((local-(span-.24))/.24):1;
  ctx.save();ctx.globalAlpha*=incoming*outgoing;scenes[i](local);title(i,local);ctx.restore();
  if(i<4&&local>span-.24){const p=smooth((local-(span-.24))/.24);ctx.save();ctx.globalAlpha*=p;scenes[i+1](local-(span-.24));title(i+1,local-(span-.24));ctx.restore();}
}
window.renderAt=renderAt;window.filmMeta={width:W,height:H,duration:DURATION,fps:FPS};renderAt(0);
