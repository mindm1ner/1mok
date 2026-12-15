/* 일목요연 app.js — 원문·자료에 역할 형광펜을 칠하면 정리판에 위계대로. 앞부분=시안에서 옮긴 편집기, 뒷부분=깃허브 연동·자료 탭·PDF·캡처. 단일 원본은 이 폴더(app/), 배포는 ../deploy.py */
'use strict';
const ROLES=['배경','정의','방안','교실','경험','효과'];
const FULL={배경:'배경',정의:'정의',방안:'방안',교실:'교실 활용',경험:'경험',효과:'효과'};
const SUG={task:'방안',biz:'방안',aim:'효과',item:'방안',sub:'방안',term:'정의'};
const FONTS=[['Apple SD 산돌고딕 Neo',"'Apple SD Gothic Neo',sans-serif"],['함초롬바탕',"'HCR Batang',serif"],['KoPub바탕',"'KoPubBatang Medium','KoPubBatang',serif"],['부산단디명조',"'BusanDandiMyeongjoM',serif"],['87MM 일상체',"'87MM ILSANG Regular',sans-serif"],['Pretendard',"Pretendard,sans-serif"]];
const KEY='ilmok-v1';
const S=Object.assign({task:SRC.tasks[0].code,pen:'방안',hls:[],mine:[],seq:1,view:'list',
  matLinks:{},U:{},D:{},pendImg:[],
  theme:'auto',layout:'B',paperMode:'page',mark:'fill',sug:'on',memo:false,memoSet:true,masks:{},maskRoles:{},mstat:{},font:FONTS[0][1],fontV:0,h1size:13.5,h3size:11,h1font:'',h3font:'',size:10.5,lh:1.65,ind:1.6,margin:18,num:'1.'},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}})());
if(S.fontV<2){S.font=FONTS[0][1];S.fontV=2} // 12/14 기본 글꼴 = Apple SD 산돌고딕 Neo
function save(){stamp(); try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}; syncDirty()}
const $=s=>document.querySelector(s), esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// 원문 마디 색인: 글자·종류·쪽·속한 묶음(정리판 자리)·순서
const NODE={}; let ord=0;
for(const t of SRC.tasks){
  NODE[t.code]={kind:'task',text:t.title,task:t.code,grp:t.code,page:t.page,ord:ord++};
  t.aim.forEach(a=>NODE[a.id]={kind:'aim',text:a.text,task:t.code,grp:t.code,page:t.page,ord:ord++});
  t.terms.forEach((m,k)=>{m._id=`${t.code}.용어${k+1}`});
  const termsAt=at=>t.terms.filter(m=>m.at===at);
  termsAt(t.code).forEach(m=>NODE[m._id]={kind:'term',text:m.def,term:m.term,task:t.code,grp:t.code,page:m.page,ord:ord++});
  for(const b of t.biz){
    NODE[b.id]={kind:'biz',text:b.title,task:t.code,grp:b.id,page:b.page,ord:ord++,title:b.title,no:b.no};
    for(const it of b.items){
      NODE[it.id]={kind:'item',text:it.text,task:t.code,grp:b.id,page:it.page,ord:ord++};
      it.sub.forEach(s=>NODE[s.id]={kind:'sub',text:s.text,task:t.code,grp:b.id,page:it.page,ord:ord++,parentNode:it.id});
    }
    termsAt(b.id).forEach(m=>NODE[m._id]={kind:'term',text:m.def,term:m.term,task:t.code,grp:b.id,page:m.page,ord:ord++});
  }
}
if(!SRC.tasks.some(t=>t.code===S.task)) S.task=SRC.tasks[0].code;
const task=()=>SRC.tasks.find(t=>t.code===S.task);
// 원문이 아닌 칠(자료 PDF·글자·캡처)은 node가 'ext:세부과제' — 자리 계산용 가짜 마디
// 기록 번호: 기기 두 대가 같은 번호를 내면 합칠 때 한쪽이 지워짐 → 시각+난수로(기기마다 다름)
let _nidLast=0; const nid=()=>{let v=Date.now()*100+Math.floor(Math.random()*100); if(v<=_nidLast)v=_nidLast+1; _nidLast=v; return v};
const N=id=>NODE[id]||(String(id).startsWith('ext:')?{kind:'ext',task:id.slice(4),grp:id.slice(4),ord:9e8,page:null,text:''}:{kind:'?',grp:null,ord:9e8,text:''});
const isExt=h=>!!h.ext;

// ── 위 막대 ──
function renderPens(){
  $('#pens').innerHTML=ROLES.map((r,i)=>`<button class="pen ${S.pen===r?'on':''}" data-r="${r}" style="--pc:var(--c-${r});--pd:var(--d-${r})"><span class="dot"></span>${FULL[r]}<kbd>Alt ${i+1}</kbd></button>`).join('')+
   `<button class="pen ${S.pen==='지우개'?'on':''}" data-r="지우개"><svg class="i" viewBox="0 0 24 24" style="width:15px;height:15px"><path d="M8 20h12M5 15l9-9 5 5-9 9H8z"/></svg>지우개<kbd>Alt 0</kbd></button>`;
  document.body.style.setProperty('--pc-now',S.pen==='지우개'?'#C7C7CC':`var(--c-${S.pen})`);
}
$('#pens').addEventListener('pointerdown',e=>{if(e.target.closest('.pen'))e.preventDefault()});
$('#pens').onclick=e=>{const b=e.target.closest('.pen');if(!b)return;S.pen=b.dataset.r;save();renderPens(); const r=srcSel(); if(r)paintRange(r,S.pen); else {const d=docSel(); if(d)paintDoc(d,S.pen)}};
addEventListener('keydown',e=>{
  if(!e.altKey)return; const n='0123456'.indexOf(e.key); if(n<0)return;
  e.preventDefault(); S.pen=n===0?'지우개':ROLES[n-1]; save(); renderPens();
});

// ── 목차 ──
let TOCQ='';
const TOCOPEN=(()=>{try{return new Set(JSON.parse(localStorage.getItem('ilmok-toc'))||[])}catch(_){return new Set()}})();
const saveToc=()=>{try{localStorage.setItem('ilmok-toc',JSON.stringify([...TOCOPEN]))}catch(_){}};
function renderToc(){
  const q=TOCQ.trim(), cnt={}; allX().forEach(x=>{const c=(groupOfX(x)||'').split('.')[0]; cnt[c]=(cnt[c]||0)+1});
  const sum=cs=>cs.reduce((a,c)=>a+(cnt[c]||0),0), cv='<span class="cv">›</span>';
  const link=c=>{const t=SRC.tasks.find(x=>x.code===c); return `<a data-c="${c}" class="${c===S.task?'on':''}" title="${esc(t.title)}"><b>${c}</b><span>${esc(t.title)}</span>${cnt[c]?`<i>${cnt[c]}</i>`:''}</a>`};
  let box=$('#toc .tl');
  if(!box){ $('#toc').innerHTML='<input class="tq" placeholder="찾기"><div class="tl"></div>'; box=$('#toc .tl');
    const inp=$('#toc .tq'); inp.value=TOCQ; inp.oninput=()=>{TOCQ=inp.value; renderToc()} } // 입력칸은 그대로 두고 목록만 다시 그림(한글 조합 안 깨지게)
  let h='';
  if(q){ // 찾을 때는 맞는 것만 다 펼쳐서
    for(const d of SRC.tree) for(const m of d.mids) for(const c of m.tasks){const t=SRC.tasks.find(x=>x.code===c); if((t.code+' '+t.title).includes(q)) h+=link(c)}
  } else for(const d of SRC.tree){
    const dc=d.mids.flatMap(m=>m.tasks), here=dc.includes(S.task), od=TOCOPEN.has('d'+d.no);
    h+=`<button class="td ${od?'open':''} ${here?'here':''}" data-d="${d.no}">${cv}<span class="tt">${d.no} ${esc(d.name)}</span>${sum(dc)?`<i>${sum(dc)}</i>`:''}</button>`;
    if(od) for(const m of d.mids){ const hm=m.tasks.includes(S.task), om=TOCOPEN.has('m'+m.code);
      h+=`<button class="tm ${om?'open':''} ${hm?'here':''}" data-m="${m.code}">${cv}<span class="tt">${m.code} ${esc(m.name)}</span>${sum(m.tasks)?`<i>${sum(m.tasks)}</i>`:''}</button>`;
      if(om) h+=m.tasks.map(link).join('') } }
  box.innerHTML=h;
}
$('#toc').onclick=e=>{
  const d=e.target.closest('[data-d]'), m=e.target.closest('[data-m]');
  if(d||m){const k=d?'d'+d.dataset.d:'m'+m.dataset.m; TOCOPEN.has(k)?TOCOPEN.delete(k):TOCOPEN.add(k); saveToc(); renderToc(); return}
  const a=e.target.closest('a');if(!a)return;S.task=a.dataset.c;S.at=null;SRCWIN=null;save();$('#toc').classList.remove('open');renderAll();$('#src').scrollTop=0;$('#matpop')?.remove()};
$('#tocBtn').onclick=()=>$('#toc').classList.toggle('open');

