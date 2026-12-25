import json
L={'wide':dict(W=1200,H=675,office=[36,36,590,470],cloud=[700,36,464,470],wall=[640,36,24,470],db=[180,290],gw=[460,290],rep=[932,290],cap=[600,592],cw=1100,cs=36,anchor='middle',wallText=None),
   'tall':dict(W=720,H=960,cloud=[30,30,660,330],office=[30,420,660,340],wall=[30,378,660,24],rep=[360,205],gw=[500,590],db=[215,590],cap=[360,862],cw=640,cs=40,anchor='middle',wallText=None)}
T='''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sans;src:url(sans.woff2);font-weight:400 700}@font-face{font-family:Head;src:url(head.woff2);font-weight:200 800}
*{margin:0;box-sizing:border-box}body{background:#10272c}#root{position:relative;width:%(W)dpx;height:%(H)dpx;overflow:hidden;background:#10272c;font-family:Sans;color:#fff}
svg{position:absolute;inset:0}text{font-family:Sans;font-size:28px;font-weight:600}.zone{font-family:Head;font-size:32px;font-weight:600}
.cap{position:absolute;left:50%%;width:%(cw)dpx;margin-left:-%(half)dpx;top:%(ct)dpx;text-align:center;font-size:%(cs)dpx;line-height:1.25;font-weight:600;opacity:0}.cap b{color:#ffbe3d}
</style><script src="gsap.min.js"></script></head><body><div id="root" data-composition-id="root" data-start="0" data-duration="15" data-width="%(W)d" data-height="%(H)d" data-fps="30">
<svg id="art" viewBox="0 0 %(W)d %(H)d" width="%(W)d" height="%(H)d"></svg>
<div class="cap" id="c0"><b>First:</b> the gateway opens the line, from inside your office.</div>
<div class="cap" id="c1"><b>1.</b> Power BI sends a query. The login in it is encrypted.</div>
<div class="cap" id="c2"><b>2.</b> The gateway runs it on your database.</div>
<div class="cap" id="c3"><b>3.</b> The results travel back to the cloud.</div>
<div class="cap" id="c4"><b>4.</b> Import mode keeps a copy there. DirectQuery does not.</div>
</div><script>
const L=%(json)s,NS='http://www.w3.org/2000/svg',art=document.getElementById('art');
const add=(h,p=art)=>{const t=document.createElementNS(NS,'g');t.innerHTML=h;p.append(t);return t};
const box=(b,f,s)=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="22" fill="${f}" stroke="${s}" stroke-width="2"/>`;
add(box(L.office,'#17363d','#2c5a63'));add(box(L.cloud,'#1b4a53','#3fa3aa'));
add(`<text class="zone" x="${L.office[0]+28}" y="${L.office[1]+50}" fill="#fff">Your office</text><text class="zone" x="${L.cloud[0]+28}" y="${L.cloud[1]+50}" fill="#fff">Microsoft cloud</text>`);
const w=L.wall;let bricks='';const v=w[3]>w[2],n=Math.floor((v?w[3]:w[2])/34);for(let i=0;i<n;i++)bricks+=`<rect x="${v?w[0]:w[0]+i*34+2}" y="${v?w[1]+i*34+2:w[1]}" width="${v?w[2]:30}" height="${v?30:w[3]}" rx="4" fill="#d9774f"/>`;
add(bricks);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const door=v?[w[0]+w[2]/2,L.gw[1]]:[lerp(L.gw,L.rep,(w[1]+12-L.gw[1])/(L.rep[1]-L.gw[1]))[0],w[1]+12];
add(`<rect x="${door[0]-(v?14:34)}" y="${door[1]-(v?34:14)}" width="${v?28:68}" height="${v?68:28}" fill="#17363d"/>`);
const line=(a,b,id,c,d='')=>add(`<line id="${id}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="7" stroke-linecap="round" ${d}/>`);
const len=Math.hypot(L.gw[0]-L.rep[0],L.gw[1]-L.rep[1]);
line(L.db,L.gw,'inner','#5f8f94');line(L.gw,L.rep,'outer','#ffbe3d',`stroke-dasharray="${len}" stroke-dashoffset="${len}"`);
const mk=(id,at,h)=>{const g=add(h);g.id=id;g.setAttribute('transform',`translate(${at[0]} ${at[1]})`);return g};
mk('db',L.db,`<g><path d="M-70 -62v124c0 18 31 32 70 32s70 -14 70 -32v-124z" fill="#3fa3aa"/><ellipse cy="-62" rx="70" ry="28" fill="#7dc1c4"/><path d="M-70 -20c0 18 31 32 70 32s70 -14 70 -32M-70 22c0 18 31 32 70 32s70 -14 70 -32" fill="none" stroke="#17363d" stroke-width="5"/></g><text y="136" text-anchor="middle" fill="#fff">Database</text>`);
mk('gw',L.gw,`<rect x="-78" y="-72" width="156" height="144" rx="18" fill="#ffbe3d"/><path d="M-46 -8h78M12 -30l22 22l-22 22M46 34h-78M-12 12l-22 22l22 22" fill="none" stroke="#10272c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle id="lamp" cx="54" cy="-50" r="9" fill="#10272c"/><text y="136" text-anchor="middle" fill="#fff">Gateway</text>`);
mk('rep',L.rep,`<rect x="-150" y="-96" width="300" height="192" rx="16" fill="#f7fbfb"/><text x="-126" y="-56" fill="#10272c">Report</text>`+[0,1,2,3].map(i=>`<rect class="bar" x="${-122+i*64}" y="${70-[60,92,74,112][i]}" width="46" height="${[60,92,74,112][i]}" rx="6" fill="${i==3?'#ffbe3d':'#146b75'}"/>`).join('')+`<g id="copy" transform="translate(150 96)"><path d="M-34 -28v44c0 9 15 16 34 16s34 -7 34 -16v-44z" fill="#3fa3aa" stroke="#1b4a53" stroke-width="5"/><ellipse cy="-28" rx="34" ry="13" fill="#7dc1c4" stroke="#1b4a53" stroke-width="5"/></g>`);
const letter=`<rect x="-40" y="-27" width="80" height="54" rx="9" fill="#fff"/><path d="M-40 -20L0 8L40 -20" fill="none" stroke="#146b75" stroke-width="6"/><circle cx="34" cy="24" r="19" fill="#ffbe3d"/><rect x="25" y="20" width="18" height="14" rx="3" fill="#10272c"/><path d="M28 21v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#10272c" stroke-width="4"/>`;
const rows=`<rect x="-44" y="-32" width="88" height="64" rx="9" fill="#fff"/><rect x="-44" y="-32" width="88" height="18" rx="7" fill="#146b75"/><path d="M-32 0h64M-32 17h64" stroke="#7dc1c4" stroke-width="7" stroke-linecap="round"/>`;
const pk=(id,h)=>{const g=add(`<g>${h}</g>`);g.id=id;g.style.opacity=0;return g};
pk('letter',letter);pk('rows',rows);
const near=(a,b,d)=>lerp(a,b,d/Math.hypot(a[0]-b[0],a[1]-b[1]));
const R=near(L.rep,L.gw,v?200:150),G1=near(L.gw,L.rep,v?120:125),G2=near(L.gw,L.db,120),D=near(L.db,L.gw,110);
const tl=gsap.timeline({paused:true});
const cap=(id,a,b)=>{tl.fromTo('#'+id,{opacity:0,y:14},{opacity:1,y:0,duration:.35,ease:'power2.out'},a);tl.to('#'+id,{opacity:0,duration:.25},b)};
cap('c0',.2,2.5);cap('c1',2.8,5.3);cap('c2',5.6,7.9);cap('c3',8.2,11);cap('c4',11.3,14.6);
gsap.set('.bar',{scaleY:.12,transformOrigin:'50%% 100%%'});gsap.set('#copy',{scale:0,transformOrigin:'50%% 50%%'});
tl.to('#outer',{strokeDashoffset:0,duration:1.4,ease:'power2.inOut'},.6);tl.to('#lamp',{fill:'#2fd08a',duration:.2},1.9);
const go=(id,a,b,t,d)=>{tl.fromTo(id,{x:a[0],y:a[1]},{x:b[0],y:b[1],duration:d,ease:'power1.inOut',immediateRender:false},t);};
const show=(id,t)=>tl.fromTo(id,{opacity:0},{opacity:1,duration:.2,immediateRender:false},t),hide=(id,t)=>tl.to(id,{opacity:0,duration:.2},t);
show('#letter',3.1);go('#letter',R,G1,3.1,1.8);hide('#letter',5);
show('#letter',5.8);go('#letter',G2,D,5.8,1);hide('#letter',6.9);
tl.to('#db > g',{scale:1.09,duration:.25,yoyo:true,repeat:1,transformOrigin:'50%% 50%%'},7);
show('#rows',8.3);go('#rows',D,G2,8.3,.8);hide('#rows',9.1);show('#rows',9.35);go('#rows',G1,R,9.35,1.4);hide('#rows',10.7);
tl.to('.bar',{scaleY:1,duration:.7,stagger:.08,ease:'back.out(1.6)'},10.8);
tl.to('#copy',{scale:1,duration:.5,ease:'back.out(2)'},11.6);
tl.to('#art',{opacity:1,duration:.1},14.9);
window.__timelines=window.__timelines||{};window.__timelines.root=tl;
</script></body></html>'''
for k,c in L.items(): open(f'{k}/index.html','w').write(T%dict(c,half=c['cw']//2,ct=c['cap'][1]-c['cs'],json=json.dumps(c)))
