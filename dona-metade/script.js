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
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
const reais=v=>'R$\u00a0'+(v%1?v.toFixed(2).replace('.',','):v);
const svg=(pai,tag,at)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);pai.append(n);return n};

// O cardápio do HTML é a única fonte de nomes e preços
const SAB={};
document.querySelectorAll('[data-id]').forEach(li=>SAB[li.dataset.id]={nome:li.querySelector('h3').textContent,p:+li.dataset.p,li});

const est={e:'cal',d:'mar',t:'G',b:false,itens:[],modo:'entrega',end:'',obs:''};
try{ // recupera o pedido se a página recarregar, aceitando só valores válidos
  const s=JSON.parse(sessionStorage.getItem('dona-metade'))||{};
  if(Object.hasOwn(SAB,s.e))est.e=s.e;
  if(Object.hasOwn(SAB,s.d))est.d=s.d;
  if(Object.hasOwn(TAM,s.t))est.t=s.t;
  est.b=s.b===true;
  if(s.modo==='retirada')est.modo=s.modo;
  est.end=String(s.end||'').slice(0,140);est.obs=String(s.obs||'').slice(0,200);
  if(Array.isArray(s.itens))est.itens=s.itens.filter(i=>i&&typeof i.nome==='string'&&i.p>0&&i.q>0).map(i=>({nome:i.nome,p:+i.p,q:Math.min(20,Math.trunc(i.q))}));
}catch{}
const salva=()=>{try{sessionStorage.setItem('dona-metade',JSON.stringify(est))}catch{}};

// Sorteio com semente: a mesma pizza sai sempre igual
const sorte=s=>()=>(s=(s*16807)%2147483647)/2147483647;

function metade(pai,id,dir,anima){
  pai.replaceChildren();
  const r=sorte([...id].reduce((a,c)=>a*31+c.charCodeAt(0),dir?7:3)%99991+1),s=dir?1:-1,arco=R=>`M0-${R}A${R} ${R} 0 0 ${dir?1:0} 0 ${R}z`;
  svg(pai,'path',{d:arco(163),fill:id==='cho'?'#6b3217':id==='ban'?'#e9a63c':'#c9301c'});
  svg(pai,'path',{d:arco(155),fill:id==='cho'?'#4a1f0e':'#ffd873'});
  const pos=(folga,R)=>{const a=(r()-.5)*Math.PI,q=Math.sqrt(r())*R;return[s*Math.max(folga,Math.cos(a)*q),Math.sin(a)*q]};
  for(let i=0;i<15;i++){const[x,y]=pos(14,140);svg(pai,'ellipse',{cx:x,cy:y,rx:5+r()*8,ry:4+r()*5,fill:id==='cho'?'#6e3a20':'#eda63a',opacity:.55})}
  const postos=[];let n=0;
  for(const[ing,qtd]of COB[id])for(let i=0;i<qtd;i++){
    // entre vários pontos, fica com o mais distante dos já usados
    let melhor,dist=-1;
    for(let k=0;k<24;k++){const p=pos(24,134),m=Math.min(999,...postos.map(o=>Math.hypot(o[0]-p[0],o[1]-p[1])));if(m>dist)dist=m,melhor=p}
    postos.push(melhor);
    const g=svg(pai,'g',{transform:`translate(${melhor.map(v=>v.toFixed(1))}) rotate(${r()*360|0})`}),u=svg(g,'use',{href:'#i-'+ing});
    if(anima){u.classList.add('cai');u.style.animationDelay=n+++'8ms'}
  }
}
function pizza(alvo,e,d,anima){
  alvo.replaceChildren();
  const r=sorte(42);let p='';
  for(let i=0;i<=72;i++){const a=i/36*Math.PI,R=183+Math.sin(a*4)*2+Math.sin(a*7+1)*1.5;p+=(i?'L':'M')+(Math.cos(a)*R).toFixed(1)+' '+(Math.sin(a)*R).toFixed(1)}
  const lados=[['L',e,0],['R',d,1]].map(([nome,id,dir])=>{
    const g=svg(alvo,'g',{class:anima?'lado':'','data-lado':dir?'d':'e'});if(anima)g.id=nome;
    const c='c'+(pizza.n=(pizza.n||0)+1);
    svg(svg(g,'clipPath',{id:c}),'path',{d:dir?'M0-200h200v400H0z':'M0-200h-200v400H0z'});
    const m=svg(g,'g',{'clip-path':`url(#${c})`});
    svg(m,'path',{d:p+'z',fill:'#d98a3d'});
    svg(m,'circle',{r:174,fill:'none',stroke:'#efb163','stroke-width':12});
    for(let i=0;i<11;i++){const a=r()*6.3;svg(m,'ellipse',{cx:Math.cos(a)*179,cy:Math.sin(a)*179,rx:4+r()*9,ry:4,fill:'#7a3d14',opacity:.55,transform:`rotate(${a*57.3+90} ${Math.cos(a)*179} ${Math.sin(a)*179})`})}
    const f=svg(m,'g',{});metade(f,id,dir,anima);return f;
  });
  return lados;
}