// ── 원문 ──
function segs(id){
  const text=NODE[id].text, hs=S.hls.filter(h=>h.node===id).sort((a,b)=>a.start-b.start);
  let out='',p=0;
  for(const h of hs){ if(h.start>p) out+=`<span class="raw">${esc(text.slice(p,h.start))}</span>`;
    out+=`<mark class="hl" data-hl="${h.id}" style="--hc:var(--c-${h.role})">${esc(text.slice(h.start,h.end))}</mark>`; p=h.end; }
  if(p<text.length) out+=`<span class="raw">${esc(text.slice(p))}</span>`;
  return out;
}
const ln=(id,cls,pre='',post='')=>{const n=NODE[id];return `<div class="ln ${cls}" data-node="${id}" data-sug="${SUG[n.kind]}" style="--sugc:var(--d-${SUG[n.kind]})"><span class="gut"></span><span class="tx">${pre}${n.kind==='term'?`<span class="tl">${esc(n.term)}</span>`:''}<span class="seg-wrap">${segs(id)}</span>${post}</span></div>`};
// 주요업무 원문은 세부과제를 이어 붙인 한 줄기: 끝까지 내리면 다음, 위로 올리면 이전 세부과제가 붙고,
// 화면 위쪽을 지나는 세부과제로 정리판·목차·자료 탭이 따라 바뀜(12/15)
let SRCWIN=null, srcRAF=0;
const taskIdx=c=>SRC.tasks.findIndex(t=>t.code===c);
const secWrap=t=>`<section class="sec" data-t="${t.code}">${secHTML(t)}</section>`;
function renderSrc(){
  if(!SRCWIN||!SRCWIN.includes(S.task)) SRCWIN=[S.task];
  const el=$('#src'), st=el.scrollTop;
  el.innerHTML=SRCWIN.map(c=>secWrap(SRC.tasks[taskIdx(c)])).join('')+(taskIdx(SRCWIN.at(-1))===SRC.tasks.length-1?'<div class="srcend">끝</div>':'');
  el.scrollTop=st;
}
function onSrcScroll(){
  const el=$('#src'); if(el.hidden||!SRCWIN) return;
  if(el.scrollTop+el.clientHeight>el.scrollHeight-600){ const i=taskIdx(SRCWIN.at(-1));
    if(i<SRC.tasks.length-1){ const t=SRC.tasks[i+1]; SRCWIN.push(t.code); el.insertAdjacentHTML('beforeend',secWrap(t)); if(i+1===SRC.tasks.length-1) el.insertAdjacentHTML('beforeend','<div class="srcend">끝</div>') } }
  if(el.scrollTop<200){ const i=taskIdx(SRCWIN[0]);
    if(i>0){ const t=SRC.tasks[i-1], h0=el.scrollHeight; SRCWIN.unshift(t.code); el.insertAdjacentHTML('afterbegin',secWrap(t)); el.scrollTop+=el.scrollHeight-h0 } }
  const line=el.getBoundingClientRect().top+80; let cur=null;
  for(const sec of el.querySelectorAll('.sec')){ if(sec.getBoundingClientRect().top<=line) cur=sec.dataset.t; else break }
  if(cur&&cur!==S.task){ S.task=cur; S.at=null; try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}
    renderPaper(); renderToc(); renderTabs(); $('#matpop')?.remove() }
}
$('#src').addEventListener('scroll',()=>{ if(!srcRAF) srcRAF=requestAnimationFrame(()=>{srcRAF=0; onSrcScroll()}) });
function secHTML(t){
  let h=ln(t.code,'ttl',`<span class="no">${t.code}</span>`)+`<div class="meta"><span>p.${t.page}</span>${t.pledge.length?`<span class="chip">공약 ${t.pledge.join(', ')}</span>`:''}${t.dept.length?`<span class="chip">${esc(t.dept[0])}${t.dept.length>1?` 외 ${t.dept.length-1}`:''}</span>`:''}</div>`;
  h+=`<h2>목표</h2>`+t.aim.map(a=>ln(a.id,'aim')).join('');
  t.terms.filter(m=>m.at===t.code).forEach(m=>h+=ln(m._id,'term'));
  for(const b of t.biz){
    h+=ln(b.id,'biz',`<span class="no">${b.no}</span>`,' '+b.tags.map(g=>`<span class="chip">${g}</span>`).join(' '));
    for(const it of b.items){ h+=ln(it.id,'item'); it.sub.forEach(s=>h+=ln(s.id,'sub')); }
    t.terms.filter(m=>m.at===b.id).forEach(m=>h+=ln(m._id,'term'));
  }
  return h;
}
// 칠하기: 겹치는 기존 칠은 잘라 내고 새로 칠함
function paint(node,start,end,role){
  if(end<=start)return null;
  const keep=[];
  for(const h of S.hls){
    if(h.node!==node||h.end<=start||h.start>=end){keep.push(h);continue}
    if(h.start<start) keep.push({...h,end:start,text:NODE[node].text.slice(h.start,start),edit:null});
    if(h.end>end) keep.push({...h,id:nid(),start:end,text:NODE[node].text.slice(end,h.end),edit:null,pos:(h.pos??0)+1e-6});
  }
  S.hls=keep;
  if(role==='지우개')return null;
  const h={id:nid(),node,start,end,role,text:NODE[node].text.slice(start,end),edit:null,grp:null,par:null,pos:null,auto:false};
  S.hls.push(h); place(h); return h;
}
// ── 자리 정하기: 정리판에서 마지막으로 누른 줄(S.at) 바로 밑이 1순위. 없으면 자동 자리 ──
const keyOf=x=>(x.node!==undefined?'h':'m')+x.id;
const allX=()=>[...S.hls,...S.mine];
const parOf=x=>x.par&&findE(x.par)?x.par:null;
const groupOfX=x=>{const p=parOf(x);return p?groupOfX(findE(p)):(x.grp||(x.node?N(x.node).grp:null))};
const byPos=(a,b)=>(a.pos??0)-(b.pos??0);
const kidsOf=k=>allX().filter(y=>parOf(y)===k).sort(byPos);
const rootsOf=g=>allX().filter(y=>!parOf(y)&&groupOfX(y)===g).sort(byPos);
const sibsOf=x=>{const p=parOf(x);return p?kidsOf(p):rootsOf(groupOfX(x))};
const posBetween=(a,b)=>a==null&&b==null?1:b==null?a+1:a==null?b-1:(a+b)/2;
const defKey=x=>[ROLES.indexOf(x.role),x.node!==undefined?N(x.node).ord*10000+(x.start||0):1e9+x.id];
const cmpDef=(a,b)=>{const A=defKey(a),B=defKey(b);return A[0]-B[0]||A[1]-B[1]};
function insertAfter(x,tgt){ // tgt와 같은 높이, tgt(와 그 밑줄들) 바로 다음
  x.par=parOf(tgt); x.grp=groupOfX(tgt);
  const sib=sibsOf(tgt).filter(y=>y!==x), i=sib.indexOf(tgt);
  x.pos=posBetween(tgt.pos??0,sib[i+1]?.pos);
}
function place(h){
  const tgt=S.at&&findE(S.at);
  if(tgt&&tgt.role==='방안'){ // 방안을 눌러 두면: 그 방안 안 맨 끝에 담고, 자리는 그 방안에 그대로(계속 칠하면 차례로 담김)
    h.par=keyOf(tgt); h.grp=groupOfX(tgt); h.pos=(kidsOf(keyOf(tgt)).filter(y=>y!==h).at(-1)?.pos??0)+1; return}
  if(tgt){insertAfter(h,tgt); S.at=keyOf(h); return}
  h.auto=true; h.par=autoParent(h); h.grp=h.par?groupOfX(findE(h.par)):N(h.node).grp;
  const sib=(h.par?kidsOf(h.par):rootsOf(h.grp)).filter(y=>y!==h), i=sib.findIndex(y=>cmpDef(y,h)>0);
  h.pos=i<0?posBetween(sib.at(-1)?.pos,null):posBetween(sib[i-1]?.pos,sib[i].pos);
  if(h.role==='방안'&&!isExt(h)) for(const o of S.hls) if(o!==h&&o.node===h.node&&!isExt(o)&&o.auto&&!parOf(o)&&o.role!=='방안'){o.par=keyOf(h);o.pos=(kidsOf(keyOf(h)).filter(y=>y!==o).at(-1)?.pos??0)+1}
}
// 자동 자리: 같은 원문 줄의 방안 밑 > ※ 줄이면 위 항목에 칠한 것 밑 > 그 사업 밑(역할 순서 자리)
function autoParent(h){
  if(isExt(h)){ if(h.ext.kind==='txt'&&h.role!=='방안'){const b=S.hls.find(o=>o!==h&&o.ext&&o.ext.kind==='txt'&&o.ext.m===h.ext.m&&o.ext.i===h.ext.i&&o.role==='방안'); if(b) return keyOf(b)} return null }
  if(h.role!=='방안'){const b=S.hls.find(o=>o!==h&&o.node===h.node&&!isExt(o)&&o.role==='방안'); if(b) return keyOf(b);}
  const pn=N(h.node).parentNode;
  if(pn){const hs=S.hls.filter(o=>o.node===pn); const b=hs.find(o=>o.role==='방안')||hs[0]; if(b) return keyOf(b);}
  return null;
}
function sortGroup(g){const go=list=>{list.sort(cmpDef).forEach((x,i)=>{x.pos=i+1;go(kidsOf(keyOf(x)))})}; go(rootsOf(g))}
function offsetIn(wrap,container,off){const r=document.createRange();r.selectNodeContents(wrap);r.setEnd(container,off);return r.toString().length}
// 칠하기: 마우스를 원문 밖(정리판·목차)에서 놓아도 원문에서 시작한 드래그면 칠함. 처리 뒤엔 선택을 늘 비움(남은 선택이 다음 클릭에 칠해지던 문제)
let downInSrc=false;
document.addEventListener('mousedown',()=>{downInSrc=false},true);
$('#src').addEventListener('mousedown',e=>{downInSrc=true});
document.addEventListener('mouseup',e=>{
  if(!downInSrc)return; downInSrc=false;
  const sel=getSelection();
  if(sel.isCollapsed&&e.target.classList?.contains('gut')){ // 여백 누르기 = 줄 전체
    const id=e.target.parentNode.dataset.node, len=NODE[id].text.length;
    const same=S.hls.find(h=>h.node===id&&h.start===0&&h.end===len&&h.role===S.pen);
    sel.removeAllRanges(); done(paint(id,0,len,same?'지우개':S.pen)); return;
  }
  if(S.pen==='지우개'&&sel.isCollapsed&&e.target.matches?.('#src mark.hl')){ hidePal(); removeE('h'+e.target.dataset.hl); return; }
  if(sel.isCollapsed||!sel.rangeCount)return;
  if(lastPT!=='mouse')return; // 터치·펜슬은 선택 위 팔레트로 칠함
  paintRange(clampToSrc(sel,e),S.pen);
});
function paintRange(rg,role){
  let last=null;
  document.querySelectorAll('#src .ln').forEach(l=>{
    const w=l.querySelector('.seg-wrap'); if(!rg.intersectsNode(w))return;
    const id=l.dataset.node, len=NODE[id].text.length;
    const s=w.contains(rg.startContainer)?offsetIn(w,rg.startContainer,rg.startOffset):(rg.comparePoint(w,0)>0?len:0);
    const en=w.contains(rg.endContainer)?offsetIn(w,rg.endContainer,rg.endOffset):(rg.comparePoint(w,w.childNodes.length)<0?0:len);
    const h=paint(id,s,en,role); if(h)last=h;
  });
  getSelection().removeAllRanges(); hidePal(); done(last);
}
// ── 터치·애플펜슬: 원문에서 글을 선택하면 그 위에 작은 팔레트 ──
let lastPT='mouse';
document.addEventListener('pointerdown',e=>{lastPT=e.pointerType||'mouse'},true);
const srcSel=()=>{const s=getSelection(); if(!s.rangeCount||s.isCollapsed)return null; const r=s.getRangeAt(0); return $('#src').contains(r.commonAncestorContainer)?r:null};
// 팔레트 하나를 두 가지로 씀: ① 새로 선택한 글 칠하기 ② 이미 칠한 곳 누르면 색 바꾸기·지우기
let palT=0, palMode=null;
function pal(){let p=$('#selpal'); if(p)return p; p=document.createElement('div');p.id='selpal';document.body.appendChild(p);
  p.innerHTML=ROLES.map(x=>`<button data-r="${x}" style="--pc:var(--c-${x});--pd:var(--d-${x})">${FULL[x]}</button>`).join('')+`<button data-r="지우개">지우개</button>`;
  p.addEventListener('pointerdown',ev=>ev.preventDefault()); // 누를 때 선택이 풀리지 않게
  p.addEventListener('click',ev=>{const b=ev.target.closest('button'); if(!b)return; const r=b.dataset.r;
    if(palMode&&palMode.kind==='mark'){const o=findE('h'+palMode.id); hidePal(); if(!o)return;
      if(r==='지우개') return removeE('h'+o.id);
      o.role=r; save(); renderSrc(); renderPaper(); renderDocMarks(); flashEntry(o.id); return;}
    const rr=srcSel(); if(rr){S.pen=r; renderPens(); paintRange(rr,r)} else {const dr=docSel(); if(dr){S.pen=r; renderPens(); paintDoc(dr,r)}}});
  return p;}
function showPal(R,mode,cur){const p=pal(); palMode=mode; p.style.display='flex';
  p.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.r===cur));
  // 선택 아래(아이패드 복사·찾아보기 메뉴가 위에 떠서). 끝 손잡이와 겹치지 않게 26px 띄우고, 아래 공간이 없으면 화면 아래에 붙임
  const h=p.offsetHeight||50; let top=R.bottom+26; if(top+h>innerHeight-10) top=innerHeight-h-14; p.style.top=top+'px';
  p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,R.left+R.width/2-p.offsetWidth/2))+'px';}
document.addEventListener('selectionchange',()=>{clearTimeout(palT); palT=setTimeout(()=>{
  const r=srcSel()||docSel(); if(!r){ if(!palMode||palMode.kind==='sel') hidePal(); return }
  if(lastPT==='mouse'){hidePal();return}
  showPal(r.getBoundingClientRect(),{kind:'sel'},null);
},180)});
function hidePal(){const p=$('#selpal'); if(p)p.style.display='none'; palMode=null}
// 이미 칠한 곳 누르기(선택 없이) → 그 칠 아래 팔레트
$('#src').addEventListener('click',e=>{const m=e.target.closest('mark.hl'); if(!m||srcSel()||S.pen==='지우개')return;
  const o=findE('h'+m.dataset.hl); if(!o)return;
  const rs=[...document.querySelectorAll(`#src mark.hl[data-hl="${m.dataset.hl}"]`)].map(x=>x.getBoundingClientRect());
  const R={left:Math.min(...rs.map(r=>r.left)),right:Math.max(...rs.map(r=>r.right)),bottom:Math.max(...rs.map(r=>r.bottom))}; R.width=R.right-R.left;
  showPal(R,{kind:'mark',id:o.id},o.role);
  document.querySelectorAll('#src mark.hl.sel').forEach(x=>x.classList.remove('sel')); document.querySelectorAll(`#src mark.hl[data-hl="${o.id}"]`).forEach(x=>x.classList.add('sel'));});
