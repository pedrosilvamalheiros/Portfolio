'use strict';
// WhatsApp da loja, só números (55 + DDD + número). Vazio = modo demonstração.
const ZAP='';
const TAXA=8,BORDA=10,TAM={M:['Média',-12,6],G:['Grande',0,8],F:['Família',16,12]};
// Cobertura de cada sabor: [ingrediente, quantidade por metade]
const COB={
  cal:[['cal',9],['ceb',7],['azt',5]],mar:[['muz',6],['tom',6],['man',6]],
  por:[['pre',6],['ovo',4],['pim',4],['ceb',5],['azt',4]],fra:[['fra',13],['cat',7]],
  qua:[['muz',6],['gor',6],['cat',5]],ruc:[['muz',4],['tse',6],['ruc',8]],
  cog:[['cog',8],['alh',8],['sal',9]],muc:[['muz',9],['azt',5],['sal',9]],
  ban:[['ban',11],['can',18]],cho:[['mor',9]]};
// Raio da sombra de cada ingrediente; os miúdos ficam sem
const SOMBRA={cal:19,muz:17,tom:20,man:11,pre:17,ovo:18,fra:12,cat:17,gor:15,ruc:13,tse:15,cog:16,ban:18,mor:17};
const MOLHO={cho:'#6b3217',ban:'#e9a63c'};
const $=i=>document.getElementById(i),todos=q=>document.querySelectorAll(q),NS='http://www.w3.org/2000/svg';
const reais=v=>'R$\u00a0'+(v%1?v.toFixed(2).replace('.',','):v);
const svg=(pai,tag,at)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);pai.append(n);return n};
// Quem pede menos movimento no sistema vê tudo pronto e parado
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mexe=(el,quadros,op)=>calmo?null:el.animate(quadros,{fill:'backwards',easing:'ease-out',...op});
const MOLA='cubic-bezier(.3,1.5,.5,1)';

// O cardápio do HTML é a única fonte de nomes e preços
const SAB={};
todos('[data-id]').forEach(li=>SAB[li.dataset.id]={nome:li.querySelector('h3').textContent,p:+li.dataset.p,li});
const IDS=Object.keys(SAB);

const est={e:'cal',d:'mar',t:'G',b:false,itens:[],modo:'entrega',end:'',obs:''};
try{ // recupera o pedido se a página recarregar, aceitando só valores válidos
  const s=JSON.parse(sessionStorage.getItem('dona-metade'))||{},sabor=i=>Object.hasOwn(SAB,i);
  if(sabor(s.e))est.e=s.e;
  if(sabor(s.d))est.d=s.d;
  if(Object.hasOwn(TAM,s.t))est.t=s.t;
  est.b=s.b===true;
  if(s.modo==='retirada')est.modo=s.modo;
  est.end=String(s.end||'').slice(0,140);est.obs=String(s.obs||'').slice(0,200);
  if(Array.isArray(s.itens))est.itens=s.itens.filter(i=>i&&typeof i.nome==='string'&&i.p>0&&i.q>=1)
    .map(i=>({nome:i.nome,p:+i.p,q:Math.min(20,Math.trunc(i.q)),...(sabor(i.e)&&sabor(i.d)?{e:i.e,d:i.d}:{})}));
}catch{}
const salva=()=>{try{sessionStorage.setItem('dona-metade',JSON.stringify(est))}catch{}};

/* ---------- Desenho da pizza ---------- */
// Sorteio com semente: a mesma pizza sai sempre igual
const sorte=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const arco=(R,dir)=>`M0-${R}A${R} ${R} 0 0 ${dir?1:0} 0 ${R}z`;
let CASCA='';
for(let i=0;i<=72;i++){const a=i/36*Math.PI,R=183+Math.sin(a*4)*2+Math.sin(a*7+1)*1.5;CASCA+=(i?'L':'M')+(Math.cos(a)*R).toFixed(1)+' '+(Math.sin(a)*R).toFixed(1)}
CASCA+='z';