// Minipizzas e botões do cardápio
for(const id in SAB){
  const{li,nome}=SAB[id],s=document.createElementNS(NS,'svg'),b=document.createElement('button');
  s.setAttribute('viewBox','-200 -200 400 400');s.setAttribute('class','pizza');s.setAttribute('aria-hidden','true');
  pizza(s,id,id);li.prepend(s);
  b.type='button';b.className='link';b.textContent='Montar com esta';b.setAttribute('aria-label','Montar com '+nome);
  b.onclick=()=>{troca('e',id);$('topo').scrollIntoView();$('d').focus({preventScroll:true})};
  li.querySelector('div').append(b);
  for(const k of['e','d'])$(k).add(new Option(nome,id));
}

const[fe,fd]=pizza($('P'),est.e,est.d,true),
  borda=svg($('P'),'circle',{r:174,fill:'none',stroke:'#fff6d6','stroke-width':9,'stroke-dasharray':'20 9','stroke-linecap':'round','pointer-events':'none'}),
  corte=svg($('P'),'path',{stroke:'#8a4a1c','stroke-width':2.5,opacity:.6,'pointer-events':'none'});
const preco=()=>(SAB[est.e].p+SAB[est.d].p)/2+TAM[est.t][1]+(est.b?BORDA:0);
const nomePizza=()=>`Pizza ${TAM[est.t][0].toLowerCase()} `+(est.e===est.d?SAB[est.e].nome:`meia ${SAB[est.e].nome}, meia ${SAB[est.d].nome}`)+(est.b?', borda de catupiry':'');

function mostra(){
  $('e').value=est.e;$('d').value=est.d;$('t'+est.t).checked=true;$('b').checked=est.b;
  $('preco').textContent=reais(preco());$('P').setAttribute('aria-label',nomePizza());
  borda.style.display=est.b?'':'none';
  let c='';for(let i=0,n=TAM[est.t][2];i<n;i++){const a=i/n*2*Math.PI-Math.PI/2;c+=`M0 0L${Math.cos(a)*176} ${Math.sin(a)*176}`}
  corte.setAttribute('d',c);salva();
}
function troca(lado,id){est[lado]=id;metade(lado==='e'?fe:fd,id,lado==='d',true);mostra()}
$('e').onchange=e=>troca('e',e.target.value);
$('d').onchange=e=>troca('d',e.target.value);
$('P').onclick=e=>{const l=e.target.closest('[data-lado]')?.dataset.lado,ids=Object.keys(SAB);if(l)troca(l,ids[(ids.indexOf(est[l])+1)%ids.length])};
document.querySelectorAll('[name=t]').forEach(i=>i.onchange=()=>{est.t=i.value;mostra()});
$('b').onchange=e=>{est.b=e.target.checked;mostra()};