document.addEventListener('pointerdown',e=>{if(palMode&&palMode.kind==='mark'&&!e.target.closest('#selpal')&&!e.target.closest('mark.hl')){hidePal();document.querySelectorAll('#src mark.hl.sel').forEach(x=>x.classList.remove('sel'))}});
$('#src').addEventListener('scroll',hidePal);
// 원문 밖에서 놓으면: 선택 끝을 '원문 안, 마우스와 같은 높이'로 당겨 옴(밖으로 넘어간 만큼 아래·위 줄이 통째로 칠해지던 문제)
function clampToSrc(sel,e){
  const R=$('#src').getBoundingClientRect(), rg=sel.getRangeAt(0);
  if(e.clientX>=R.left&&e.clientX<=R.right&&e.clientY>=R.top&&e.clientY<=R.bottom) return rg;
  const x=e.clientX>R.right?R.right-36:e.clientX<R.left?R.left+42:e.clientX, y=Math.max(R.top+6,Math.min(R.bottom-6,e.clientY));
  const cp=document.caretRangeFromPoint(x,y); if(!cp||!$('#src').contains(cp.startContainer)) return rg;
  const out=document.createRange(); out.setStart(sel.anchorNode,sel.anchorOffset); out.collapse(true);
  if(out.comparePoint(cp.startContainer,cp.startOffset)<0) out.setStart(cp.startContainer,cp.startOffset); else out.setEnd(cp.startContainer,cp.startOffset);
  return out;
}
$('#src').addEventListener('dragstart',e=>e.preventDefault()); // 선택한 글자를 끌어 옮기는 기본 동작 막기
function done(h){ // 다른 세부과제(이어 붙은 칸)에서 칠했으면 정리판도 그 세부과제로
  if(h){const tk=N(h.node).task; if(tk&&tk!==S.task){S.task=tk; S.at=null; renderToc(); renderTabs()}}
  save();renderSrc();renderPaper();renderDocMarks();if(h)flashEntry(h.id)}