// Recheio de uma metade. Devolve a base derretida e os ingredientes.
function metade(pai,id,dir,anima){
  while(pai.childNodes.length>1)pai.firstChild.remove();
  const velha=pai.firstChild,nova=svg(pai,'g',{}),base=svg(nova,'g',{}),cob=svg(nova,'g',{}),s=dir?1:-1;
  const r=sorte([...id].reduce((a,c)=>a*31+c.charCodeAt(0),dir?7:3)%99991+1);
  svg(base,'path',{d:arco(163,dir),fill:MOLHO[id]||'#c9301c'});
  svg(base,'path',{d:arco(155,dir),fill:id==='cho'?'url(#g-choco)':'url(#g-queijo)'});
  const pos=(folga,R)=>{const a=(r()-.5)*Math.PI,q=Math.sqrt(r())*R;return[s*Math.max(folga,Math.cos(a)*q),Math.sin(a)*q]};
  for(let i=0;i<15;i++){const[x,y]=pos(14,140);svg(base,'ellipse',{cx:x,cy:y,rx:5+r()*8,ry:4+r()*5,fill:id==='cho'?'#7a452b':i%3?'#eda63a':'#fff0b8',opacity:.55})}
  const postos=[],usos=[];
  for(const[ing,qtd]of COB[id])for(let i=0;i<qtd;i++){
    // entre vários pontos, fica com o mais distante dos já usados
    let melhor,dist=-1;
    for(let k=0;k<24;k++){const p=pos(24,134),m=Math.min(999,...postos.map(o=>Math.hypot(o[0]-p[0],o[1]-p[1])));if(m>dist)dist=m,melhor=p}
    postos.push(melhor);
    const g=svg(cob,'g',{transform:`translate(${melhor.map(v=>v.toFixed(1))})`}),u=svg(g,'g',{});
    if(SOMBRA[ing])svg(u,'circle',{cx:2,cy:4,r:SOMBRA[ing],fill:'#6b2d10',opacity:.28});
    svg(u,'use',{href:'#i-'+ing,transform:`rotate(${r()*360|0})`});
    usos.push(u);
  }
  if(anima&&!calmo){
    mexe(base,[{opacity:0},{opacity:1}],{duration:260});
    usos.forEach((u,n)=>mexe(u,[{transform:'translate(0,-130px) scale(2)',opacity:0},{transform:'scale(1)',opacity:1,offset:.6},{transform:'scale(1.16,.86)',offset:.75},{transform:'scale(1)'}],{duration:480,delay:anima+n*16}));
    if(velha)setTimeout(()=>velha.remove(),300);
  }else velha?.remove();
  return{base,usos};
}

// Pizza inteira: fios de queijo por baixo e duas metades que podem se afastar
let nClip=0;
function pizza(alvo,e,d){
  alvo.replaceChildren();
  const r=sorte(42),fios=svg(alvo,'g',{fill:'none',stroke:'#ffe291','stroke-linecap':'round'});
  for(let i=0;i<13;i++){const y=-138+i*23+r()*8;svg(fios,'path',{d:`M-84 ${y}Q0 ${y+6+r()*14} 84 ${y+r()*8-4}`,'stroke-width':2+r()*6})}
  return[[e,0],[d,1]].map(([id,dir])=>{
    const lado=svg(alvo,'g',{class:'lado '+(dir?'dir':'esq'),'data-lado':dir?'d':'e'}),c='c'+ ++nClip;
    svg(svg(lado,'clipPath',{id:c}),'path',{d:dir?'M-.7-200h201v400h-201z':'M0-200h-200v400H0z'});
    const m=svg(lado,'g',{'clip-path':`url(#${c})`});
    svg(m,'path',{d:CASCA,fill:'url(#g-borda)'});
    for(let i=0;i<11;i++){const a=r()*6.3;svg(m,'ellipse',{cx:Math.cos(a)*179,cy:Math.sin(a)*179,rx:4+r()*9,ry:4,fill:'#7a3d14',opacity:.5,transform:`rotate(${a*57.3+90} ${Math.cos(a)*179} ${Math.sin(a)*179})`})}
    const f=svg(m,'g',{});metade(f,id,dir);return f;
  });
}
const quadro=()=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','-200 -200 400 400');s.setAttribute('class','pizza');s.setAttribute('aria-hidden','true');return s};

const P=$('P'),[fe,fd]=pizza(P,est.e,est.d),
  borda=svg(P,'circle',{r:172,fill:'none',stroke:'#fff6d6','stroke-width':10,'stroke-dasharray':'20 9','stroke-linecap':'round','pointer-events':'none'}),
  corte=svg(P,'path',{stroke:'#8a4a1c','stroke-width':2.5,opacity:.45,'pointer-events':'none'});