// Pedido
const soma=()=>est.itens.reduce((s,i)=>s+i.p*i.q,0)+(est.modo==='entrega'?TAXA:0);
function poe(nome,p){
  const i=est.itens.find(i=>i.nome===nome);
  if(i)i.q=Math.min(20,i.q+1);else est.itens.push({nome,p,q:1});
  lista();
}
function lista(){
  $('itens').replaceChildren(...est.itens.map((i,k)=>{
    const li=document.createElement('li'),n=document.createElement('span'),v=document.createElement('b'),q=document.createElement('div'),c=document.createElement('span');
    n.textContent=i.nome;v.textContent=reais(i.p*i.q);c.textContent=i.q;q.className='qtd';
    const bt=(s,rot,d)=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.setAttribute('aria-label',rot+' '+i.nome);
      b.onclick=()=>{i.q=Math.min(20,i.q+d);if(i.q<1)est.itens.splice(k,1);lista();($('itens').children[k]?.querySelectorAll('button')[d>0?1:0]||$('fecha')).focus()};return b};
    q.append(bt('−','Tirar',-1),c,bt('+','Mais',1));li.append(n,v,q);return li;
  }));
  const vazio=!est.itens.length;
  $('vazio').hidden=!vazio;$('form').hidden=vazio;$('envio').hidden=true;
  $('n').textContent=est.itens.reduce((s,i)=>s+i.q,0);
  const ent=est.modo==='entrega';
  $(ent?'mE':'mR').checked=true;$('cEnd').hidden=!ent;$('end').required=ent;
  $('total').textContent=reais(soma());salva();
}
$('montar').onsubmit=e=>{e.preventDefault();poe(nomePizza(),preco());$('aviso').textContent='Pronto, está no pedido. Monte outra ou abra o pedido no topo.'};
document.querySelectorAll('[data-bebida]').forEach(b=>b.onclick=()=>{poe(b.dataset.bebida,+b.dataset.p);$('pedido').showModal()});
document.querySelector('[data-abre]').onclick=()=>$('pedido').showModal();
$('fecha').onclick=()=>$('pedido').close();
$('pedido').onclick=e=>{if(e.target===$('pedido')&&e.clientX<$('pedido').getBoundingClientRect().left)$('pedido').close()};
document.querySelectorAll('[name=modo]').forEach(i=>i.onchange=()=>{est.modo=i.value;lista()});
for(const k of['end','obs']){$(k).value=est[k];$(k).oninput=e=>{est[k]=e.target.value;$('envio').hidden=true;salva()}}
$('form').onsubmit=e=>{
  e.preventDefault();
  if(est.modo==='entrega'&&!est.end.trim()){$('end').value='';$('end').reportValidity();return}
  const m=['Olá! Quero fazer um pedido:',...est.itens.map(i=>`${i.q}x ${i.nome}: ${reais(i.p*i.q)}`),
    est.modo==='entrega'?`Entrega (${reais(TAXA)}): ${est.end.trim()}`:'Vou retirar na loja',
    ...(est.obs.trim()?['Obs.: '+est.obs.trim()]:[]),'Total: '+reais(soma())].join('\n');
  if(ZAP){location.href=`https://wa.me/${ZAP}?text=${encodeURIComponent(m)}`;return}
  $('msg').textContent=m;$('envio').hidden=false;$('copia').textContent='Copiar mensagem';$('envio').scrollIntoView({block:'end'});
};
$('copia').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('msg').textContent);b.textContent='Mensagem copiada'}catch{b.textContent='Selecione o texto para copiar'}};

// Aberto agora? Sempre pelo horário de Brasília
const pt=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const h=+pt.hour,seg=pt.weekday==='Mon';
$('dias').rows[{Mon:0,Fri:2,Sat:2,Sun:3}[pt.weekday]??1].className='hoje';
$('estado').textContent=seg?'Fechado hoje, abre terça às 18h':h<18?'Abre hoje às 18h':h<23?'Aberto agora, até as 23h':pt.weekday==='Sun'?'Fechado, abre terça às 18h':'Fechado, abre amanhã às 18h';

mostra();lista();