function flashEntry(id){const k=String(id)[0]==='h'||String(id)[0]==='m'?String(id):'h'+id; const el=document.querySelector(`.en[data-id="${k}"]`)||document.querySelector(`#paper [data-hid="${k}"]`);if(!el)return;el.scrollIntoView({block:'nearest',behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}

// ── 정리판: 줄 순서 = 내가 둔 순서(pos). '역할 순서로 정리' 단추를 누를 때만 정렬 ──
const groupsOf=t=>[t.code,...t.biz.map(b=>b.id)];
const findE=key=>key&&(key[0]==='h'?S.hls.find(h=>h.id==key.slice(1)):S.mine.find(m=>m.id==key.slice(1)));
const dispText=h=>h.edit??h.text; // 칠한 글자 그대로(용어 이름을 앞에 붙이던 규칙 뺌)
function tree(t){
  const E={}, out={};
  for(const g of groupsOf(t)){const rows=[];
    const walk=(x,d)=>{const k=keyOf(x), isH=x.node!==undefined;
      const e=E[k]={key:k,role:x.role,text:isH?dispText(x):x.text,mine:!isH,edited:isH&&x.edit!=null,depth:d,grp:g,par:parOf(x),ref:x};
      rows.push(e); kidsOf(k).forEach(c=>walk(c,d+1))};
    rootsOf(g).forEach(x=>walk(x,0)); out[g]=rows;}
  return {E,out};
}
const numOf=i=>S.num==='none'?'':S.num==='1.'?`${i+1}. `:S.num==='가.'?`${'가나다라마바사아자차카타파하'[i]}. `:String(i+1).padStart(2,'0')+' ';
const short=s=>s.length>12?s.slice(0,12)+'…':s;
let T=null;
function renderPaper(){
  const t=task(), P=$('#paper'); document.body.classList.toggle('cardv',S.view==='card');
  T=tree(t); const {E,out}=T;
  if(S.at&&!E[S.at]) S.at=null;
  const sb=g=>`<button class="sortbtn" data-g="${g}">역할 순서로 정리</button>`;
  let h=`<h1>${t.code} ${esc(t.title)}</h1><div class="sub1">p.${t.page}${out[t.code].length>1?sb(t.code):''}</div>`;
  const all=groupsOf(t).flatMap(g=>out[g]);
  if(S.view==='card'){ // 방안 하나 = 카드 하나. 그 방안 밑에 넣은 줄들이 역할 칸으로. 방안 밑이 아닌 줄은 '공통' 카드
    const ROWS=[['배경','배경','배경'],['정의','정의','정의'],['구체','구체적 방안','방안'],['교실','교실 활용','교실'],['경험','경험','경험'],['효과','효과','효과']];
    const desc=rk=>{const o=[];const go=k=>kidsOf(k).forEach(c=>{const ck=keyOf(c),e=E[ck];if(!e)return;o.push({row:e.role==='방안'?'구체':e.role,text:e.text,mine:e.mine,key:ck,pre:e.par!==rk?short(E[e.par]?.text||''):''});go(ck)});go(rk);return o};
    const card=(head,list)=>{const rows=ROWS.map(([r,label,c])=>{const es=list.filter(x=>x.row===r);if(!es.length)return '';
      return `<tr style="--rc:var(--c-${c});--rd:var(--d-${c})"><th>${label}</th><td>${es.map(x=>`<div class="${x.mine?'mine':''}" data-hid="${x.key}">${x.pre?`<span class="pp">${esc(x.pre)} ▸</span> `:''}<span class="et">${entBody(E[x.key])}</span></div>`).join('')}</td></tr>`}).join('');
      return `<div class="bcard">${head}${rows?`<table class="card">${rows}</table>`:''}</div>`};
    if(!all.length) h+=`<div class="empty">칠한 것 없음</div>`;
    let bi=0;
    for(const g of groupsOf(t)){
      const roots=out[g].filter(e=>e.depth===0); if(!roots.length)continue; const isBiz=g!==t.code;
      if(isBiz) h+=`<h3>${numOf(bi++)}${esc(NODE[g].title)}</h3>`;
      const others=roots.filter(e=>e.role!=='방안'), bans=roots.filter(e=>e.role==='방안');
      h+=`<div class="cards">`;
      if(others.length) h+=card(`<div class="bh common">${isBiz?'사업 공통':'세부과제 공통'}</div>`,others.flatMap(e=>[{row:e.role,text:e.text,mine:e.mine,key:e.key,pre:''},...desc(e.key)]));
      bans.forEach(b=>h+=card(`<div class="bh ${b.mine?'mine':''}" data-hid="${b.key}" style="--rc:var(--c-방안);--rd:var(--d-방안)"><span class="tg">방안</span><span class="et">${entBody(b)}</span></div>`,desc(b.key)));
      h+=`</div>`;
    }
    P.innerHTML=h; renderAt(); renderMemoTools(); hydrateImgs(); return;
  }
  if(!all.length) h+=`<div class="empty">칠한 것 없음</div>`;
  let bi=0;
  for(const g of groupsOf(t)){
    const es=out[g]; const isBiz=g!==t.code;
    if(isBiz){ if(!es.length){continue} h+=`<h3>${numOf(bi++)}${esc(NODE[g].title)}${es.length>1?sb(g):''}</h3>`; }
    h+=`<div class="grp" data-g="${g}">`+es.map(e=>`<div class="en ${e.mine?'mine':''} ${e.edited?'edited':''} ${S.at===e.key?'at':''}" data-id="${e.key}" style="--lv:${e.depth};--rc:var(--c-${e.role});--rd:var(--d-${e.role})"><span class="grip" title="끌어서 옮기기"></span><span class="tag">${FULL[e.role]}</span><span class="et" ${S.memo||isImg(e)?'':'contenteditable="true" spellcheck="false"'}>${entBody(e)}</span><button class="xx" title="삭제">×</button></div>`).join('')+
      (es.length?`<button class="add" data-g="${g}">+ 쓰기</button>`:'')+`</div>`;
  }
  P.innerHTML=h; renderAt(); renderMemoTools(); hydrateImgs();
}
// 넣을 자리 표시(줄 밑 막대 + 화면 아래 알림)
function renderAt(){
  document.querySelectorAll('#paper .en.at').forEach(x=>x.classList.remove('at'));
  const el=S.at&&document.querySelector(`#paper .en[data-id="${S.at}"]`); const inside=!!(T&&T.E[S.at]&&T.E[S.at].role==='방안'); el&&el.classList.add('at'); el&&el.classList.toggle('in',inside);
  let b=$('#pinbar'); const e=S.at&&T&&T.E[S.at];
  if(!e||S.view==='card'){b&&b.remove();return}
  if(!b){b=document.createElement('div');b.id='pinbar';document.body.appendChild(b)}
  b.style.setProperty('--rc',`var(--c-${e.role})`); b.style.setProperty('--rd',`var(--d-${e.role})`);
  b.innerHTML=`<span>넣을 자리</span><b>${esc(short(e.text||' '))}</b><span>${e.role==='방안'?'안':'밑'}</span><button title="풀기 Esc">×</button>`;
  b.querySelector('button').onclick=()=>{S.at=null;save();renderAt()};
}
$('#paper').addEventListener('focusin',e=>{const en=e.target.closest('.en'); if(!en)return; S.at=en.dataset.id; save(); renderAt()});
$('#paper').addEventListener('input',e=>{
  const en=e.target.closest('.en'); if(!en)return; const o=findE(en.dataset.id), v=e.target.innerText.replace(/\n/g,' ');
  if(en.dataset.id[0]==='h'){o.edit=v===o.text?null:v; en.classList.toggle('edited',o.edit!=null)} else o.text=v; save();
});
// 지우면 그 밑의 줄들은 지운 줄 자리로 한 칸 올라감
function removeE(key){
  const o=findE(key); if(!o)return; const g=groupOfX(o), p=parOf(o);
  kidsOf(key).forEach((k,i)=>{k.par=p; k.grp=g; k.pos=(o.pos??0)+(i+1)*1e-3});
  if(S.at===key) S.at=null;
  if(key[0]==='h') S.hls=S.hls.filter(h=>keyOf(h)!==key); else S.mine=S.mine.filter(m=>keyOf(m)!==key);
  save(); renderSrc(); renderPaper(); renderDocMarks();
}
function newMineAfter(tgt,role){const m={id:nid(),role,text:'',par:null,grp:null,pos:null}; S.mine.push(m); insertAfter(m,tgt); S.at=keyOf(m); save(); renderPaper(); focusE(keyOf(m))}
$('#paper').addEventListener('click',e=>{
  if(e.target.closest('.xx')) return removeE(e.target.closest('.en').dataset.id);
  if(e.target.classList.contains('sortbtn')){sortGroup(e.target.dataset.g); save(); renderPaper(); return}
  if(e.target.classList.contains('add')){const g=e.target.dataset.g, r=rootsOf(g); const m={id:nid(),role:S.pen==='지우개'?'교실':S.pen,text:'',par:null,grp:g,pos:(r.at(-1)?.pos??0)+1}; S.mine.push(m); S.at=keyOf(m); save(); renderPaper(); focusE(keyOf(m)); return}
  if(e.target.classList.contains('tag')) return openRoleMenu(e.target);
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.at){S.at=null;save();document.activeElement?.blur?.();renderAt()}});
// 한글을 쓰는 중(조합 중)엔 Tab·Enter·화살표가 'Process'로 들어와 씹힘 → 실제 키(e.code)를 기억했다가 조합이 끝나면 처리
let pendingKey=null;
const KEYS={Tab:'Tab',Enter:'Enter',NumpadEnter:'Enter',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',Backspace:'Backspace'};
$('#paper').addEventListener('keydown',e=>{
  if((e.isComposing||e.keyCode===229)&&KEYS[e.code]&&e.code!=='Backspace'){e.preventDefault(); pendingKey={key:KEYS[e.code],shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,target:e.target}; return;}
  paperKey(e);
},true);
$('#paper').addEventListener('compositionend',()=>{if(!pendingKey)return; const k=pendingKey; pendingKey=null; setTimeout(()=>paperKey({...k,preventDefault(){}}),0)});
function paperKey(e){
  const en=e.target.closest&&e.target.closest('.en'); if(!en)return; const key=en.dataset.id, o=findE(key), t=task(); if(!o)return;
  const redo=()=>{save(); renderPaper(); focusE(key); flashEntry(key)};
  if(e.key==='Enter'){e.preventDefault(); newMineAfter(o,o.role);}
  else if(e.key==='Tab'&&!e.shiftKey){e.preventDefault(); const sb=sibsOf(o), i=sb.indexOf(o); if(i>0){const p=sb[i-1]; o.par=keyOf(p); o.grp=groupOfX(p); o.pos=(kidsOf(keyOf(p)).filter(y=>y!==o).at(-1)?.pos??0)+1; redo()}}
  else if(e.key==='Tab'&&e.shiftKey){e.preventDefault(); const p=parOf(o); if(p){insertAfter(o,findE(p)); redo()}}
  else if(e.key==='Backspace'&&!(e.target.innerText||'').trim()){e.preventDefault(); removeE(key);}
  else if(e.ctrlKey&&e.shiftKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault(); const sb=sibsOf(o), i=sb.indexOf(o), j=i+(e.key==='ArrowUp'?-1:1);
    if(j>=0&&j<sb.length){sb[i]=sb[j];sb[j]=o; sb.forEach((x,k)=>x.pos=k+1); redo()}}
  else if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault(); const gs=groupsOf(t), i=gs.indexOf(groupOfX(o)), j=Math.max(0,Math.min(gs.length-1,i+(e.key==='ArrowUp'?-1:1))); o.par=null; o.grp=gs[j]; o.pos=(rootsOf(gs[j]).filter(y=>y!==o).at(-1)?.pos??0)+1; redo();}

}
// 이름표 누르면: 역할 바꾸기 + 원문 위치
function openRoleMenu(tag){
  closeRoleMenu(); const key=tag.closest('.en').dataset.id, o=findE(key); if(!o)return;
  const m=document.createElement('div'); m.id='rolemenu';
  m.innerHTML=ROLES.map(r=>`<button data-r="${r}" class="${o.role===r?'on':''}" style="--rc:var(--c-${r});--rd:var(--d-${r})"><i></i>${FULL[r]}</button>`).join('')+(o.node?`<hr><button data-src="1">원문 위치</button>`:'');
  document.body.appendChild(m); const R=tag.getBoundingClientRect(); // 화면 아래가 모자라면 위로 펼침
  m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,R.left))+'px'; m.style.top=(R.bottom+4+m.offsetHeight>innerHeight-8?Math.max(8,R.top-4-m.offsetHeight):R.bottom+4)+'px';
  m.onclick=ev=>{const b=ev.target.closest('button'); if(!b)return;
    if(b.dataset.r){o.role=b.dataset.r; save(); renderPaper(); renderSrc(); flashEntry(key)}
    else if(o.ext) openDoc(o.ext.m,o.ext.p,'h'+o.id);
    else {TABS.cur='src';saveTabs();showCur(); const l=document.querySelector(`#src .ln[data-node="${o.node}"]`); if(l){l.scrollIntoView({block:'center',behavior:'smooth'});l.classList.remove('flash');void l.offsetWidth;l.classList.add('flash')}}
    closeRoleMenu()};
}
function closeRoleMenu(){$('#rolemenu')?.remove()}
document.addEventListener('mousedown',e=>{if(!e.target.closest('#rolemenu')&&!e.target.classList.contains('tag'))closeRoleMenu()});
// ── 끌어서 옮기기: 위아래=자리, 좌우=위계(오른쪽으로 끌면 윗줄 밑으로) ──
let D=null;
$('#paper').addEventListener('pointerdown',e=>{
  const g=e.target.closest('.grip'); if(!g)return; e.preventDefault(); try{g.setPointerCapture(e.pointerId)}catch(_){}
  const key=g.closest('.en').dataset.id, me=T.E[key];
  const sub=new Set([key]); (function add(k){kidsOf(k).forEach(c=>{sub.add(keyOf(c));add(keyOf(c))})})(key);
  document.querySelectorAll('#paper .en').forEach(r=>{if(sub.has(r.dataset.id))r.classList.add('dragging')});
  const r0=document.querySelector('#paper .en'); // 한 칸 들여쓰기 폭 재기: 깊이 0·1 가짜 줄
  const mk=lv=>{const q=r0.cloneNode(true);q.style.setProperty('--lv',lv);q.style.visibility='hidden';q.style.position='absolute';r0.parentNode.appendChild(q);const x=q.querySelector('.tag').getBoundingClientRect().left;q.remove();return x};
  const base=mk(0), ind=mk(1)-base;
  let line=document.createElement('div'); line.id='dropline'; document.body.appendChild(line);
  D={key,me,sub,ind:Math.max(ind,8),base,x0:e.clientX,drop:null,line}; document.body.classList.add('dragmode');
});
addEventListener('pointermove',e=>{
  if(!D)return;
  const rows=[...document.querySelectorAll('#paper .en')].filter(r=>!D.sub.has(r.dataset.id)).map(r=>({el:r,e:T.E[r.dataset.id],R:r.getBoundingClientRect()}));
  let i=rows.findIndex(r=>e.clientY<r.R.top+r.R.height/2); if(i<0)i=rows.length;
  let prev=rows[i-1]||null, next=rows[i]||null, grp;
  if(prev&&next&&prev.e.grp!==next.e.grp){ if(e.clientY>(prev.R.bottom+next.R.top)/2){prev=null;grp=next.e.grp} else {next=null;grp=prev.e.grp} }
  else grp=(prev||next||{e:{grp:D.me.grp}}).e.grp;
  if(prev&&prev.e.grp!==grp)prev=null; if(next&&next.e.grp!==grp)next=null;
  const maxD=prev?prev.e.depth+1:0, minD=next?Math.min(next.e.depth,maxD):0;
  const want=D.me.depth+Math.round((e.clientX-D.x0)/D.ind), d=Math.max(minD,Math.min(maxD,want));
  const y=prev?prev.R.bottom+1:(next?next.R.top-3:0), right=document.querySelector('#paper').getBoundingClientRect().right-20;
  Object.assign(D.line.style,{top:y+'px',left:(D.base+d*D.ind)+'px',width:Math.max(40,right-(D.base+d*D.ind))+'px'});
  D.drop={prev:prev&&prev.e,grp,d};
});
const endDrag=()=>{
  if(!D)return; const {key,drop,line}=D; D=null; line.remove(); document.body.classList.remove('dragmode');
  document.querySelectorAll('#paper .en.dragging').forEach(r=>r.classList.remove('dragging'));
  if(!drop)return; const o=findE(key);
  if(drop.prev&&drop.d===drop.prev.depth+1){ o.par=drop.prev.key; o.grp=drop.grp; o.pos=(kidsOf(drop.prev.key).filter(y=>y!==o)[0]?.pos??1)-1; }
  else if(drop.prev){ let a=drop.prev; while(a.depth>drop.d) a=T.E[a.par]; insertAfter(o,findE(a.key)); }
  else { o.par=null; o.grp=drop.grp; o.pos=(rootsOf(drop.grp).filter(y=>y!==o)[0]?.pos??1)-1; }
  save(); renderPaper(); flashEntry(key);
};
addEventListener('pointerup',endDrag); addEventListener('pointercancel',endDrag);
// 아이패드: 손잡이는 줄을 꾹(0.4초) 눌렀을 때만 보임. 다른 곳 누르면 숨김
let holdT=0, holdXY=null;
$('#paper').addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||e.target.closest('.grip'))return;
  const en=e.target.closest('.en'); clearTimeout(holdT);
  if(!en){document.body.classList.remove('grips');return}
  holdXY=[e.clientX,e.clientY];
  holdT=setTimeout(()=>{document.body.classList.add('grips');document.querySelectorAll('#paper .en.held').forEach(x=>x.classList.remove('held'));en.classList.add('held')},400);
});
$('#paper').addEventListener('pointermove',e=>{if(holdXY&&Math.hypot(e.clientX-holdXY[0],e.clientY-holdXY[1])>10){clearTimeout(holdT);holdXY=null}});
$('#paper').addEventListener('pointerup',()=>{clearTimeout(holdT);holdXY=null});
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&!e.target.closest('#paper .en')&&!e.target.closest('.grip')){document.body.classList.remove('grips');document.querySelectorAll('#paper .en.held').forEach(x=>x.classList.remove('held'))}},true);
// ── 암기 모드: 정리판·카드 글자에 가림판. 가림은 글자 위치가 아니라 '글자 + 그 줄에서 몇 번째'로 기억(줄을 고쳐도 따라옴) ──
const OPEN=new Set(); let curMask=null, pendSel=null;
const mstat=k=>S.mstat[k]||(S.mstat[k]={o:0,d:0,x:0});
const heat=k=>{const m=S.mstat[k]; if(!m)return 0; const bad=m.x*2+m.d; return bad>=4?3:bad>=2?2:bad>=1?1:0};
function nthIndex(t,sub,n){let i=-1;for(let k=0;k<=n;k++){i=t.indexOf(sub,i+1);if(i<0)return -1}return i}
function maskedHTML(key,role,text){
  const span=(mid,t)=>{const k=key+'|'+mid; return `<span class="mk ${OPEN.has(k)?'open':''} h${heat(k)}" data-k="${key}" data-m="${esc(mid)}">${esc(t)}</span>`};
  if(S.maskRoles[role]) return span('*',text);
  const ps=(S.masks[key]||[]).map(m=>{const i=nthIndex(text,m.t,m.n);return i<0?null:{s:i,e:i+m.t.length,mid:m.t+'#'+m.n}}).filter(Boolean).sort((a,b)=>a.s-b.s);
  let out='',p=0; for(const q of ps){ if(q.s<p)continue; out+=esc(text.slice(p,q.s))+span(q.mid,text.slice(q.s,q.e)); p=q.e } return out+esc(text.slice(p));
}
const entText=key=>{const o=findE(key); return o?(o.node!==undefined?dispText(o):o.text):''};
function addMask(key,s,e){const t=entText(key), sub=t.slice(s,e).trim(); if(!sub)return; const s2=t.indexOf(sub,s);
  let n=0,i=-1; while((i=t.indexOf(sub,i+1))>=0&&i<s2)n++;
  const L=S.masks[key]||(S.masks[key]=[]); if(!L.some(m=>m.t===sub&&m.n===n)) L.push({t:sub,n}); save(); renderPaper()}