if(!calmo){metade(fe,est.e,0,1150);metade(fd,est.d,1,1150);mexe(corte,[{opacity:0},{opacity:.45}],{duration:400,delay:1900})}

/* ---------- Girar e inclinar ---------- */
let giro=0,vel=0,alvo=0,ix=0,iy=0,ax=0,ay=0,mao=null,andou=0,quieto=true,relogio=0;
const angulo=e=>{const c=P.getBoundingClientRect();return Math.atan2(e.clientY-c.top-c.height/2,e.clientX-c.left-c.width/2)*57.296};
function passo(t){
  // passos fixos de 8 ms: mesma velocidade em telas de 60 ou 120 Hz
  for(relogio=Math.max(relogio,t-50);relogio<t;relogio+=8){
    if(mao===null){vel+=(alvo-giro)*.005;vel*=.95;giro+=vel}
    ix+=(ax-ix)*.06;iy+=(ay-iy)*.06;
  }
  P.style.transform=`perspective(900px) rotateX(${iy.toFixed(2)}deg) rotateY(${ix.toFixed(2)}deg) rotate(${giro.toFixed(2)}deg)`;
  $('palco').style.setProperty('--mx',(-ix*1.6).toFixed(1)+'px');$('palco').style.setProperty('--my',(iy*1.6).toFixed(1)+'px');
  quieto=mao===null&&Math.abs(alvo-giro)+Math.abs(vel)+Math.abs(ax-ix)+Math.abs(ay-iy)<.05;
  if(quieto){if(mao===null)giro=alvo=0;if(!ix&&!iy)P.style.transform=''}else requestAnimationFrame(passo);
}
const acorda=()=>{if(quieto&&!calmo){quieto=false;requestAnimationFrame(passo)}};
P.onpointerdown=e=>{andou=0;if(!calmo&&e.button===0)mao=angulo(e)};
addEventListener('pointermove',e=>{
  if(mao!==null){
    let d=angulo(e)-mao;d-=Math.round(d/360)*360;mao+=d;giro+=d;vel=d/2;andou+=Math.abs(d);acorda();
  }else if(e.pointerType==='mouse'&&scrollY<innerHeight){ax=(e.clientX/innerWidth-.5)*16;ay=(.5-e.clientY/innerHeight)*12;acorda()}
},{passive:true});
// Ao soltar, o embalo decide quantas voltas faltam até a pizza ficar de pé
const solta=()=>{if(mao===null)return;mao=null;alvo=Math.round((giro+vel*20)/360)*360;acorda()};
addEventListener('pointerup',solta);addEventListener('pointercancel',solta);

/* ---------- Montador ---------- */
const preco=()=>(SAB[est.e].p+SAB[est.d].p)/2+TAM[est.t][1]+(est.b?BORDA:0);
const sabores=(e,d)=>e===d?SAB[e].nome:`meia ${SAB[e].nome}, meia ${SAB[d].nome}`;
const nomePizza=()=>`Pizza ${TAM[est.t][0].toLowerCase()} ${sabores(est.e,est.d)}`+(est.b?', borda de catupiry':'');
// O número corre até o novo valor
function conta(el,v){
  const de=el.v??v,t0=performance.now();el.v=v;
  const f=t=>{if(el.v!==v)return;const k=Math.min(1,Math.max(0,(t-t0)/380));el.textContent=reais(k<1?Math.round(de+(v-de)*k):v);if(k<1)requestAnimationFrame(f)};
  if(calmo||de===v)el.textContent=reais(v);else requestAnimationFrame(f);
}
function mostra(){
  $('e').value=est.e;$('d').value=est.d;$('t'+est.t).checked=true;$('b').checked=est.b;
  conta($('preco'),preco());conta($('bpreco'),preco());P.setAttribute('aria-label',nomePizza());
  borda.style.display=est.b?'':'none';
  let c='';for(let i=0,n=TAM[est.t][2];i<n;i++){const a=i/n*2*Math.PI-Math.PI/2;c+=`M0 0L${Math.cos(a)*176} ${Math.sin(a)*176}`}
  corte.setAttribute('d',c);
  pizza($('mini'),est.e,est.d);$('bnome').textContent=est.e===est.d?SAB[est.e].nome:`${SAB[est.e].nome} e ${SAB[est.d].nome}`;
  todos('.lados button').forEach(b=>b.setAttribute('aria-pressed',est[b.dataset.l]===b.closest('li').dataset.id));
  $('escolha').textContent=est.e===est.d?`Inteira de ${SAB[est.e].nome}, como você montou lá em cima.`:`De um lado, ${SAB[est.e].nome}. Do outro, ${SAB[est.d].nome}, como você montou lá em cima.`;
  cenaVelha=true;salva();
}
let cenaVelha=true;
function troca(lado,id){est[lado]=id;metade(lado==='e'?fe:fd,id,lado==='d',1);mostra()}
$('e').onchange=e=>troca('e',e.target.value);
$('d').onchange=e=>troca('d',e.target.value);
P.onclick=e=>{const l=andou<6&&e.target.closest('[data-lado]')?.dataset.lado;if(l)troca(l,IDS[(IDS.indexOf(est[l])+1)%IDS.length])};
todos('[name=t]').forEach(i=>i.onchange=()=>{est.t=i.value;mostra();mexe(P.parentNode.querySelector('.sombra'),[{transform:'scale(.9)'},{transform:'scale(1)'}],{duration:400,easing:MOLA})});
$('b').onchange=e=>{est.b=e.target.checked;mostra();if(est.b)mexe(borda,[{strokeDashoffset:600,opacity:0},{strokeDashoffset:0,opacity:1}],{duration:800})};
$('sorte').onclick=()=>{
  // Dois sabores diferentes entre si e da pizza atual, sem misturar doce com salgada
  const doce=i=>SAB[i].li.dataset.tipo==='doce',q=IDS.filter(i=>!doce(i)&&i!==est.e&&i!==est.d),pega=()=>q.splice(Math.random()*q.length|0,1)[0];
  alvo+=720;acorda();est.e=pega();
  setTimeout(()=>{troca('e',est.e);troca('d',pega())},calmo?0:260);
};