function delMask(key,mid){const [t,n]=[mid.slice(0,mid.lastIndexOf('#')),+mid.slice(mid.lastIndexOf('#')+1)]; S.masks[key]=(S.masks[key]||[]).filter(m=>!(m.t===t&&m.n===n)); save(); renderPaper()}
// 낱말 톡: 누른 자리의 낱말(띄어쓰기·문장부호로 가름)
const SEP=/[\s,.()\[\]「」『』'"‘’“”:;~→▸\/]/; // 가운뎃점(·)은 낱말을 잇는 거라 안 가름
function wordAt(et,x,y){const cp=document.caretRangeFromPoint?document.caretRangeFromPoint(x,y):null; if(!cp||!et.contains(cp.startContainer))return null;
  const off=offsetIn(et,cp.startContainer,cp.startOffset), t=et.textContent; let s=off,e=off; while(s>0&&!SEP.test(t[s-1]))s--; while(e<t.length&&!SEP.test(t[e]))e++; return e>s?[s,e]:null}
const keyOfEt=et=>(et.closest('[data-id]')||et.closest('[data-hid]'))?.dataset[et.closest('[data-id]')?'id':'hid'];
$('#paper').addEventListener('click',e=>{
  if(!S.memo)return;
  const mk=e.target.closest('.mk');
  if(mk){ const k=mk.dataset.k+'|'+mk.dataset.m;
    if(S.memoSet){ if(mk.dataset.m!=='*') delMask(mk.dataset.k,mk.dataset.m); return }
    if(OPEN.has(k)){OPEN.delete(k); curMask=null} else {OPEN.add(k); curMask=k}
    mk.classList.toggle('open',OPEN.has(k)); memoBar(); return }
  const et=e.target.closest('.et'); if(!et||!S.memoSet||!getSelection().isCollapsed)return;
  const w=wordAt(et,e.clientX,e.clientY); if(w) addMask(keyOfEt(et),w[0],w[1]);
});
// 드래그로 가리기: 마우스는 바로, 터치는 화면 아래 '가리기' 막대(애플 메뉴에 안 덮이게)
function selInEt(){const s=getSelection(); if(!s.rangeCount||s.isCollapsed)return null; const r=s.getRangeAt(0); const et=(r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentNode).closest?.('#paper .et'); if(!et)return null;
  return {key:keyOfEt(et),s:offsetIn(et,r.startContainer,r.startOffset),e:offsetIn(et,r.endContainer,r.endOffset)}}
$('#paper').addEventListener('mouseup',()=>{if(!S.memo||!S.memoSet||lastPT!=='mouse')return; const q=selInEt(); if(q){getSelection().removeAllRanges(); addMask(q.key,q.s,q.e)}});
document.addEventListener('selectionchange',()=>{if(!S.memo||!S.memoSet||lastPT==='mouse')return; pendSel=selInEt(); memoBar()});
function memoBar(){let b=$('#memobar'); if(!S.memo){b&&b.remove();return}
  if(!b){b=document.createElement('div');b.id='memobar';document.body.appendChild(b);
    b.addEventListener('pointerdown',ev=>ev.preventDefault());
    b.addEventListener('click',ev=>{const t=ev.target.closest('button'); if(!t)return;
      if(t.dataset.a==='mask'&&pendSel){const q=pendSel; pendSel=null; getSelection().removeAllRanges(); addMask(q.key,q.s,q.e)}
      else if(t.dataset.a&&curMask){const m=mstat(curMask); m[t.dataset.a]++; m.last=Date.now(); OPEN.delete(curMask); curMask=null; save(); renderPaper()}
      memoBar()})}
  if(S.memoSet&&pendSel){b.innerHTML=`<button data-a="mask">가리기</button>`; b.style.display='flex'}
  else if(!S.memoSet&&curMask){b.innerHTML=`<button data-a="o" class="o">○</button><button data-a="d" class="d">△</button><button data-a="x" class="x">×</button>`; b.style.display='flex'}
  else b.style.display='none'}
function renderMemoTools(){
  const M=$('#memotools'); document.body.classList.toggle('memo',!!S.memo); document.body.classList.toggle('memoset',!!(S.memo&&S.memoSet));
  $('#memoBtn').classList.toggle('on',!!S.memo);
  if(!S.memo){M.innerHTML='';memoBar();return}
  const all=[...document.querySelectorAll('#paper .mk')], st=all.map(x=>S.mstat[x.dataset.k+'|'+x.dataset.m]).filter(Boolean);
  const sum=k=>st.reduce((a,m)=>a+m[k],0);
  M.innerHTML=`<div class="seg"><button data-a="set" class="${S.memoSet?'on':''}">가림 정하기</button><button data-a="go" class="${S.memoSet?'':'on'}">외우기</button></div>
    <div class="rch">${ROLES.map(r=>`<button data-r="${r}" class="${S.maskRoles[r]?'on':''}" style="--pc:var(--c-${r});--pd:var(--d-${r})">${FULL[r]}</button>`).join('')}</div>
    ${S.memoSet?'':`<button data-a="open">다 보기</button><button data-a="close">다 가리기</button>`}
    <span class="cnt">가림 ${all.length}${st.length?` · ○ ${sum('o')} △ ${sum('d')} × ${sum('x')}`:''}</span>`;
  memoBar();
}
$('#memotools').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.r){S.maskRoles[b.dataset.r]=!S.maskRoles[b.dataset.r]}
  else if(b.dataset.a==='set'){S.memoSet=true; OPEN.clear(); curMask=null}
  else if(b.dataset.a==='go'){S.memoSet=false; pendSel=null}
  else if(b.dataset.a==='open'){document.querySelectorAll('#paper .mk').forEach(x=>OPEN.add(x.dataset.k+'|'+x.dataset.m))}
  else if(b.dataset.a==='close'){OPEN.clear(); curMask=null}
  save(); renderPaper()});
$('#memoBtn').onclick=()=>{S.memo=!S.memo; OPEN.clear(); curMask=null; pendSel=null; S.at=null; save(); renderPaper()};
function focusE(key){const el=document.querySelector(`.en[data-id="${key}"] .et`);if(!el)return;el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
// 꼬리표: 커서 대면 보임
const tip=$('#tip');
$('#paper').addEventListener('mouseover',e=>{const en=e.target.closest('.en');if(!en){tip.classList.remove('on');return}
  const o=findE(en.dataset.id); if(!o)return;
  tip.textContent=tipText(en.dataset.id,o);
  const r=en.getBoundingClientRect(); tip.style.left=Math.min(innerWidth-140,r.right-10)+'px'; tip.style.top=(r.top-24)+'px'; tip.classList.add('on');});
$('#paper').addEventListener('mouseleave',()=>tip.classList.remove('on'));
$('#desk').addEventListener('scroll',()=>tip.classList.remove('on'));

// ── 보기·판·스타일 ──
$('#viewSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.view=b.dataset.v;save();applyUI();renderPaper()};
$('#tuneBtn').onclick=()=>{$('#tune').classList.toggle('open');$('#stylep').classList.remove('open')};
$('#styleBtn').onclick=()=>{$('#stylep').classList.toggle('open');$('#tune').classList.remove('open')};
document.querySelectorAll('.panel .seg').forEach(sg=>sg.onclick=e=>{const b=e.target.closest('button');if(!b)return;S[sg.dataset.k]=b.dataset.v;save();applyUI();renderPaper()});
document.querySelectorAll('input[data-s]').forEach(r=>r.oninput=()=>{S[r.dataset.s]=+r.value;save();applyUI()});
function fillFonts(list){document.querySelectorAll('.fsel').forEach(sel=>{const k=sel.dataset.f; sel.innerHTML=(k==='font'?'':`<option value="">본문과 같게</option>`)+list.map(([n,f])=>`<option value="${esc(f)}" ${f===S[k]?'selected':''}>${esc(n)}</option>`).join('')})}
fillFonts(FONTS);
document.querySelectorAll('.fsel').forEach(sel=>sel.onchange=()=>{S[sel.dataset.f]=sel.value;save();applyUI()});
$('#localFonts').onclick=async()=>{
  try{const fs=await window.queryLocalFonts(); const fam=[...new Set(fs.map(f=>f.family))].sort((a,b)=>a.localeCompare(b,'ko'));
    fillFonts([...FONTS,...fam.map(f=>[f,`'${f}'`])]); $('#localFonts').textContent=`글꼴 ${fam.length}개`;}
  catch(err){$('#localFonts').textContent='불러오기 막힘'}
};
$('#resetAll').onclick=()=>{if(!confirm('칠한 것과 쓴 줄을 모두 지울까요? 다른 기기에서도 지워집니다.'))return; S.hls=[];S.mine=[];S.masks={};S.mstat={};save();renderAll();renderDocMarks()};
$('#pairBtn').onclick=()=>showPairQR();
$('#logoutBtn').onclick=()=>{try{localStorage.removeItem(TOKEN_KEY)}catch(_){}; token=''; setSync(''); $('#tune').classList.remove('open'); showLogin()};
$('#printBtn').onclick=()=>{
  let st=$('#pgsize'); if(!st){st=document.createElement('style');st.id='pgsize';document.head.appendChild(st)}
  st.textContent=`@media print{@page{size:A4 ${S.view==='card'?'landscape':'portrait'};margin:${S.margin}mm}}`; print();
};
const darkMQ=matchMedia('(prefers-color-scheme: dark)'); darkMQ.addEventListener?.('change',()=>applyUI());
function applyUI(){
  const dark=S.theme==='dark'||(S.theme!=='light'&&darkMQ.matches); document.documentElement.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#22211E':'#F7F6F2');
  const app=$('#app'); app.className='app '+S.layout; document.body.classList.toggle('B-on',S.layout==='B');
  document.body.classList.toggle('fill',S.mark==='fill');document.body.classList.toggle('half',S.mark==='half');
  document.body.classList.toggle('page',S.paperMode==='page');document.body.classList.toggle('flow',S.paperMode==='flow');
  document.body.classList.toggle('sug',S.sug==='on');
  document.querySelectorAll('.panel .seg').forEach(sg=>sg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',S[sg.dataset.k]===b.dataset.v)));
  $('#viewSeg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.view));
  const R=document.documentElement.style; R.setProperty('--doc-font',S.font); R.setProperty('--h1-font',S.h1font||'var(--doc-font)'); R.setProperty('--h3-font',S.h3font||'var(--doc-font)'); R.setProperty('--h1-size',S.h1size+'pt'); R.setProperty('--h3-size',S.h3size+'pt'); R.setProperty('--doc-size',S.size+'pt'); R.setProperty('--doc-lh',S.lh); R.setProperty('--ind',S.ind+'em'); R.setProperty('--margin',S.margin+'mm');
  document.querySelectorAll('input[data-s]').forEach(r=>{r.value=S[r.dataset.s]; $('#o-'+r.dataset.s).textContent=['size','h1size','h3size'].includes(r.dataset.s)?S[r.dataset.s]+'pt':r.dataset.s==='margin'?S.margin+'mm':r.dataset.s==='ind'?S.ind+'em':S.lh});
  fitZoom();
}
function fitZoom(){const d=$('#desk'); const w=S.view==='card'?1123:794; document.documentElement.style.setProperty('--z',Math.min(1,(d.clientWidth-40)/w).toFixed(3))}
new ResizeObserver(fitZoom).observe($('#desk'));
function renderAll(){renderPens();renderToc();renderSrc();renderPaper();applyUI();renderTabs()}
// ═══════════════ 깃허브 연결: 토큰·읽기·쓰기 (비공개 저장소 mindm1ner/1mok-data) ═══════════════
const REPO='mindm1ner/1mok-data', API='https://api.github.com', TOKEN_KEY='ilmok-token';
let token=(()=>{try{return localStorage.getItem(TOKEN_KEY)||''}catch(_){return ''}})();
const encP=p=>p.split('/').map(encodeURIComponent).join('/');
const ghH=(x={})=>({Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...x});
async function gh(path,opt={}){
  const r=await fetch(`${API}/repos/${REPO}${path}`,{...opt,headers:ghH(opt.headers),cache:'no-store'});
  if(!r.ok){const e=new Error(`깃허브 ${r.status}`);e.status=r.status;throw e}
  return r.status===204?null:r.json();
}
function u8b64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
const strB64=s=>u8b64(new TextEncoder().encode(s));
const b64str=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function ghFile(path){
  try{const j=await gh('/contents/'+encP(path)); let b=j.content; if(!b&&j.sha) b=(await gh('/git/blobs/'+j.sha)).content; return {text:b?b64str(b):'',sha:j.sha}}
  catch(e){if(e.status===404)return null; throw e}
}
const ghPut=(path,b64,sha,msg)=>gh('/contents/'+encP(path),{method:'PUT',body:JSON.stringify({message:msg,content:b64,...(sha?{sha}:{})})});
// 자료 PDF·글자·캡처: 한 번 받으면 기기에 보관(Cache Storage), 받는 동안 진행 표시
const fkey=path=>new Request(location.origin+'/__f/'+encP(path));
async function fcache(){try{return await caches.open('ilmok-files')}catch(_){return null}}
async function fileBytes(path,onProg){
  const c=await fcache(); if(c){const hit=await c.match(fkey(path)); if(hit) return hit.arrayBuffer()}
  const r=await fetch(`${API}/repos/${REPO}/contents/${encP(path)}`,{headers:ghH({Accept:'application/vnd.github.raw'}),cache:'no-store'});
  if(!r.ok){const e=new Error(`깃허브 ${r.status}`);e.status=r.status;throw e}
  const total=+r.headers.get('content-length')||0, rd=r.body.getReader(), parts=[]; let got=0;
  for(;;){const {done,value}=await rd.read(); if(done)break; parts.push(value); got+=value.length; onProg&&onProg(got,total)}
  const buf=new Uint8Array(got); let o=0; for(const p of parts){buf.set(p,o);o+=p.length}
  if(c) try{await c.put(fkey(path),new Response(buf))}catch(_){}
  return buf.buffer;
}
async function putFileCache(path,blob){const c=await fcache(); if(c) try{await c.put(fkey(path),new Response(blob))}catch(_){}}
function toast(t){let el=$('#toast'); if(!el){el=document.createElement('div');el.id='toast';document.body.appendChild(el)} el.textContent=t; el.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('on'),2200)}

// ═══════════════ 연동: 기록마다 바뀐 시각을 찍고(U, 지운 건 D), 두 기기 것을 기록 단위로 합침(나중 것이 이김) ═══════════════
const SET_KEYS=['font','fontV','h1size','h3size','h1font','h3font','size','lh','ind','margin','num','layout','paperMode','mark','sug','maskRoles'];
function recs(st){const r={}; (st.hls||[]).forEach(h=>r['h'+h.id]=h); (st.mine||[]).forEach(m=>r['m'+m.id]=m);
  for(const [k,v] of Object.entries(st.masks||{})) r['k:'+k]=v; for(const [k,v] of Object.entries(st.mstat||{})) r['s:'+k]=v;
  for(const [k,v] of Object.entries(st.matLinks||{})) r['l:'+k]=v; r._set=Object.fromEntries(SET_KEYS.map(k=>[k,st[k]])); return r}
const snapJ=st=>Object.fromEntries(Object.entries(recs(st)).map(([k,v])=>[k,JSON.stringify(v)]));
let lastJ=null;
function stamp(){ if(!lastJ) return; const now=Date.now(), J=snapJ(S); S.U=S.U||{}; S.D=S.D||{};
  for(const k in J) if(lastJ[k]!==J[k]){S.U[k]=now; delete S.D[k]}
  for(const k in lastJ) if(!(k in J)){S.D[k]=now; delete S.U[k]}
  lastJ=J}
function merge(L,R){const a=recs(L), b=recs(R), UL=L.U||{}, UR=R.U||{}, DL=L.D||{}, DR=R.D||{};
  const keys=new Set([...Object.keys(a),...Object.keys(b),...Object.keys(DL),...Object.keys(DR)]), M={hls:[],mine:[],masks:{},mstat:{},matLinks:{},U:{},D:{}};
  for(const k of keys){const ua=k in a?(UL[k]??0):-1, ub=k in b?(UR[k]??0):-1, del=Math.max(DL[k]??-1,DR[k]??-1), up=Math.max(ua,ub);
    if(del>=0&&del>=up){M.D[k]=del;continue}
    if(up<0) continue; const v=ua>=ub?a[k]:b[k]; M.U[k]=up;
    if(k==='_set')Object.assign(M,v); else if(/^h\d+$/.test(k))M.hls.push(v); else if(/^m\d+$/.test(k))M.mine.push(v);
    else if(k.startsWith('k:'))M.masks[k.slice(2)]=v; else if(k.startsWith('s:'))M.mstat[k.slice(2)]=v; else if(k.startsWith('l:'))M.matLinks[k.slice(2)]=v}
  M.seq=Math.max(L.seq||1,R.seq||1,...M.hls.map(h=>h.id+1),...M.mine.map(m=>m.id+1)); return M}
const SYNC_FIELDS=['hls','mine','masks','mstat','matLinks','seq','U','D',...SET_KEYS];
let remoteSha=null, syncT=0, chain=Promise.resolve(), dirty=false;
function setSync(t){const el=$('#sync'); if(el)el.textContent=t}
function syncDirty(){ if(!token||!lastJ) return; dirty=true; setSync('저장 중'); clearTimeout(syncT); syncT=setTimeout(()=>queue(push),2000)}
const queue=f=>chain=chain.then(f).catch(e=>{console.warn(e); setSync(e.status===401?'토큰 확인':'연결 안 됨')});
async function pull(){ if(!token) return; const f=await ghFile('state.json'); if(!f){remoteSha=null; if(!dirty) setSync('저장됨'); return}
  if(f.sha===remoteSha){ if(!dirty) setSync('저장됨'); return }
  stamp(); const R=JSON.parse(f.text||'{}'); Object.assign(S,merge(S,R)); remoteSha=f.sha; lastJ=snapJ(S);
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){} refreshAll(); if(!dirty) setSync('저장됨')}
async function push(n=0){ if(!token) return; stamp(); await flushImgs();
  const body=JSON.stringify(Object.fromEntries(SYNC_FIELDS.map(k=>[k,S[k]])));
  try{const r=await ghPut('state.json',strB64(body),remoteSha,'정리 저장'); remoteSha=r.content.sha; dirty=false; setSync('저장됨')}
  catch(e){ if((e.status===409||e.status===422)&&n<3){ await pull(); return push(n+1) } throw e }}
function refreshAll(){renderToc(); renderSrc(); renderPaper(); renderDocMarks(); applyUI(); renderTabs()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&token)queue(pull)});
setInterval(()=>{if(document.visibilityState==='visible'&&token&&!dirty)queue(pull)},60000);

// ═══════════════ 처음 연결(토큰 붙여넣기) ═══════════════
function showLogin(msg){
  let m=$('#login'); if(!m){m=document.createElement('div');m.id='login';document.body.appendChild(m)}
  m.innerHTML=`<form autocomplete="off"><div class="lg-logo">${$('.bar .logo').innerHTML}</div><h2>깃허브 연결</h2>
    <input id="tok" type="password" placeholder="토큰" spellcheck="false">
    <button type="button" id="qrBtn" class="qrb">QR로 연결</button>
    <div class="lg-cam" hidden><video playsinline muted></video><div class="lg-row"><button type="button" id="flipCam">카메라 바꾸기</button><button type="button" id="stopCam">그만</button></div></div>
    <div class="lg-msg">${msg?esc(msg):''}</div>
    <div class="lg-row"><button type="button" id="later">나중에</button><button type="submit" class="pri">연결</button></div>
    <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">토큰 만들기</a></form>`;
  m.style.display='grid';
  m.querySelector('form').onsubmit=ev=>{ev.preventDefault(); tryToken(m.querySelector('#tok').value.trim())};
  m.querySelector('#later').onclick=()=>{stopScan(); m.style.display='none'; setSync('연결 안 함')};
  m.querySelector('#qrBtn').onclick=()=>startScan();
  m.querySelector('#flipCam').onclick=()=>{SCANFACE=SCANFACE==='environment'?'user':'environment'; stopScan(); startScan()};
  m.querySelector('#stopCam').onclick=()=>{stopScan(); m.querySelector('.lg-msg').textContent=''};
}
// 토큰 확인: 저장소를 읽어 보고(메타데이터) → state.json 쓰기 권한까지 확인해 무엇이 모자란지 알려 줌
async function tryToken(v){ const m=$('#login'), msgEl=m.querySelector('.lg-msg'); if(!v) return; token=v; msgEl.textContent='확인 중';
  try{ const repo=await gh('');
    if(repo.permissions&&repo.permissions.push===false){ token=''; msgEl.textContent='읽기만 됨 · Contents를 Read and write로'; return }
    try{localStorage.setItem(TOKEN_KEY,v)}catch(_){} stopScan(); m.style.display='none'; startSync() }
  catch(e){ token=''; msgEl.textContent=e.status===401?'토큰이 맞지 않거나 만료됨':e.status===404?'1mok-data 저장소에 권한 없음 · 저장소 고르기 확인':e.status===403?'권한 부족 · Contents를 Read and write로':'연결 안 됨' } }