/* ---------- Cardápio ---------- */
for(const id of IDS){
  const{li,nome}=SAB[id],s=quadro(),lados=document.createElement('div');
  pizza(s,id,id);li.prepend(s);lados.className='lados';
  for(const[l,rot]of[['e','Esquerda'],['d','Direita']]){
    const b=document.createElement('button');
    b.type='button';b.dataset.l=l;b.textContent=rot;b.setAttribute('aria-label',`${nome} na metade ${rot.toLowerCase()}`);
    b.onclick=()=>{troca(l,id);voa(s,$('mini'),id,id)};
    lados.append(b);$(l).add(new Option(nome,id));
  }
  li.querySelector('div').append(lados);
}
// Filtro: cada sabor desliza da posição antiga para a nova
todos('[data-filtro]').forEach(b=>b.onclick=()=>{
  const lis=IDS.map(i=>SAB[i].li),antes=lis.map(l=>l.hidden?null:l.getBoundingClientRect());
  todos('[data-filtro]').forEach(o=>o.setAttribute('aria-pressed',o===b));
  lis.forEach(l=>{l.hidden=!!b.dataset.filtro&&l.dataset.tipo!==b.dataset.filtro;l.classList.remove('espera')});
  lis.forEach((l,i)=>{if(l.hidden)return;const a=antes[i],n=l.getBoundingClientRect();
    mexe(l,a?[{transform:`translate(${a.left-n.left}px,${a.top-n.top}px)`},{transform:'none'}]:[{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.2,1,.3,1)'})});
});

// Uma cópia da pizza voa em arco de um elemento até outro
function voa(de,ate,e,d,fim){
  if(calmo)return fim?.();
  const a=de.getBoundingClientRect(),b=ate.getBoundingClientRect(),v=document.createElement('div'),s=quadro();
  v.className='voa';pizza(s,e,d);v.append(s);document.body.append(v);
  const em=r=>`translate(${r.left+r.width/2-60}px,${r.top+r.height/2-60}px) scale(${Math.min(r.width,r.height)/120})`;
  s.animate([{transform:'none'},{transform:'translateY(-90px) rotate(200deg)',offset:.45},{transform:'rotate(360deg)'}],{duration:700,easing:'ease-in-out'});
  v.animate([{transform:em(a)},{transform:em(b)}],{duration:700,easing:'cubic-bezier(.5,0,.5,1)'}).onfinish=()=>{v.remove();mexe(ate,[{scale:1.25},{scale:1}],{duration:400,easing:MOLA});fim?.()};
}

/* ---------- Preparo: a rolagem comanda a cena ---------- */
const preparo=$('preparo'),passos=[...$('passos').children],linha=[];
function montaCena(){
  cenaVelha=false;linha.splice(0).forEach(l=>l.a.cancel());
  const T=(el,quadros,ini,fim,easing='linear')=>{const a=el.animate(quadros,{delay:ini,duration:fim-ini,fill:'both',easing});a.pause();linha.push({a,ini,fim})};
  const assa=$('assa'),r=sorte(9);assa.replaceChildren();
  const pz=svg(assa,'g',{}),massa=svg(pz,'g',{});
  svg(massa,'path',{d:CASCA,fill:'#eed3a0'});svg(massa,'circle',{r:166,fill:'#f9ebcb'});svg(massa,'circle',{cx:-30,cy:-36,r:96,fill:'#fff7e2',opacity:.6});
  const dourada=svg(pz,'path',{d:CASCA,fill:'url(#g-borda)'});
  // espiral do molho
  let esp='M0 0';for(let i=1;i<=230;i++){const a=i/230*5*2*Math.PI;esp+=`L${(Math.cos(a)*i/230*146).toFixed(1)} ${(Math.sin(a)*i/230*146).toFixed(1)}`}
  let fio;const quentes=[],cai=[];
  [[est.e,0],[est.d,1]].forEach(([id,dir])=>{
    const c='c'+ ++nClip;svg(svg(pz,'clipPath',{id:c}),'path',{d:dir?'M-.7-200h201v400h-201z':'M0-200h-200v400H0z'});
    const m=svg(pz,'g',{'clip-path':`url(#${c})`});
    fio=svg(m,'path',{d:esp,fill:'none',stroke:MOLHO[id]||'#c9301c','stroke-width':26,'stroke-linecap':'round','stroke-linejoin':'round'});
    const L=fio.getTotalLength();fio.setAttribute('stroke-dasharray',L);
    T(fio,[{strokeDashoffset:L},{strokeDashoffset:0}],200,385);
    for(let i=0;i<46;i++){ // queijo ralado
      const a=(r()-.5)*Math.PI,q=Math.sqrt(r())*140,g=svg(m,'g',{transform:`translate(${(dir?1:-1)*Math.cos(a)*q} ${Math.sin(a)*q}) rotate(${r()*180})`});
      const t=400+r()*80;T(svg(g,'path',{d:'M-13 0Q0-5 13 2',fill:'none',stroke:id==='cho'?'#8a5234':i%2?'#fff3c4':'#ffe08a','stroke-width':6,'stroke-linecap':'round'}),[{transform:'translateY(-90px) scale(1.8)',opacity:0},{transform:'none',opacity:1}],t,t+28,'ease-in');
    }
    const alvoM=svg(m,'g',{}),{base,usos}=metade(alvoM,id,dir);
    quentes.push(base);cai.push(...usos);
  });
  T(massa,[{transform:'scale(.34) rotate(-160deg)'},{transform:'scale(1.06,.97)',offset:.85},{transform:'scale(1)'}],20,175,'ease-out');
  cai.forEach(u=>{const t=480+r()*90;T(u,[{transform:'translateY(-170px) scale(2.2)',opacity:0},{transform:'scale(1)',opacity:1,offset:.75},{transform:'scale(1.12,.88)',offset:.88},{transform:'none'}],t,t+32)});
  quentes.forEach(b=>T(b,[{opacity:0},{opacity:1}],670,750));
  T(dourada,[{opacity:0},{opacity:1}],660,770);
  T(pz,[{transform:'scale(1.3)'},{transform:'scale(1.3)',offset:.62},{transform:'scale(1.3) rotate(24deg)',offset:.78},{transform:'scale(1.12)',offset:.87},{transform:'scale(1.12)'}],0,1000);
  // colher segue a ponta do molho
  const C=fio.getTotalLength(),q=[];for(let i=0;i<=60;i++){const p=fio.getPointAtLength(C*i/60);q.push({transform:`translate(${p.x*1.3}px,${p.y*1.3}px)`})}
  T($('colher'),q,200,385);
  T($('colher'),[{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.92},{opacity:0}],190,398);
  T($('tabua'),[{transform:'none',opacity:1},{transform:'scale(.8)',opacity:0}],605,650);
  for(const el of todos('.brasa,.chamas'))T(el,[{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.8},{opacity:0}],605,810);
  T($('caixa'),[{transform:'translateY(700px)',opacity:0},{opacity:1,offset:.1},{transform:'none',opacity:1}],800,865,'ease-out');
  T($('dentro'),[{transform:'scaleY(.13)'},{transform:'scaleY(0)'}],880,905);
  T($('tampa'),[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],905,940,'ease-out');
  T($('etiqueta'),[{opacity:0,transform:'translateY(60px)'},{opacity:1,transform:'none'}],942,968,'ease-out');
  $('et1').textContent=est.e===est.d?'Inteira':'½ '+SAB[est.e].nome;$('et2').textContent=est.e===est.d?SAB[est.e].nome:'½ '+SAB[est.d].nome;
}
let pr=0,prAlvo=0,rolando=false,antes=0;
const pinta=()=>{
  // só mexe no que muda neste trecho, para a rolagem ficar leve
  for(const l of linha){const t=Math.min(l.fim,Math.max(l.ini,pr*1000));if(t!==l.t)l.a.currentTime=l.t=t}
  const n=Math.min(4,pr*5|0);passos.forEach((l,i)=>{l.classList.toggle('agora',i===n);l.classList.toggle('foi',i<n)});
  $('trilho').style.transform=`scaleX(${pr})`;
};
function segue(t){ // persegue a rolagem com suavidade
  pr+=(prAlvo-pr)*(1-Math.exp(-Math.min(50,Math.max(0,t-antes))/95));antes=t;if(Math.abs(prAlvo-pr)<.0005){pr=prAlvo;rolando=false}
  pinta();if(rolando)requestAnimationFrame(segue);
}
function mede(){
  const c=preparo.getBoundingClientRect();
  if(c.top>innerHeight*1.5||c.bottom<-innerHeight*.5)return;
  if(cenaVelha)montaCena(),pinta();
  // metade da última tela fica parada, para dar tempo de ver a caixa
  prAlvo=Math.min(1,Math.max(0,-c.top/(c.height-innerHeight*1.3)));
  if(!rolando){rolando=true;antes=performance.now();requestAnimationFrame(segue)}
}

/* ---------- Entrega no mapa ---------- */
{const r=sorte(5);[[0,0,180,110],[210,0,200,110],[440,0,200,110],[0,146,180,120],[0,302,180,118],[210,302,200,118],[440,302,200,118]].forEach(([x,y,w,h])=>{
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const a=w/4,b=h/2;svg($('quadras'),'rect',{class:'telhado',x:x+i*a+6+r()*6,y:y+j*b+6+r()*6,width:a-18,height:b-18,rx:3,fill:['#f2b84b','#e8845c','#fff','#f7cf7d'][r()*4|0]})}})}
const via=$('via'),moto=$('moto');let corrida=0;
function entrega(b){
  todos('[data-rota]').forEach(o=>o.setAttribute('aria-pressed',o===b));
  via.setAttribute('d',b.dataset.rota);
  const L=via.getTotalLength(),fim=via.getPointAtLength(L),vez=++corrida,dur=L*6.5,t0=performance.now();
  const pe=Math.abs(via.getPointAtLength(L-20).x-fim.x)<1; // chegou por rua vertical: a casa fica ao lado
  $('casa').setAttribute('transform',`translate(${fim.x-(pe?46:0)} ${fim.y-(pe?4:46)})`);
  const poe=k=>{const s=L*k,p=via.getPointAtLength(s),a=via.getPointAtLength(Math.max(0,s-14)),z=via.getPointAtLength(Math.min(L,s+14));
    moto.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${Math.atan2(z.y-a.y,z.x-a.x)*57.296})`);via.style.strokeDashoffset=1-k;
    $('tempo').ariaLive=k<1?'off':'polite'; // só o resultado é lido em voz alta
    $('tempo').textContent=k<1?`${b.textContent}: ${Math.round(b.dataset.min*k)} minutos…`:`${b.textContent}: cerca de ${b.dataset.min} minutos.`};
  if(calmo)return poe(1);
  mexe($('casinha'),[{transform:'scale(0)'},{transform:'scale(1)'}],{duration:400,easing:MOLA});
  const f=t=>{if(vez!==corrida)return;const x=Math.min(1,Math.max(0,(t-t0)/dur));poe(x<.5?2*x*x:1-2*(1-x)**2);if(x<1)requestAnimationFrame(f);
    else mexe($('casinha'),[{transform:'translateY(0)'},{transform:'translateY(-12px)'},{transform:'translateY(0)'}],{duration:400})};
  requestAnimationFrame(f);
}
todos('[data-rota]').forEach(b=>b.onclick=()=>entrega(b));
via.setAttribute('d',$('bairros').firstElementChild.dataset.rota);

/* ---------- Pedido ---------- */
const soma=()=>est.itens.reduce((s,i)=>s+i.p*i.q,0)+(est.modo==='entrega'?TAXA:0);
const cesta=()=>document.querySelector($('barra').inert?'header .btn':'#barra [data-abre]');
function poe(nome,p,e,d){
  const i=est.itens.find(i=>i.nome===nome);
  if(i)i.q=Math.min(20,i.q+1);else est.itens.push({nome,p,q:1,...(e&&{e,d})});
  lista();
}
function lista(){
  $('itens').replaceChildren(...est.itens.map((i,k)=>{
    const li=document.createElement('li'),n=document.createElement('span'),v=document.createElement('b'),q=document.createElement('div'),c=document.createElement('span'),s=quadro();
    if(i.e)pizza(s,i.e,i.d);else svg(s,'use',{href:'#i-copo',x:-150,y:-150,width:300,height:300});
    n.textContent=i.nome;v.textContent=reais(i.p*i.q);c.textContent=i.q;q.className='qtd';
    const bt=(s,rot,d)=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.setAttribute('aria-label',rot+' '+i.nome);
      b.onclick=()=>{i.q=Math.min(20,i.q+d);if(i.q<1)est.itens.splice(k,1);lista();($('itens').children[k]?.querySelectorAll('button')[d>0?1:0]||$('fecha')).focus()};return b};
    q.append(bt('−','Tirar',-1),c,bt('+','Mais',1));li.append(s,n,v,q);return li;
  }));
  const vazio=!est.itens.length,n=est.itens.reduce((s,i)=>s+i.q,0);
  $('vazio').hidden=!vazio;$('form').hidden=vazio;$('envio').hidden=true;
  todos('.n').forEach(c=>{if(c.textContent!==String(n))mexe(c,[{scale:1.7},{scale:1}],{duration:400,easing:MOLA});c.textContent=n});
  const ent=est.modo==='entrega';
  $(ent?'mE':'mR').checked=true;$('cEnd').hidden=!ent;$('end').required=ent;
  conta($('total'),soma());salva();
}
function poePizza(de){const a=[nomePizza(),preco(),est.e,est.d];$('aviso').textContent='Pronto, está no pedido.';voa(de,cesta(),est.e,est.d);poe(...a)}
$('montar').onsubmit=e=>{e.preventDefault();poePizza(P)};
$('bpoe').onclick=()=>poePizza($('mini'));
todos('[data-bebida]').forEach(b=>{const rot=b.textContent;b.onclick=()=>{
  poe(b.dataset.bebida,+b.dataset.p);b.textContent='Pronto, no pedido';clearTimeout(b.t);b.t=setTimeout(()=>b.textContent=rot,1400);
  mexe(b,[{transform:'scale(1.1)'},{transform:'none'}],{duration:400,easing:MOLA})}});
todos('[data-abre]').forEach(b=>b.onclick=()=>{
  $('pedido').showModal();
  [...$('itens').children].forEach((l,i)=>mexe(l,[{transform:'translateX(60px)',opacity:0},{transform:'none',opacity:1}],{duration:400,delay:120+i*60,easing:'cubic-bezier(.2,1,.3,1)'}));
});
$('fecha').onclick=()=>$('pedido').close();
$('pedido').onclick=e=>{if(e.target===$('pedido')&&e.clientX<$('pedido').getBoundingClientRect().left)$('pedido').close()};
todos('[name=modo]').forEach(i=>i.onchange=()=>{est.modo=i.value;lista()});
for(const k of['end','obs']){$(k).value=est[k];$(k).oninput=e=>{est[k]=e.target.value;$('envio').hidden=true;salva()}}
let conversa=0;
$('form').onsubmit=e=>{
  e.preventDefault();
  const ent=est.modo==='entrega';
  if(ent&&!est.end.trim()){$('end').value='';$('end').reportValidity();return}
  const m=['Olá! Quero fazer um pedido:',...est.itens.map(i=>`${i.q}x ${i.nome}: ${reais(i.p*i.q)}`),
    ent?`Entrega (${reais(TAXA)}): ${est.end.trim()}`:'Vou retirar na loja',
    ...(est.obs.trim()?['Obs.: '+est.obs.trim()]:[]),'Total: '+reais(soma())].join('\n');
  if(ZAP){location.href=`https://wa.me/${ZAP}?text=${encodeURIComponent(m)}`;return}
  // Demonstração: mostra como a conversa aconteceria
  const vez=++conversa,desce=()=>$('envio').scrollIntoView({block:'end',behavior:calmo?'auto':'smooth'}),depois=(ms,f)=>setTimeout(()=>vez===conversa&&f(),calmo?0:ms);
  $('msg').textContent=m;$('msg').classList.remove('lida');$('volta').hidden=$('digita').hidden=true;$('envio').hidden=false;$('copia').textContent='Copiar mensagem';desce();
  mexe($('msg'),[{transform:'translateY(40px) scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:450,easing:MOLA});
  depois(900,()=>{$('msg').classList.add('lida');$('digita').hidden=false;desce()});
  depois(2400,()=>{$('digita').hidden=true;$('volta').hidden=false;
    $('volta').textContent=ent?'Recebemos seu pedido! Já vai para o forno e chega em 40 a 60 minutos.':'Recebemos seu pedido! Pode retirar em 25 minutos.';
    mexe($('volta'),[{transform:'scale(.7)',opacity:0},{transform:'none',opacity:1}],{duration:400,easing:MOLA});desce()});
};
$('copia').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('msg').textContent);b.textContent='Mensagem copiada'}catch{b.textContent='Selecione o texto para copiar'}};

// Aberto agora? Sempre pelo horário de Brasília
const pt=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const h=+pt.hour,seg=pt.weekday==='Mon';
$('dias').rows[{Mon:0,Fri:2,Sat:2,Sun:3}[pt.weekday]??1].className='hoje';
$('estado').textContent=seg?'Fechado hoje, abre terça às 18h':h<18?'Abre hoje às 18h':h<23?'Aberto agora, até as 23h':pt.weekday==='Sun'?'Fechado, abre terça às 18h':'Fechado, abre amanhã às 18h';
$('estado').classList.toggle('aberto',!seg&&h>17&&h<23);

mostra();lista();

/* ---------- O que acontece ao entrar na tela ---------- */
new IntersectionObserver(([e])=>{const on=!e.isIntersecting;$('barra').classList.toggle('on',on);$('barra').inert=!on}).observe($('cabeca'));
if(calmo){montaCena();pr=.79;pinta();$('etiqueta').style.opacity=0;for(const el of todos('.brasa,.chamas'))el.style.display='none';entrega($('bairros').firstElementChild)}
else{
  preparo.classList.add('rola');
  addEventListener('scroll',mede,{passive:true});addEventListener('resize',mede);mede();
  const aoVer=(els,f,op)=>{const o=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{o.unobserve(e.target);f(e.target,i)}),op);els.forEach(e=>o.observe(e))};
  const lis=IDS.map(i=>SAB[i].li);lis.forEach(l=>l.classList.add('espera'));
  aoVer(lis,(l,i)=>{if(!l.classList.replace('espera','visto'))return;
    mexe(l,[{opacity:0},{opacity:1}],{duration:350,delay:i*70});
    mexe(l.firstElementChild,[{transform:'translateX(-70px) rotate(-200deg)'},{transform:'none'}],{duration:800,delay:i*70,easing:'cubic-bezier(.2,1.1,.3,1)'})},{rootMargin:'0px 0px -8% 0px'});
  aoVer(todos('section:not(.preparo) h2,.entrega dl>div,details'),(el,i)=>mexe(el,[{transform:'translateY(34px)',opacity:0},{transform:'none',opacity:1}],{duration:600,delay:i*70,easing:'cubic-bezier(.2,1,.3,1)'}));
  aoVer([$('mapa')],()=>entrega(document.querySelector('[data-rota][aria-pressed=true]')),{threshold:.4});
}