// ═══════════════ 기기 더하기: 연결된 기기에서 QR을 띄우고, 새 기기 연결 창에서 카메라로 비추면 연결(토큰은 인터넷에 안 올라감) ═══════════════
// QR 안엔 토큰 글자가 아니라 '앱 주소#c=토큰'을 넣음: 기기 기본 카메라로 찍으면 검색창이 아니라 이 앱이 열림(12/15 기본 카메라가 토큰을 구글 검색어로 넘긴 일). #뒤는 서버로 안 가고, 읽자마자 주소창에서 지움
const pairURL=t=>location.origin+location.pathname+'#c='+encodeURIComponent(t);
const tokenFromQR=d=>{const m=String(d).match(/#c=([^&\s]+)/); return m?decodeURIComponent(m[1]):null};
let SCAN=null, SCANFACE='environment';
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[data-src="${src}"]`))return res(); const s=document.createElement('script'); s.src=src; s.dataset.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s)})}
async function showPairQR(){ if(!token){showLogin(); return}
  try{await loadScript('vendor/qrcode.js')}catch(_){toast('QR 도구를 못 받음'); return}
  const q=qrcode(0,'M'); q.addData(pairURL(token)); q.make();
  let m=$('#pair'); if(!m){m=document.createElement('div'); m.id='pair'; document.body.appendChild(m)}
  m.innerHTML=`<div class="pr"><h2>기기 더하기</h2><div class="qr">${q.createSvgTag({cellSize:6,margin:3,scalable:true})}</div><p>새 기기의 일목요연 → 연결 창 → QR로 연결</p><button>닫기</button></div>`;
  m.style.display='grid'; m.querySelector('button').onclick=()=>{m.style.display='none'; m.innerHTML=''}; $('#tune').classList.remove('open') }
async function startScan(){ const m=$('#login'), msg=m.querySelector('.lg-msg');
  try{await loadScript('vendor/jsQR.js')}catch(_){msg.textContent='QR 도구를 못 받음'; return}
  let st; try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:SCANFACE},audio:false})}catch(e){msg.textContent='카메라를 못 씀 · 설정에서 카메라 허용'; return}
  const box=m.querySelector('.lg-cam'), v=box.querySelector('video'); box.hidden=false; m.querySelector('#qrBtn').hidden=true; v.srcObject=st; try{await v.play()}catch(_){}
  const cv=document.createElement('canvas'), ctx=cv.getContext('2d',{willReadFrequently:true}); SCAN={st}; msg.textContent='연결된 기기의 QR 비추기';
  const tick=()=>{ if(!SCAN||SCAN.st!==st) return;
    if(v.readyState>=2&&v.videoWidth){ const k=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight)); cv.width=Math.round(v.videoWidth*k); cv.height=Math.round(v.videoHeight*k);
      ctx.drawImage(v,0,0,cv.width,cv.height); const r=jsQR(ctx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'attemptBoth'});
      const tk=r&&r.data&&tokenFromQR(r.data); if(tk){ stopScan(); tryToken(tk); return } }
    requestAnimationFrame(tick) }; tick() }
function stopScan(){ if(SCAN){SCAN.st.getTracks().forEach(t=>t.stop()); SCAN=null} const m=$('#login'); if(m&&m.querySelector('.lg-cam')){m.querySelector('.lg-cam').hidden=true; m.querySelector('#qrBtn').hidden=false} }
function startSync(){ setSync('받는 중');
  queue(async()=>{await pull(); if(!remoteSha&&(S.hls.length||S.mine.length)) await push()});
  loadMatIndex().then(()=>{renderTabs(); if(TABS.cur!=='src') openDoc(TABS.cur)}).catch(()=>{}) }

// ═══════════════ 원문 칸 탭: 주요업무(글자) · 원본 PDF · 관련 자료 ═══════════════
let MAT=null;
async function loadMatIndex(){ if(MAT) return MAT; if(!token){const e=new Error('토큰 없음');e.status=401;throw e}
  const f=await ghFile('materials/index.json'); const J=JSON.parse(f.text);
  MAT={...J,byId:Object.fromEntries([J.raw,...J.items].map(m=>[m.id,m]))}; return MAT}
const matOf=id=>MAT&&MAT.byId[id], matName=id=>matOf(id)?.name||'자료';
function taskMats(t){ if(!MAT) return []; const L=S.matLinks[t.code]||{}, add=L.add||[], rm=L.rm||[];
  const auto=MAT.items.filter(m=>m.codes.some(c=>t.pledge.includes(c))).map(m=>m.id);
  return [...new Set([...auto,...add])].filter(i=>!rm.includes(i)&&MAT.byId[i]).map(i=>({m:MAT.byId[i],auto:auto.includes(i)}))}
const TABS=(()=>{try{const v=JSON.parse(localStorage.getItem('ilmok-tabs')); if(v&&Array.isArray(v.list))return v}catch(_){} return {list:[],cur:'src'}})();
const saveTabs=()=>{try{localStorage.setItem('ilmok-tabs',JSON.stringify(TABS))}catch(_){}};
function renderTabs(){ const t=task(), n=taskMats(t).length;
  $('#tabs').innerHTML=`<button data-t="src" class="${TABS.cur==='src'?'on':''}">주요업무</button><button data-t="raw" class="${TABS.cur==='raw'?'on':''}">원본</button>`+
    TABS.list.filter(i=>i!=='raw').map(i=>`<span class="tb ${TABS.cur===i?'on':''}"><button data-t="${esc(i)}" title="${esc(matName(i))}">${esc(short(matName(i)))}</button><button class="tx" data-x="${esc(i)}">×</button></span>`).join('')+
    `<button id="matBtn" class="mat">자료 ${MAT?n:''}</button>`}
function showCur(){ const src=TABS.cur==='src'; $('#src').hidden=!src; $('#docv').hidden=src; if(src) closeDoc(); renderTabs() }
$('#tabs').addEventListener('click',e=>{
  const x=e.target.closest('[data-x]'); if(x){const i=x.dataset.x; TABS.list=TABS.list.filter(y=>y!==i); if(TABS.cur===i)TABS.cur='src'; saveTabs(); showCur(); return}
  const b=e.target.closest('[data-t]'); if(b){const v=b.dataset.t; if(v==='src'){TABS.cur='src';saveTabs();showCur()} else openDoc(v, v==='raw'?task().page:null); return}
  if(e.target.closest('#matBtn')){const p=$('#matpop'); if(p) p.remove(); else {const q=document.createElement('div'); q.id='matpop'; $('#srcwrap').appendChild(q); renderMatPop()}}
});
function renderMatPop(q=''){ const p=$('#matpop'); if(!p) return; const t=task();
  if(!MAT){ p.innerHTML=`<div class="mp-empty">${token?'자료 목록 받는 중':'깃허브 연결 필요'}</div>`;
    if(token) loadMatIndex().then(()=>{renderTabs();renderMatPop(q)}).catch(()=>{p.innerHTML='<div class="mp-empty">연결 안 됨</div>'}); return }
  const list=taskMats(t), ids=new Set(list.map(x=>x.m.id));
  let inp=p.querySelector('.mp-q');
  if(!inp){ p.innerHTML='<div class="mp-list"></div><input class="mp-q" placeholder="자료 찾기"><div class="mp-found"></div>'; inp=p.querySelector('.mp-q'); inp.value=q;
    inp.oninput=()=>renderMatPop(inp.value) } // 입력칸은 그대로 두고 목록만 다시 그림(한글 조합 안 깨지게)
  q=inp.value.trim(); const found=q?MAT.items.filter(m=>m.name.includes(q)&&!ids.has(m.id)).slice(0,12):[];
  p.querySelector('.mp-list').innerHTML=`<div class="mp-h">${t.code} 관련 자료 ${list.length}</div>`+
    list.map(({m})=>`<div class="mp-r"><button class="mp-open" data-o="${m.id}">${esc(m.name)}</button>${m.type==='hwp'?'<span class="mp-t">한글</span>':''}<button class="mp-rm" data-rm="${m.id}">빼기</button></div>`).join('');
  p.querySelector('.mp-found').innerHTML=found.map(m=>`<div class="mp-r"><button class="mp-open" data-o="${m.id}">${esc(m.name)}</button><button class="mp-add" data-add="${m.id}">넣기</button></div>`).join('');
}
$('#srcwrap').addEventListener('click',e=>{ const p=e.target.closest('#matpop'); if(!p) return; const t=task();
  const L=S.matLinks[t.code]||(S.matLinks[t.code]={add:[],rm:[]}), q=p.querySelector('.mp-q')?.value||'';
  const o=e.target.closest('[data-o]'), rm=e.target.closest('[data-rm]'), ad=e.target.closest('[data-add]');
  if(o){p.remove(); openDoc(o.dataset.o)}
  else if(rm){const i=rm.dataset.rm; L.add=(L.add||[]).filter(x=>x!==i); if(!(L.rm||[]).includes(i))(L.rm=L.rm||[]).push(i); save(); renderTabs(); renderMatPop(q)}
  else if(ad){const i=ad.dataset.add; L.rm=(L.rm||[]).filter(x=>x!==i); if(!(L.add||[]).includes(i))(L.add=L.add||[]).push(i); save(); renderTabs(); renderMatPop(q)}});
document.addEventListener('pointerdown',e=>{const p=$('#matpop'); if(p&&!e.target.closest('#matpop')&&!e.target.closest('#matBtn'))p.remove()});

// ═══════════════ 자료 보기: PDF 원본(쪽 그림 + 글자 층 + 칠) · 글자(뽑아 둔 글) · 캡처 ═══════════════
let pdfjs=null;
const DOC={id:null,mode:'pdf',pdf:null,obs:null,lines:null,W:0,cap:false,tok:0,modeFor:{}};
async function getPdfjs(){ if(!pdfjs){pdfjs=await import('./vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',location.href).href} return pdfjs }
function closeDoc(){ if(DOC.obs)DOC.obs.disconnect(); try{DOC.pdf&&DOC.pdf.destroy()}catch(_){} Object.assign(DOC,{id:null,pdf:null,obs:null,lines:null,cap:false}); document.body.classList.remove('capmode'); $('#docv').innerHTML='' }
async function openDoc(id,page,flashKey){
  if(!token){showLogin('자료를 열려면 연결'); return}
  try{await loadMatIndex()}catch(e){toast('자료 목록을 못 받음'); return}
  const m=matOf(id); if(!m){toast('없는 자료'); return}
  if(id!=='raw'&&!TABS.list.includes(id)) TABS.list.push(id);
  TABS.cur=id; saveTabs(); $('#src').hidden=true; $('#docv').hidden=false; renderTabs();
  const mode=m.type==='pdf'?(DOC.modeFor[id]||'pdf'):'txt';
  if(DOC.id===id&&DOC.mode===mode){ if(page)goPage(page,flashKey); return }
  closeDoc(); DOC.id=id; DOC.mode=mode; const tk=++DOC.tok;
  $('#docv').innerHTML=`<div class="dv-bar"><b title="${esc(m.name)}">${esc(m.name)}</b>${m.type==='pdf'&&m.txt?`<div class="seg"><button data-mode="pdf" class="${mode==='pdf'?'on':''}">원본</button><button data-mode="txt" class="${mode==='txt'?'on':''}">글자</button></div>`:''}${mode==='pdf'?'<button class="dv-cap" id="capBtn">캡처</button>':''}<span class="dv-st" id="dvst"></span></div><div class="dv-body" id="dvb"></div>`;
  try{ if(mode==='pdf') await renderPdf(m,tk); else await renderTxt(m,tk); if(tk!==DOC.tok) return; renderDocMarks(); if(page) goPage(page,flashKey) }
  catch(e){console.warn(e); if(tk===DOC.tok&&$('#dvst')) $('#dvst').textContent=e.status===404?'파일 없음':'못 받음'}
}
async function renderPdf(m,tk){
  const st=$('#dvst'), B=$('#dvb'); st.textContent='받는 중';
  const buf=await fileBytes(m.file,(g,t)=>{if(tk===DOC.tok)st.textContent=t?`받는 중 ${Math.round(g/t*100)}%`:`받는 중 ${(g/1048576).toFixed(1)}MB`});
  if(tk!==DOC.tok) return;
  const lib=await getPdfjs(), pdf=await lib.getDocument({data:new Uint8Array(buf)}).promise;
  if(tk!==DOC.tok){pdf.destroy();return}
  DOC.pdf=pdf; st.textContent=`${pdf.numPages}쪽`;
  const v1=(await pdf.getPage(1)).getViewport({scale:1}); DOC.W=Math.max(240,Math.min(1100,B.clientWidth-24)); const ratio=v1.height/v1.width;
  B.innerHTML=Array.from({length:pdf.numPages},(_,i)=>`<div class="pg" data-p="${i+1}" style="width:${DOC.W}px;height:${Math.round(DOC.W*ratio)}px"><div class="pgno">p.${i+1}</div></div>`).join('');
  DOC.obs=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting)drawPage(en.target); else freePage(en.target)}),{root:B,rootMargin:'900px 0px'});
  B.querySelectorAll('.pg').forEach(d=>DOC.obs.observe(d));
}
async function drawPage(d){
  if(d.dataset.on==='1'||!DOC.pdf) return; d.dataset.on='1'; const pdf=DOC.pdf, n=+d.dataset.p;
  const page=await pdf.getPage(n); if(pdf!==DOC.pdf||d.dataset.on!=='1') return;
  const v1=page.getViewport({scale:1}), sc=DOC.W/v1.width, vp=page.getViewport({scale:sc}), dpr=Math.min(2,window.devicePixelRatio||1);
  d.style.height=vp.height+'px'; d.style.setProperty('--scale-factor',sc);
  const cv=document.createElement('canvas'); cv.width=Math.floor(vp.width*dpr); cv.height=Math.floor(vp.height*dpr); cv.style.width=vp.width+'px'; cv.style.height=vp.height+'px';
  const ml=document.createElement('div'); ml.className='mlayer'; const tl=document.createElement('div'); tl.className='textLayer';
  d.append(cv,ml,tl);
  try{ await page.render({canvasContext:cv.getContext('2d'),viewport:page.getViewport({scale:sc*dpr})}).promise;
    if(d.dataset.on!=='1') return; drawMarks(d);
    const lib=await getPdfjs(); await new lib.TextLayer({textContentSource:page.streamTextContent(),container:tl,viewport:vp}).render() }
  catch(e){ if(d.dataset.on==='1') console.warn(e) }
}
function freePage(d){ if(d.dataset.on!=='1') return; d.dataset.on='0'; d.querySelectorAll('canvas,.textLayer,.mlayer').forEach(x=>x.remove()) }
function drawMarks(d){ const ml=d.querySelector('.mlayer'); if(!ml) return; const n=+d.dataset.p;
  ml.innerHTML=S.hls.filter(h=>h.ext&&h.ext.m===DOC.id&&(h.ext.kind==='pdf'||h.ext.kind==='img')).flatMap(h=>(h.ext.rects||[]).filter(r=>r[0]===n).map(r=>
    `<div class="pm ${h.ext.kind==='img'?'img':''}" data-hl="${h.id}" style="left:${r[1]*100}%;top:${r[2]*100}%;width:${r[3]*100}%;height:${r[4]*100}%;--hc:var(--p-${h.role});--hd:var(--d-${h.role})"></div>`)).join('') }
function renderDocMarks(){ if(!DOC.id) return;
  if(DOC.mode==='pdf') document.querySelectorAll('#dvb .pg[data-on="1"]').forEach(drawMarks);
  else if(DOC.lines) document.querySelectorAll('#dvb .dl').forEach(l=>{l.querySelector('.seg-wrap').innerHTML=segsTxt(+l.dataset.i)}) }
function goPage(p,flashKey){
  const el=document.querySelector(`#dvb .pg[data-p="${p}"]`)||document.querySelector(`#dvb .dp[data-p="${p}"]`)||document.querySelector(`#dvb .dl[data-p="${p}"]`);
  if(el) el.scrollIntoView({block:'start'});
  if(flashKey) setTimeout(()=>document.querySelectorAll(`#dvb [data-hl="${flashKey.slice(1)}"]`).forEach(x=>{x.classList.remove('flash');void x.offsetWidth;x.classList.add('flash')}),700) }
async function renderTxt(m,tk){
  const st=$('#dvst'), B=$('#dvb'); if(!m.txt){B.innerHTML='<div class="mp-empty">뽑아 둔 글자 없음</div>';return}
  st.textContent='받는 중'; const buf=await fileBytes(m.txt); if(tk!==DOC.tok) return;
  let p=1; const rows=[]; DOC.lines=[];
  for(const ln of new TextDecoder().decode(buf).split(/\r?\n/)){
    const mm=ln.match(/<!--\s*p\.(\d+)\s*-->/); if(mm){p=+mm[1]; rows.push(`<div class="dp" data-p="${p}">p.${p}</div>`); continue}
    const t=ln.trim(); if(!t||t.startsWith('<!--')) continue;
    const i=DOC.lines.push({t,p})-1; rows.push(`<div class="dl" data-i="${i}" data-p="${p}"><span class="seg-wrap">${segsTxt(i)}</span></div>`) }
  B.innerHTML=`<div class="txtdoc">${rows.join('')}</div>`; st.textContent=m.type==='hwp'?'한글 · 글자':'글자' }
function segsTxt(i){ const L=DOC.lines[i], hs=S.hls.filter(h=>h.ext&&h.ext.kind==='txt'&&h.ext.m===DOC.id&&h.ext.i===i).sort((a,b)=>a.ext.s-b.ext.s); let out='',p=0;
  for(const h of hs){ if(h.ext.s<p) continue; out+=esc(L.t.slice(p,h.ext.s))+`<mark class="hl" data-hl="${h.id}" style="--hc:var(--c-${h.role})">${esc(L.t.slice(h.ext.s,h.ext.e))}</mark>`; p=h.ext.e }
  return out+esc(L.t.slice(p)) }
// 자료에서 칠하기
function docSel(){ const s=getSelection(); if(!s.rangeCount||s.isCollapsed) return null; const r=s.getRangeAt(0), B=$('#dvb'); return B&&B.contains(r.commonAncestorContainer)?r:null }
function addExt(ext,text,role){ const h={id:nid(),node:'ext:'+S.task,start:0,end:text.length,role,text,edit:null,grp:null,par:null,pos:null,auto:false,ext}; S.hls.push(h); place(h); return h }
function paintTxt(i,s,e,role){ if(e<=s) return null; const L=DOC.lines[i], keep=[];
  for(const h of S.hls){ const x=h.ext; if(!x||x.kind!=='txt'||x.m!==DOC.id||x.i!==i||x.e<=s||x.s>=e){keep.push(h);continue}
    if(x.s<s) keep.push({...h,ext:{...x,e:s},text:L.t.slice(x.s,s),edit:null});
    if(x.e>e) keep.push({...h,id:nid(),ext:{...x,s:e},text:L.t.slice(e,x.e),edit:null,pos:(h.pos??0)+1e-6}) }
  S.hls=keep; if(role==='지우개') return null;
  return addExt({kind:'txt',m:DOC.id,i,s,e,p:L.p},L.t.slice(s,e),role) }
function paintDoc(rg,role){
  let h=null;
  if(DOC.mode==='pdf'){ if(role==='지우개'){getSelection().removeAllRanges();hidePal();return}
    const pages=[...document.querySelectorAll('#dvb .pg[data-on="1"]')].map(d=>({d,R:d.getBoundingClientRect()})), rects=[];
    for(const c of rg.getClientRects()){ if(c.width<2||c.height<2) continue; const cy=c.top+c.height/2, pg=pages.find(p=>cy>=p.R.top&&cy<=p.R.bottom); if(!pg) continue;
      rects.push([+pg.d.dataset.p,...[(c.left-pg.R.left)/pg.R.width,(c.top-pg.R.top)/pg.R.height,c.width/pg.R.width,c.height/pg.R.height].map(v=>+v.toFixed(4))]) }
    const text=rg.toString().replace(/\s+/g,' ').trim();
    if(text&&rects.length) h=addExt({kind:'pdf',m:DOC.id,p:rects[0][0],rects},text,role) }
  else document.querySelectorAll('#dvb .dl').forEach(l=>{ const w=l.querySelector('.seg-wrap'); if(!rg.intersectsNode(w))return; const i=+l.dataset.i, len=DOC.lines[i].t.length;
    const s=w.contains(rg.startContainer)?offsetIn(w,rg.startContainer,rg.startOffset):(rg.comparePoint(w,0)>0?len:0);
    const e=w.contains(rg.endContainer)?offsetIn(w,rg.endContainer,rg.endOffset):(rg.comparePoint(w,w.childNodes.length)<0?0:len);
    const x=paintTxt(i,s,e,role); if(x)h=x });
  getSelection().removeAllRanges(); hidePal(); save(); renderPaper(); renderDocMarks(); renderToc(); if(h) flashEntry(h.id) }
$('#docv').addEventListener('mouseup',()=>{ if(lastPT!=='mouse'||DOC.cap) return; const r=docSel(); if(r) paintDoc(r,S.pen) });
$('#docv').addEventListener('click',e=>{
  const mb=e.target.closest('[data-mode]'); if(mb){DOC.modeFor[DOC.id]=mb.dataset.mode; const id=DOC.id; DOC.id=null; openDoc(id); return}
  if(e.target.closest('#capBtn')){toggleCap(); return}
  if(DOC.cap||docSel()) return;
  let id=e.target.closest('mark.hl')?.dataset.hl, R=null;
  if(!id&&DOC.mode==='pdf'){ const d=e.target.closest('.pg'); if(d){ const B=d.getBoundingClientRect(), x=(e.clientX-B.left)/B.width, y=(e.clientY-B.top)/B.height, n=+d.dataset.p;
    const h=S.hls.find(h=>h.ext&&h.ext.m===DOC.id&&(h.ext.rects||[]).some(r=>r[0]===n&&x>=r[1]&&x<=r[1]+r[3]&&y>=r[2]&&y<=r[2]+r[4]));
    if(h){ id=String(h.id); const els=[...d.querySelectorAll(`.pm[data-hl="${h.id}"]`)].map(z=>z.getBoundingClientRect()); if(els.length) R={left:Math.min(...els.map(r=>r.left)),right:Math.max(...els.map(r=>r.right)),bottom:Math.max(...els.map(r=>r.bottom))} } } }
  if(!id) return; const o=findE('h'+id); if(!o) return;
  if(S.pen==='지우개'){ removeE('h'+id); return }
  if(!R){const rs=[...document.querySelectorAll(`#docv mark.hl[data-hl="${id}"]`)].map(z=>z.getBoundingClientRect()); if(!rs.length) return; R={left:Math.min(...rs.map(r=>r.left)),right:Math.max(...rs.map(r=>r.right)),bottom:Math.max(...rs.map(r=>r.bottom))}}
  R.width=R.right-R.left; showPal(R,{kind:'mark',id:o.id},o.role) });
// 캡처: 캡처 누르고 PDF 위에서 네모로 끌기 → 그림이 정리판 넣을 자리로
function toggleCap(){ DOC.cap=!DOC.cap; $('#capBtn')?.classList.toggle('on',DOC.cap); document.body.classList.toggle('capmode',DOC.cap) }
let CAPD=null;
$('#docv').addEventListener('pointerdown',e=>{ if(!DOC.cap) return; const d=e.target.closest('.pg'); if(!d||d.dataset.on!=='1') return; e.preventDefault(); try{d.setPointerCapture(e.pointerId)}catch(_){}
  const box=document.createElement('div'); box.className='capbox'; d.appendChild(box); CAPD={d,B:d.getBoundingClientRect(),x0:e.clientX,y0:e.clientY,box} });
$('#docv').addEventListener('pointermove',e=>{ if(!CAPD) return; const {B,x0,y0,box}=CAPD, x1=Math.max(B.left,Math.min(B.right,e.clientX)), y1=Math.max(B.top,Math.min(B.bottom,e.clientY));
  Object.assign(box.style,{left:(Math.min(x0,x1)-B.left)+'px',top:(Math.min(y0,y1)-B.top)+'px',width:Math.abs(x1-x0)+'px',height:Math.abs(y1-y0)+'px'}); CAPD.x1=x1; CAPD.y1=y1 });
$('#docv').addEventListener('pointerup',async()=>{ if(!CAPD) return; const c=CAPD; CAPD=null; c.box.remove();
  if(c.x1==null||Math.abs(c.x1-c.x0)<12||Math.abs(c.y1-c.y0)<12) return;
  const n=+c.d.dataset.p, r=[(Math.min(c.x0,c.x1)-c.B.left)/c.B.width,(Math.min(c.y0,c.y1)-c.B.top)/c.B.height,Math.abs(c.x1-c.x0)/c.B.width,Math.abs(c.y1-c.y0)/c.B.height].map(v=>+v.toFixed(4));
  toggleCap(); try{await capture(n,r)}catch(e){console.warn(e); toast('캡처 못 함')} });
async function capture(n,r){
  const page=await DOC.pdf.getPage(n), v1=page.getViewport({scale:1}), sc=Math.min(4,Math.max(2,1800/(v1.width*r[2]))), vp=page.getViewport({scale:sc});
  const cv=document.createElement('canvas'); cv.width=Math.ceil(vp.width*r[2]); cv.height=Math.ceil(vp.height*r[3]);
  const ctx=cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:ctx,viewport:vp,transform:[1,0,0,1,-vp.width*r[0],-vp.height*r[1]]}).promise;
  const blob=await new Promise(res=>cv.toBlob(res,'image/png')), path=`captures/${S.task}/${Date.now().toString(36)}.png`;
  await putFileCache(path,blob); IMGURL[path]=URL.createObjectURL(blob); S.pendImg=[...(S.pendImg||[]),path];
  const h=addExt({kind:'img',m:DOC.id,p:n,rects:[[n,...r]],img:path},'',S.pen==='지우개'?'방안':S.pen);
  save(); renderPaper(); renderDocMarks(); renderToc(); flashEntry(h.id) }
async function flushImgs(){ const c=await fcache(); if(!c) return;
  for(const path of [...(S.pendImg||[])]){ const hit=await c.match(fkey(path)); if(hit){ try{await ghPut(path,u8b64(new Uint8Array(await hit.arrayBuffer())),null,'캡처')}catch(e){if(e.status!==422)throw e} }
    S.pendImg=(S.pendImg||[]).filter(x=>x!==path) } }
// 정리판의 그림 줄
const IMGURL={};
const isImg=e=>!!(e&&e.ref&&e.ref.ext&&e.ref.ext.kind==='img');
function entBody(e){ if(isImg(e)) return `<img class="cap" data-img="${esc(e.ref.ext.img)}" alt="">`; return S.memo?maskedHTML(e.key,e.role,e.text):esc(e.text) }
async function hydrateImgs(){ for(const im of document.querySelectorAll('img[data-img]:not([src])')){ const p=im.dataset.img;
  try{ if(!IMGURL[p]) IMGURL[p]=URL.createObjectURL(new Blob([await fileBytes(p)],{type:'image/png'})); im.src=IMGURL[p] }catch(_){ im.alt='그림 못 받음' } } }
function tipText(key,o){ if(key[0]==='m') return '내가 씀';
  const where=o.ext?`${short(matName(o.ext.m))} p.${o.ext.p}`:`p.${N(o.node).page}`;
  return where+(o.ext&&o.ext.kind==='img'?' · 캡처':` · ${o.edit!=null?'고침':'원문'}`)+(!o.ext&&o.grp&&o.grp!==N(o.node).grp?' · 옮김':'')+(parOf(o)?' · 소속 '+short(T.E[o.par]?.text||''):'') }

// ═══════════════ 시작 ═══════════════
new URLSearchParams(location.search).forEach((v,k)=>{if(k in S&&!['hls','mine','masks','mstat','matLinks','U','D'].includes(k))S[k]=isNaN(+v)?v:+v});
lastJ=snapJ(S);
renderAll(); showCur();
const pairTk=tokenFromQR(location.hash); if(pairTk) history.replaceState(null,'',location.pathname+location.search);
if(pairTk){ showLogin(); tryToken(pairTk) } else if(token) startSync(); else showLogin();
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('./sw.js').catch(()=>{});
