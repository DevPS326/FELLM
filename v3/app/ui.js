/* Four Entity LLM. All dynamic strings are escaped. No chat data leaves the page. */
(()=>{
'use strict'
const F=FELLM,C=Cases,M=Mool,D=new LocalInference.Device(),$=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]))
const icon=(name,size=18)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${Icons[name]||Icons.CircleDot}</svg>`
const button=(a,text,i='',cls='',val='',opt='')=>`<button type="button" class="btn ${cls}" data-a="${esc(a)}" data-v="${esc(val)}" ${opt}>${i?icon(i,17):''}${text}</button>`
const ib=(a,i,title,val='')=>button(a,'',i,'iconbtn',val,`aria-label="${esc(title)}" title="${esc(title)}"`)
const go=(page,title,i='',css='')=>button('go',title,i,css,page)
const pill=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`
const tag=s=>pill(F.label[s]||s,(['done','math','answered','correct'].includes(s)?'green':['blocked','conflict','refuted','failed','incorrect'].includes(s)?'red':['review','proof','limit','draft','unknown','missing','agreement','unscored'].includes(s)?'amber':''))
const tip=(s,i='Info',style='')=>`<div class="tip ${style}">${icon(i)}<div>${s}</div></div>`
const title=(h,p,btn='')=>`<div class="row spread title"><div><h1>${h}</h1><p>${p}</p></div>${btn}</div>`
const date=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const card=(h,body,b='')=>`<section class="card"><div class="row spread sectionHead"><h2>${h}</h2>${b}</div>${body}</section>`
const brand=`<svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#09594f"/><g fill="#dbfff3" transform="translate(20 20) rotate(45)"><rect x="-12" y="-12" width="10" height="10" rx="3" fill="#65efbe"/><rect x="2" y="-12" width="10" height="10" rx="3"/><rect x="2" y="2" width="10" height="10" rx="3"/><rect x="-12" y="2" width="10" height="10" rx="3"/></g></svg>`
const nav={problem:['Problem','MessageSquareText'],map:['Intent map','Workflow'],reason:['Deductions','Network'],evidence:['Evidence','ShieldCheck'],deep:['Deep','Orbit'],answer:['Answer','FileCheck2'],memory:['Memory','BrainCircuit'],metrics:['Metrics','ChartNoAxesCombined'],history:['History','History'],lab:['Lab','FlaskConical']}
const alias={soch:'reason',saboot:'evidence',jawab:'answer',yaaddasht:'memory',naap:'metrics',itihaas:'history',reasoning:'reason'}
const entity={Deep:['Orbit','Orchestration','Builds the map, allocates extra checks and watches for missing work.'],Center:['Boxes','Synthesis','Proposes an answer independently, then writes the final draft after the checks.'],Left:['Braces','Logic','Tests calculations, implications and counterexamples.'],Right:['Compass','Evidence','Checks the supplied text, assumptions and real-world limits.']}
const roleIcon=(name,size=17)=>`<span class="roleIcon ${name}">${icon(entity[name][0],size)}</span>`
const roleName=name=>`<div class="row">${roleIcon(name)}<b>${name}</b></div>`
let volatile=false
const key='fellm.v3.'+F.pkg
function read(k,def){try{return JSON.parse(localStorage.getItem(key+k))??def}catch{volatile=true;return def}}
function save(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{volatile=true;toast('Local storage unavailable. Export important results before closing.')}}
let historyRows=read('runs',[]),scores=read('scores',[]),draft=read('draft',{q:'',source:'',depth:'standard'}),theme=read('theme','light')
let run=historyRows[0],map=read('map',run?.map),sel='d1',modal='',controller,loading=false,progress=0,fault='',stopKind='',diag,labProgress='',menu=false,extra=!!draft.source
let feedback=read('feedback',[])
const profile=()=>F.profileFor(Lab.profile(scores),F.feedbackStats(feedback))
const busy=()=>!!controller
const mode=r=>r.manual?'User review':r.manifest?.dtype==="fp16"?"Notebook GPU":({device:'Local AI',calculator:'Arithmetic',example:'Worked example',legacy:'Archive'}[r.kind])
const hash=()=>{const k=location.hash.slice(1).toLowerCase();return Object.hasOwn(nav,k)?k:Object.hasOwn(alias,k)?alias[k]:'problem'}
let page=hash(),timer
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),4200)}
function route(p){if(location.hash==='#'+p)navigate();else location.hash=p}
function navigate(){menu=false;page=hash();render();window.scrollTo(0,0)}
window.addEventListener('hashchange',navigate)
const nodeBy=id=>run?.nodes.find(n=>n.id===id)
const disk=()=>D.ready?'Model loaded':loading?progress>=100?'Initializing…':'Loading '+progress+'%':'Local AI off'
function sidebar(){
  const group=(label,start,end)=>`<div class="navtitle">${label}</div>${Object.entries(nav).slice(start,end).map(([k,[t,i]])=>`<a href="#${k}" ${page===k?'aria-current="page"':''}>${icon(i)}${t}${k==='reason'&&run?.status==='running'?'<i class="live"></i>':''}</a>`).join('')}`
  return `<aside><a class="brand" href="#problem">${brand}<div>FELLM <small>V3</small><span>Four Entity LLM</span></div></a>
    <nav>${group('Workspace',0,6)}${group('Insights',6)}</nav>
    <div class="sideFoot"><button data-a="setup"><span class="chipicon">${icon('Cpu',20)}</span><div><b id="deviceLabel">${disk()}</b><small>Device settings</small></div>${icon('ChevronRight',15)}</button></div></aside><button class="shade" aria-label="Close navigation" data-a="menu"></button>`
}
function render(){
  document.documentElement.dataset.theme=theme
  document.title=nav[page][0]+' · FELLM V3'
  const main=({problem:home,map:intent,reason:reasoning,evidence,deep,answer,memory,metrics,history:historyView,lab})[page]
  $('root').className=menu?'menu':''
  $('root').innerHTML=`${sidebar()}<div class="shell"><header><div class="row crumb"><div class="mobile">${ib('menu','Menu','Open navigation')}</div><span>${Object.keys(nav).indexOf(page)<6?'Workspace':'Insights'}</span>${icon('ChevronRight',14)}<b>${nav[page][0]}</b></div>
    <div class="row">${busy()?button('stop','Stop','Square','soft danger'):''}<span class="private">${icon('LockKeyhole',14)} On device</span><i class="divider"></i>${ib('theme',theme==='dark'?'Sun':'Moon','Toggle theme')}${ib('help','CircleHelp','How FELLM works')}</div></header>
    <main>${volatile?tip('Session storage only. Download results before closing this page.','CircleAlert'):''}${busy()&&run?.status==='running'&&page!=='reason'?'<div class="row spread tip">Run in progress'+go('reason','View progress','Activity','sm')+'</div>':''}${main()}</main></div>`
}
function network(){
  return `<div class="network"><div class="row spread"><h2>Entity network</h2><span class="dotlabel"><i></i>${D.ready?'Loaded':loading?'Loading':'Standby'}</span></div>
  <div class="constellation"><svg aria-hidden="true" viewBox="0 0 320 202" preserveAspectRatio="none"><defs><linearGradient id="edge" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#7cf6c9"/><stop offset="1" stop-color="#95b4c1"/></linearGradient></defs>
  <path d="M160 34 Q90 42 47 128 M160 34 V158 M160 34 Q230 42 273 128" stroke="url(#edge)" stroke-opacity=".66" stroke-width="1.2" fill="none" stroke-dasharray="4 4"/>
  <path d="M47 128 L160 158 L273 128" stroke="#aec8c1" opacity=".4" fill="none" stroke-dasharray="2 4"/>
  <g fill="#a7f8d4"><circle cx="94" cy="61" r="2.5"/><circle cx="226" cy="61" r="2.5"/><circle cx="160" cy="108" r="2.5"/></g></svg>
  ${F.roles.map(role=>`<button class="star ${role}" data-a="role" data-v="${role}" title="${entity[role][1]}">${roleIcon(role,role==='Deep'?26:21)}<b>${role}</b></button>`).join('')}</div>
  <button class="netfoot" data-a="roles">Explore roles ${icon('ArrowUpRight',15)}</button></div>`
}
function art(k){
  const plot=k==='relu'?'<path d="M9 41 H85 M23 9 V52" stroke="#9c96d7" stroke-dasharray="2 3"/><path d="M6 41 H42 L73 9" stroke="#7562bf" stroke-width="3"/><circle cx="42" cy="41" r="4" fill="#7663c2"/>':k==='goa'?'<path d="M9 39 Q37 20 40 37 T77 15" stroke="#399581" stroke-width="2" stroke-dasharray="4 4"/><circle cx="9" cy="39" r="4" fill="#32806e"/><path d="M72 27 Q52 8 72 5 Q92 8 72 27Z" fill="#38977f"/><circle cx="72" cy="14" r="4" fill="white"/>':
    '<path stroke="#af8848" d="M7 47 H86"/><path d="M19 46 V32 M38 46 V22 M57 46 V29 M76 46 V12" stroke-width="10" stroke="#dcab5a"/><path d="M12 22 L35 12 L52 17 L68 5" stroke="#a06c22" stroke-width="2"/>'
  return `<svg class="art" viewBox="0 0 90 58" fill="none" aria-hidden="true">${plot}</svg>`
}
function home(){
  return `${title('What would you like to solve?','Describe the problem. Review the plan before the four entities begin.')}
  <div class="hero"><section class="composer card">
    <div class="row spread"><label for="question" class="fieldtitle">Your problem</label><small id="count">${draft.q.length} / 3000</small></div>
    <textarea maxlength="3000" id="question" placeholder="Ask a question, test an idea, or describe a decision…">${esc(draft.q)}</textarea>
    <div class="row spread attaches">${button('source',extra?'Hide source':'Add source text','Paperclip','plain')}${draft.source?pill('Source attached','green'):''}</div>
    ${extra?`<textarea id="sourceText" aria-label="Source text" maxlength="4000" placeholder="Paste the relevant passage here. No web search is performed.">${esc(draft.source)}</textarea>`:''}
    <div class="row spread actions"><div class="seg" aria-label="Review depth">${['standard','research'].map((s,i)=>button('depth',i?'Research':'Standard',i?'ScanSearch':'Zap',draft.depth===s?'active':'',s,'aria-pressed="'+(draft.depth===s)+'"')).join('')}</div>
      ${button('plan',stopKind==='plan'?'Planning…':'Build map '+icon('ArrowRight'),'','primary','',busy()?'disabled':'')}</div>
  </section>${network()}</div>
  <div class="deviceBanner row spread"><div class="row"><span class="chipicon">${icon('Cpu',22)}</span><div><b>${D.ready?'Local AI is ready':loading?'Loading the device model…':'Choose where to run'}</b><p>${D.ready?'One model powers four roles. Answers stay in this browser.':'Use a Kaggle GPU or run one local model. No API key required.'}</p></div></div>
  ${button('setup',D.ready?'Device settings':loading?'View progress':'Set up AI',D.ready?'Settings2':loading?'Activity':'Download','outline')}</div>
  <div class="row spread sectionHead examples"><h2>Worked examples</h2><span class="muted row">${icon('CloudOff',15)} No model needed</span></div>
  <div class="examplesGrid">${Object.entries(C.cases).map(([k,v])=>`<button class="card case ${k}" data-a="example" data-v="${k}"><div class="row spread">${pill(v.category)}${icon('ArrowUpRight',18)}</div><h3>${v.title}</h3><div class="row spread"><small>${v.nodes.length} deductions</small>${art(k)}</div></button>`).join('')}</div>
  <div class="row mathTry">${icon('Calculator',16)} Try offline arithmetic ${button('calc','(18 + 6) × 4','ArrowUpRight','plain sm')}</div>
  ${run?.finished?`<div class="row spread recent"><div><small>Last run · ${mode(run)}</small><h3>${esc(run.map.q.slice(0,75))}</h3></div>${go('answer','Open','ArrowRight','sm')}</div>`:''}`
}

function empty(h,sub,btn=go('problem','New problem','Plus','primary')){
  return `<div class="empty card">${icon('Workflow',32)}<h2>${h}</h2><p>${sub}</p>${btn}</div>`
}
const txt=(path,value,placeholder='')=>`<input aria-label="${esc(placeholder||path)}" data-field="${path}" value="${esc(value)}" maxlength="500" placeholder="${esc(placeholder)}">`
const select=(path,current,items,label)=>`<select aria-label="${esc(label)}" data-field="${path}">${items.map(x=>`<option value="${x[0]}" ${current===x[0]?'selected':''}>${esc(x[1])}</option>`).join('')}</select>`
function intent(){
  if(!map)return empty('Your intent map will appear here','Start with a question or one of the three worked examples.')
  const m=map,fixed=m.example||m.mode==='calculator'||!!m.approved||busy(),errors=F.issues(m)
  const line=(k,h)=>`<div><div class="row spread"><h3>${h}</h3>${!fixed?ib('add','Plus','Add '+h.toLowerCase(),k):''}</div>${m[k].map((s,i)=>fixed?`<p>• ${esc(s)}</p>`:`<div class="row line">${txt(k+'.'+i,s,h)}${ib('remove','X','Remove item',k+'.'+i)}</div>`).join('')||'<p>None added</p>'}</div>`
  const btn=fixed?button('edit','Edit as new problem','Pencil','sm'):''
  const plan=m.nodes.map((n,i)=>{
    const opt=m.nodes.slice(0,i).map(k=>`<label class="tick"><input type="checkbox" data-need="${i}" value="${k.id}" ${n.needs.includes(k.id)?'checked':''}> ${k.id.toUpperCase()}</label>`).join('')
    return `<div class="nodeEdit"><div class="row"><span class="id">${n.id.toUpperCase()}</span>${fixed?'<b>'+esc(n.title)+'</b>':txt('nodes.'+i+'.title',n.title,'Deduction question')+ib('remove','X','Remove deduction','nodes.'+i)}</div><div class="row wrap nodeMeta">${fixed?pill(n.kind):select('nodes.'+i+'.kind',n.kind,['logic','math','evidence','proof','reasoning','forecast'].map(x=>[x,x]),'Check type')} ${fixed?esc(n.needs.length?'Depends on '+n.needs.join(', ').toUpperCase():'Independent'):opt?'Depends on '+opt:'Independent'}</div></div>`
  }).join('')
  return `${title('Intent map','Check the scope and dependencies. Approval locks this version.',btn)}
   ${m.example?tip('This is a prepared example. To run the question through a model, choose Edit as new problem.','BookOpen'):m.mode==='calculator'?tip('The arithmetic parser can run this expression without a model.','Calculator'):''}
   ${card('Problem',`<p class="quote">${esc(m.q)}</p>${m.source?`<details><summary>Source text</summary><p class="quote">${esc(m.source)}</p></details>`:''}<h3>Goal</h3>${fixed?'<p>'+esc(m.goal)+'</p>':txt('goal',m.goal,'Goal')}<div class="cols space">${line('rules','Constraints')}${line('assumptions','Assumptions')}</div>`,pill(m.approved?'Approved':m.planner||'Worked example',m.approved?'green':''))}
   ${card('Outcomes',m.ends.map((e,i)=>`<div class="nodeEdit"><div class="row"><span class="id">E${i+1}</span>${fixed?'<b>'+esc(e.text)+'</b>':txt('ends.'+i+'.text',e.text,'Outcome')+ib('remove','X','Remove outcome','ends.'+i)}</div>
    <div class="row wrap nodeMeta">${fixed?pill(e.node.toUpperCase(),'green'):select('ends.'+i+'.node',e.node,[['','Select deduction'],...m.nodes.map(x=>[x.id,x.id.toUpperCase()])],'Outcome dependency')} <small>${e.quote&&m.q.includes(e.quote)?'From your question · “'+esc(e.quote)+'”':e.added?'Added by you':'Inferred goal'}</small></div></div>`).join('')+
    (!fixed?`<div class="row spread space"><h3>Precision</h3>${select('precision',m.precision,[['as asked','As requested'],['exact','Exact'],['exact only','Exact only'],['approximate','Approximate'],['both','Keep separate']],'Precision')}</div>`:''),fixed?'':button('add','Add outcome','Plus','sm','ends'))}
   ${card('Deduction plan',plan,!fixed?button('add','Add step','Plus','sm','nodes'):'')}
   <div id="issues">${errors.length?tip(esc(errors.join(' ')),'AlertTriangle','warn'):''}</div>
   <div class="card"><div class="row spread wrap"><div><b>${m.example?'Prepared walkthrough':m.mode==='calculator'?'Local calculation':m.depth==='research'?'Research · up to 28 calls':'Standard · up to 12 calls'}</b><p>${m.nodes.length} deductions · ${m.ends.length} outcomes</p></div>
    <div class="row wrap">${m.mode==='device'?button('gpuMap','Approve for GPU','Download','outline','',errors.length||busy()?'disabled':''):''}
    ${button('approve',m.example?'Replay example':m.mode==='calculator'?'Calculate':D.ready?'Run on device':'Set up local AI','Play','primary','',errors.length||busy()?'disabled':'')}</div></div>
    ${m.mode==='device'?'<p class="note">Approve for GPU downloads a private notebook with this map and any supplied text. You choose when to upload it to Kaggle or Colab.</p>':''}</div>`
}
const noRun=()=>empty('No run selected','Approve an intent map to begin, or open a saved run.',map?go('map','Review map','Workflow','primary'):go('problem','New problem','Plus','primary'))
const statusRow=r=>`<div class="row wrap statsline">${tag(r.status)}${pill(mode(r))} <small>${r.calls} model calls · ${r.nodes.length} deductions · ${r.finished?Math.max(0,Math.round((r.finished-r.at)/1000))+'s':'Running'}</small></div>`
function graph(){
  const nodes=run.nodes,pos=new Map(),depths=nodes.map(n=>{const x=Math.max(-1,...n.needs.map(k=>pos.get(k)))+1;pos.set(n.id,x);return x})
  const level=Math.max(...depths),height=54*Math.max(...depths.map(x=>depths.filter(t=>t===x).length))+16,width=(level+1)*108
  const point=(n,i)=>[54+108*depths[i],height/2+(depths.slice(0,i).filter(t=>t===depths[i]).length-(depths.filter(t=>t===depths[i]).length-1)/2)*54]
  const xy=nodes.map(point)
  const paths=nodes.map((n,i)=>n.needs.map(k=>{
    const [a,b]=xy[nodes.findIndex(x=>x.id===k)],[x,y]=xy[i]
    return `<path d="M${a+26} ${b} C${a+60} ${b}, ${x-60} ${y}, ${x-30} ${y}" marker-end="url(#arr)"/>`
  }).join('')).join('')
  return `<div class="graph"><div style="position:relative;width:${width}px;height:${height}px;margin:auto"><svg width="${width}" height="${height}" stroke="currentColor" fill="none"><defs><marker id="arr" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" stroke="currentColor"/></marker></defs>${paths}</svg>${nodes.map((n,i)=>`<button class="graphNode ${sel===n.id?'active':''}" data-a="node" data-v="${n.id}" title="${esc(n.title)}" style="left:${xy[i][0]-26}px;top:${xy[i][1]-17}px">${n.id.toUpperCase()}</button>`).join('')}</div></div>`
}
function gradeToolbar(r,n,role){
  if(r.kind!=='device'||!r.finished||r.manual||r.blockedRoles.length||n.replies[role]?.state!=='answered')return ''
  const key=F.assessment(r,n,role,true).key
  const grade=feedback.find(x=>x.key===key)
  const value=n.id+'.'+role+'.'
  return `<div class="row wrap gradebar"><small>Your check</small>${button('rate','Correct','','sm '+(grade?.ok?'rated':' '),value+'1')}${button('rate','Wrong','','sm '+(grade?.ok===false?'rated danger':''),value+'0')}${grade?ib('rate','X','Remove rating',value+'remove'):''}</div>`
}
function reasoning(){
  if(!run)return noRun()
  const r=run,n=nodeBy(sel)||r.nodes[0];sel=n.id
  const live=r.status==='running',a=r.attempts.find(x=>x.status==='active')
  const cells=F.roles.map(role=>{
    const x=n.replies[role]
    return `<div class="mini"><div class="row spread">${roleName(role)}${r.kind==='example'&&x?pill('Prepared'):tag(x?.state||(live?'pending':'missing'))}</div><p class="quote">${esc(x?.answer||'')}</p>${x?.reason?'<small>'+esc(x.reason)+'</small>':''}${gradeToolbar(r,n,role)}</div>`
  }).join('')
  const choices=r.nodes.map(k=>`<button data-a="node" data-v="${k.id}" class="item ${k.id===n.id?'selected':''}"><div class="row spread"><b>${k.id.toUpperCase()}</b>${tag(k.state)}</div><p>${esc(k.title)}</p></button>`).join('')
  return `${title('Deductions','Select a step to inspect the responses and dependencies.',live?go('deep','Live log','Activity'):go('answer','View answer','ArrowRight','primary'))}
   ${statusRow(r)}
   ${live?tip(a?esc(a.role+' · '+a.stage+' · '+a.ids.join(', ').toUpperCase())+' — running on shared weights. Each call may take a few minutes.':esc(r.events.at(-1)?.action||'Starting'),'Activity'):''}
   ${graph()}<div class="split"><div class="picker">${choices}</div>
   <section class="card detail"><div class="row spread"><b>${n.id.toUpperCase()} · Revision ${n.rev}</b>${tag(n.state)}</div>
   <h2>${esc(n.title)}</h2><p class="quote">${esc(n.state==='blocked'||n.state==='refuted'?n.why:n.result||n.why)}</p>
   ${n.checked!=null?tip(esc(n.expr)+' = '+esc(F.shortNum(n.checked)),'Calculator'):''}
   ${r.kind!=='calculator'?'<div class="cols roleGrid">'+cells+'</div>':''}
   ${n.checks.map(x=>tip('<b>'+esc(x.role)+' · '+esc(x.action)+'</b><br>'+esc(x.text),'ScanSearch')).join('')}
   ${(n.objections||[]).map(x=>tip(esc(x),'CircleAlert','warn')).join('')}
   <div class="row wrap spread space"><small>Reopening affects ${F.affected(r.nodes,n.id).join(', ').toUpperCase()}</small>${!live&&n.state!=='refuted'?button('reject','Reject claim','CircleAlert','sm danger',n.id):''}${!live&&!r.imported?button('reopen','Reopen branch','RotateCcw','sm',n.id):''}</div>
   </section></div>`
}
function evidence(){
  if(!run)return noRun()
  const r=run
  return `${title('Evidence','Each check states what was established and what still needs review.')}
   ${tip('Agreement alone cannot verify a claim. A calculation checks the expression entered. It cannot establish that the expression fits the problem.','Scale')}
   ${r.map.source?card('User-supplied text','<p class="quote">'+esc(r.map.source)+'</p>',pill('Unverified input')):''}
   ${card('Check register',r.nodes.map(n=>`<div class="entry"><div class="row spread"><button class="link" data-a="node" data-v="${n.id}">${n.id.toUpperCase()} · ${esc(n.title)}</button>${tag(n.state)}</div>
    ${n.checked!=null?tip(esc(n.expr)+' = '+esc(F.shortNum(n.checked)),'Calculator'):''}
    <p>${esc(n.why||(r.kind==='example'?'Prepared analysis. Review the argument in Deductions.':'No independent source verification.'))}</p>
    ${n.checks.map(c=>`<p><b>${esc(c.role)}</b> · ${esc(c.text)}</p>`).join('')}
    ${n.calculations?.length?tip(n.calculations.map(esc).join('<br>'),'Calculator'):''}
    ${(n.audit||[]).map(x=>tip(esc(x),'Calculator','warn')).join('')}</div>`).join(''))}
   ${go('answer','View answer','ArrowRight','primary')}`
}
function deep(){
  if(!run)return noRun()
  const r=run
  return `${title('Deep','Review how the controller allocated work, handled gaps and decided to stop.')}
   ${statusRow(r)}
   ${card('Decision log',`<ol class="timeline">${r.events.map(ev=>`<li><div class="row spread"><b>${esc(ev.action)}</b><small>${esc((ev.ids||[]).join(', ').toUpperCase())}</small></div><p>${esc(ev.why)}</p></li>`).join('')}</ol>`)}
   ${r.kind==='device'?card('Review allocation',`<p>All four roles get the first pass. Deep runs the control logic on each event. These relative weights set the priority for additional checks.</p><div class="tablewrap"><table><tr><th>Step</th>${F.peers.map(x=>'<th>'+x+'</th>').join('')}<th>Checks assigned</th></tr>${r.nodes.map(n=>`<tr><td>${n.id.toUpperCase()}</td>${F.peers.map(x=>'<td>'+esc(n.allocation[x])+'%</td>').join('')}<td>${esc(n.checks.map(x=>x.role).join(', ')||'—')}</td></tr>`).join('')}</table></div>`)+card('Model calls','<p>Planning calls are counted separately from the attempts below.</p>'+r.attempts.map(x=>`<div class="entry"><div class="row spread"><b>${esc(x.role)} · ${esc(x.stage)}</b><small>${esc(x.status)} ${x.ended&&x.started?Math.max(0,Math.round((x.ended-x.started)/1000))+'s':''}</small></div>${esc(x.reason||'')}</div>`).join('')):''}`
}
function answer(){
  if(!run)return noRun()
  const r=run,live=r.status==='running'
  const math=[...new Set(r.nodes.filter(n=>!['blocked','refuted'].includes(n.state)).flatMap(n=>n.calculations||[]))]
  return `${title('Answer',esc(r.map.q),go('problem','New problem','Plus','sm'))}
   ${statusRow(r)}
   ${r.imported?tip('Imported GPU record. Origin and correctness have not been independently verified.','Info'):''}
   ${card(r.manual?'Manual review':r.kind==='example'?'Worked conclusion':r.kind==='calculator'?'Result':'Assessment',`<div class="lead quote">${esc(r.nodes.some(n=>n.state==='refuted')?'A required claim was refuted. The conclusion was withheld.':r.summary||(live?'Work is in progress.':'No complete answer is available.'))}</div><p>${esc(r.caveat)}</p>${r.stop?tip(esc(r.stop),r.status==='done'?'CheckCheck':'CircleAlert',r.status==='done'?'':'warn'):''}
    <div class="row wrap space">${go('reason',live?'Follow progress':'View deductions','Network','primary')}${!live?button('copy','Copy report','Copy')+button('download','Run JSON','Download'):''}</div>`)}
    ${math.length?card('Checked calculations',math.map(x=>'<div class="entry">'+esc(x)+'</div>').join('')+'<p>The expressions were recalculated. Check that they fit your question.</p>'):''}
    ${r.answers.length?card('Outcomes',r.answers.map(e=>`<div class="entry row spread"><button class="link" data-a="node" data-v="${e.node}">${esc(e.text)}</button>${tag(e.state)}</div>`).join('')):''}
    ${card('Run details',`<div class="row spread wrap"><small>${esc(r.pkg)} · ${date(r.at)}</small>${go('deep','Deep log','Orbit','sm')+go('evidence','Evidence','ShieldCheck','sm')}</div>`)}`
}

const gpu=F.withPackage(GPUManifest),gpuLab=Lab.withEngine(gpu)
let gpuScores=read('gpuScores',[]),memPkg='gpu',rounds=1
const record=(name,value,desc)=>`<div class="mini"><small>${name}</small><div class="big">${esc(value)}</div><p>${desc}</p></div>`
function memory(){
  const counts=(memPkg==='gpu'?gpu:F).feedbackStats(feedback)
  const g=memPkg==='gpu',p=g?gpuLab.profile(gpuScores):profile(),manifest=g?GPUManifest:LocalInference.manifest
  return `${title('Package memory','Each model and controller version keeps its own track record.')}
  <div class="seg">${button('package','Notebook GPU','Cpu',g?'active':'','gpu')+button('package','Local AI','Laptop',!g?'active':'','local')}</div>
  ${card(g?'Qwen3 4B Instruct · GPU':'Qwen2.5 1.5B Instruct · CPU',`<p>${esc(manifest.model)}</p><small>Revision ${manifest.revision.slice(0,12)} · ${esc(manifest.dtype)} · Four independent prompts on shared weights</small>`,pill(g?gpu.pkg:F.pkg))}
  <div class="cols">${F.roles.map(r=>`<div class="card"><div class="row spread">${roleName(r)}${pill(p[r].n>=5?'In use':'Collecting data',p[r].n>=5?'green':'')}</div>
    <h2>${p[r].n?p[r].ok+' / '+p[r].n+' correct':'No scored responses'}</h2><p>${p[r].n<5?5-p[r].n+' more distinct graded tasks needed.':'Measured on numeric Lab questions only.'}</p></div>`).join('')}</div>
  ${card('Your checks',Object.entries(counts).map(([kind,row])=>`<div class="entry"><b>${esc(kind)}</b><p>${F.roles.filter(role=>row[role]).map(role=>esc(role)+' · '+row[role].ok+' / '+row[role].n+' correct'+(row[role].n>=5?' (active)':'')).join(' · ')}</p></div>`).join('')||'<p>In Deductions, mark individual model answers only when you know the outcome. Repeated ratings of the same step replace the earlier rating.</p>')}
  ${tip('After five rated steps of one type, Deep uses your checks to adjust priorities for that type. Low scores can prompt a more focused plan. Numeric Lab scores provide initial guidance on math and logic tasks. The first pass stays equal. No model weights are updated.','Database')}

  <div class="row spread space wrap">${g?button('gpuBlank','Get GPU notebook','Download','primary'):go('lab','Open Lab','FlaskConical','primary')}${button('clearScores','Reset this memory','Trash2','danger sm')}</div>`
}
function metrics(){
  const rows=historyRows.filter(r=>r.kind==='device'&&r.finished&&!r.manual)
  const counts=rows.reduce((a,r)=>a+r.calls,0)
  const nodes=rows.flatMap(r=>r.nodes),covered=nodes.filter(n=>F.roles.every(k=>['answered','abstained'].includes(n.replies[k]?.state))).length
  const labRows=[...gpuScores,...scores]
  return `${title('Metrics','Based on saved model runs. Worked examples and arithmetic are excluded.')}
  <div class="examplesGrid">${record('Model runs',rows.length,rows.filter(r=>r.imported).length+' imported from notebooks')+record('Model calls',counts,'Including planning and retries')+record('Full participation',nodes.length?covered+' / '+nodes.length:'—','Four replies or explicit abstentions')}</div>
  ${card('Performance by package',labRows.length?[['GPU',gpuLab.profile(gpuScores)],['Local AI',profile()]].map(([k,p])=>`<div class="entry"><h3>${k}</h3>${F.roles.map(r=>`<div class="row spaced"><b>${r}</b><progress value="${p[r].ok}" max="${p[r].n||1}"></progress><span>${p[r].n?p[r].ok+' / '+p[r].n:'No score'}</span></div>`).join('')}</div>`).join(''):'<p>No graded Lab tasks yet. A finished run does not measure accuracy.</p>',go('lab','Open Lab','FlaskConical','sm'))}
  ${card('Outcome status',Object.entries(nodes.reduce((o,n)=>(o[n.state]=(o[n.state]||0)+1,o),{})).map(([k,n])=>`<div class="entry row spread">${tag(k)} <b>${n} deductions</b></div>`).join('')||'<p>Run an original problem to see the distribution.</p>')}`
}
function historyView(){
  return `${title('History','The latest 30 runs are stored in this browser.',button('import','Import GPU run','Download','primary'))}
   ${historyRows.length?`<section class="card">${historyRows.map(r=>`<div class="entry row spread"><button class="item" data-a="history" data-v="${esc(r.id)}"><h3>${esc(r.map.q.slice(0,160))}</h3><div class="row wrap">${tag(r.status)}<small>${mode(r)} · ${date(r.at)} · ${r.calls} calls</small></div></button>${ib('delete','Trash2','Delete run',r.id)}</div>`).join('')}</section>`:empty('Nothing saved yet','Completed and stopped runs will appear here.')}
  <div class="row spread wrap space">${button('gpuBlank','GPU notebook','Download')}${historyRows.length?button('clearHistory','Clear history','Trash2','danger sm'):''}</div>`
}
function lab(){
  const latest=scores.slice(-4).reverse()
  return `${title('Lab','Test the controller and measure the four roles against generated answer keys.')}
    ${card('Controller diagnostics',`<p>Run eight local checks, including the ReLU counterexample, graph dependencies and forecast scoring.</p>${diag?`<h3>${diag.filter(x=>x.pass).length} of ${diag.length} passed</h3>${diag.map(t=>`<div class="entry"><div class="row spread"><b>${t.name}</b>${pill(t.pass?'Passed':'Failed',t.pass?'green':'red')}</div><p>${esc(t.detail)}</p></div>`).join('')}`:''}`,button('diagnostics','Run checks','Play','primary sm'))}
    ${card('Role evaluation',`<p>32 numeric question families. Each entity gets the same unseen question. The answer key stays hidden until grading. An ambiguous reply stays unscored.</p>
      <div class="row spread wrap space"><label class="row">Tasks <select id="rounds">${[1,5,12,32].map(n=>`<option ${n===rounds?'selected':''}>${n}</option>`).join('')}</select></label>
      ${button('eval',D.ready?'Run locally · '+(rounds*4)+' calls':'Set up local AI','Play','outline','',busy()?'disabled':'')}</div>
      ${labProgress?tip(esc(labProgress),'Activity'):''}<details><summary>All 32 families</summary><p>${Lab.topics.join(' · ')}</p></details>
      ${latest.map(x=>`<div class="entry"><h3>${esc(x.q)}</h3><small>Answer key · ${esc(x.value)}</small>${F.roles.map(k=>`<div class="row spread entry"><b>${k}</b><span>${esc(x.results[k].answer)}</span>${tag(x.results[k].grade)}</div>`).join('')}</div>`).join('')}`)}
    ${card('GPU evaluation','<p>Set LAB_EXERCISES in the notebook. Import the result in History to use those scores with the same GPU package.</p>',button('gpuBlank','Get notebook','Download','sm'))}
    ${card('ReLU audit','<p>Inspect the hand-built counterexample, numerical checks and exact assumptions. You can also send the same question through the model as a fresh task.</p>',button('example','Review map','Workflow','sm','relu'))}`
}
function pop(name,h,body){
  modal=name
  $('dialog').innerHTML=`<div class="row spread"><h2>${esc(h)}</h2>${ib('close','X','Close')}</div>${body}`
  if(!$('dialog').open)$('dialog').showModal()
}
function close(){modal='';$('dialog').close()}
$('dialog').addEventListener('close',()=>{if(!$('dialog').open)modal=''})
function setup(){
  pop('setup','Choose where to run',`<div class="mini setting"><div class="row spread"><h3>Notebook GPU</h3>${pill('Recommended','green')}</div>
   <p>Qwen3 4B Instruct · Kaggle or Colab. Use a private GPU notebook with Internet enabled. Availability depends on the provider.</p>
   <p>Build a map and choose Approve for GPU, or start with a blank notebook. Run the cells and import the result JSON in History.</p>
   <div class="row wrap">${button('gpuBlank','Get GPU notebook','Download','primary sm')+button('import','Import result','FileText','sm')}</div></div>
   <div class="mini setting"><div class="row spread"><h3>Local AI</h3>${pill(D.ready?'Loaded':'CPU · 1.58 GB')}</div>
    <p>Qwen2.5 1.5B Instruct · One shared model in this browser. A run can take several minutes. Keep this tab open.</p>
    <p>Loading fetches model files from Hugging Face and runtime files from jsDelivr unless installed locally. Your questions stay on this device. Browser caching varies.</p>
    ${loading?`<progress id="downloadBar" max="100" value="${progress}"></progress><p id="loadingLabel">${percent()}</p>${button('cancelLoad','Cancel loading','X','sm')}`:D.ready?button('unload','Unload model','Square','sm','',busy()?'disabled':''):button('load','Load local model','Download','outline','',busy()?'disabled':'')}
    ${fault?tip(esc(fault)+' Try the included Python launcher with --install, or use the GPU notebook.','CircleAlert','warn'):''}
    </div><small>Arithmetic and worked examples run without a download.</small>`)
}
const percent=()=>progress>=100?'Initializing the model…':progress?'Loading weights · '+progress+'%':'Connecting to the model files…'
function explain(role){
  pop('roles',role||'The four entities',`${(role?[role]:F.roles).map(k=>`<div class="entry">${roleName(k)}<p>${entity[k][2]}</p></div>`).join('')}
    ${tip('Deep checks each event. Center, Left and Right get equal initial turns. Extra checks follow task risk and scored performance. Token speed depends on hardware.','Activity')}<p>All four prompts use the same model. Their errors can be correlated.</p>`)
}
function download(name,content,type='application/json'){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function notebook(m){
  const bytes=new TextEncoder().encode(JSON.stringify({map:m||null,scores:gpuScores,ratings:gpu.feedbackStats(feedback)}))
  let raw=''
  for(const b of bytes)raw+=String.fromCharCode(b)
  const nb=JSON.stringify(GPUNotebook).replace('__MAP64__',btoa(raw))
  download(m?'FELLM-Approved.ipynb':'FELLM-GPU.ipynb',nb,'application/x-ipynb+json')
  pop('gpu','Run on a notebook GPU',`<ol class="guide"><li>Open <a rel="noreferrer" target="_blank" href="https://www.kaggle.com/code">Kaggle</a> or <a rel="noreferrer" target="_blank" href="https://colab.research.google.com/">Colab</a>. Import the downloaded notebook privately.</li>
    <li>Enable a GPU and Internet access. Run the cells in order. ${m?'This map is already approved.':'Review the map and set APPROVE to True before the last cell.'}</li>
    <li>Download FELLM-result.json from the output folder. Import it here to inspect the run.</li></ol>
    ${tip('The notebook includes '+(m?'your question, approved map, any attached source text and ':'')+'this package’s numeric Lab history and aggregate rating counts. Upload it only if you want the provider to process those contents.','LockKeyhole')}
    ${button('import','Import GPU run','FileText','primary')}`)
}
function checkGpu(payload){
  const r=payload.run||payload
  const fail=()=>{throw Error('This file is not a supported FELLM V3 GPU result.')}
  if(!r||r.manual||r.version!==3||r.pkg!==gpu.pkg||r.kind!=='device'||M.stable(r.manifest)!==M.stable(GPUManifest)||!gpu.okMap(r.map)||r.map.mode!=='device'||r.map.example)fail()
  if(!/^[\da-f-]{36}$/i.test(r.id)||r.nodes.length!==r.map.nodes.length||!r.finished||!Number.isFinite(r.at)||!Number.isFinite(r.finished)||!Number.isInteger(r.calls)||r.calls<0||r.calls>28||!['done','review','cancelled','blocked','limit','failed'].includes(r.status))fail()
  if(!Array.isArray(r.attempts)||!Array.isArray(r.events)||!Array.isArray(r.answers)||!Array.isArray(r.blockedRoles)||!Array.isArray(r.nodes)||!Array.isArray(r.map.rules)||!Array.isArray(r.map.assumptions))fail()
  for(const n of r.nodes){
    if(!/^d[1-9]\d*$/.test(n.id)||!Object.hasOwn(F.label,n.state)||!Number.isInteger(n.rev)||!n.replies||!n.allocation||!Array.isArray(n.checks)||!Array.isArray(n.calculations||[])||!Array.isArray(n.audit||[])||!Array.isArray(n.objections||[]))fail()
    for(const k of ['id','title','kind','needs'])if(M.stable(n[k])!==M.stable(r.map.nodes[r.nodes.indexOf(n)][k]))fail()
    if(!['draft','agreement','conflict','proof','blocked','review','unknown','cancelled','limit','refuted','failed'].includes(n.state)||n.checked!=null)fail()
  }
  if(r.answers.some(e=>!r.nodes.some(n=>n.id===e.node&&n.state===e.state))||r.events.some(e=>!Array.isArray(e.ids||[])))fail()
  if(typeof r.map.q!=='string'||typeof r.map.goal!=='string'||r.map.ends.some(e=>typeof e.text!=='string'||typeof e.node!=='string')||r.map.nodes.some(n=>typeof n.title!=='string'||!Array.isArray(n.needs)))fail()
  const rows=[]
  if(payload.scores&&!Array.isArray(payload.scores))fail()
  for(const x of payload.scores||[]){
    if(x.pkg!==gpu.pkg||!Number.isSafeInteger(x.seed)||x.seed<0)fail()
    const item=gpuLab.question(x.seed),results={}
    for(const role of F.roles){
      const a=x.results[role].answer
      if(typeof a!=='string'||a.length>300)fail()
      results[role]={answer:a,grade:gpuLab.grade(a,item.value)}
    }
    rows.push({...item,results,pkg:gpu.pkg})
  }
  return {r:{...r,imported:true},rows}
}
function importGpu(){
  const el=document.createElement('input');el.type='file';el.accept='.json'
  el.onchange=async()=>{
    try{
      const file=el.files[0]
      if(!file)return
      if(file.size>2e6)throw Error('Choose a result under 2 MB.')
      const {r,rows}=checkGpu(JSON.parse(await file.text()))
      if(busy())throw Error('Finish the current task first.')
      if(rows.length&&confirm('Import '+rows.length+' GPU Lab records? Only import files you produced. Scores will be recalculated.')){
        gpuScores=[...new Map([...gpuScores,...rows].map(x=>[x.q,x])).values()].slice(-300)
        save('gpuScores',gpuScores)
      }
      close();remember(r);openRun(r)
    }catch(e){toast(e.message)}
  }
  el.click()
}

function remember(r){
  historyRows=[r,...historyRows.filter(x=>x.id!==r.id)].slice(0,30)
  save('runs',historyRows)
}
function openRun(r){run=r;map=r.map;sel=r.nodes[0].id;save('map',map);route('answer')}
async function loadModel(){
  loading=true;fault='';progress=0;setup();render()
  try{
    await D.load(value=>{
      progress=value
      if($('deviceLabel'))$('deviceLabel').textContent=disk()
      if($('downloadBar')){$('downloadBar').value=progress;$('loadingLabel').textContent=percent()}
    })
    if(modal==='setup')close()
    toast('Model loaded. Ready to run on this device.')
  }catch(e){fault=loading?'The local model could not load. '+String(e.message).slice(0,160):''}
  finally{loading=false;if(modal==='setup')setup();render()}
}
async function start(kind,fn){
  if(busy())return toast('A task is already running.')
  controller=new AbortController();stopKind=kind
  const signal=controller.signal
  try{render();await fn(signal)}
  catch(e){
    if(run?.status==='running'&&kind==='run'){
      run.status=signal.aborted?'cancelled':'failed';run.stop='The run stopped before completion.';run.finished=Date.now();remember(run)
    }
    toast(signal.aborted?'Stopped. Reload the model before another run.':e.message)
  }finally{controller=null;stopKind='';labProgress='';render()}
}
function newMap(m){map=m;save('map',m);route('map')}
async function doPlan(){
  const q=draft.q.trim()
  if(!q){$('question').focus();return toast('Enter a problem first.')}
  await start('plan',async signal=>{
    const m=await F.plan(q,draft.source.trim(),draft.depth,D,signal,profile())
    if(!signal.aborted)newMap(m)
  })
}
function execute(r){
  run=r;map=r.map;sel=r.nodes.find(n=>n.state==='pending')?.id||r.nodes[0].id;save('map',map)
  route('reason')
  return start('run',async signal=>{
    await F.execute(r,{device:D,signal,change(){if(['deep','reason','answer','evidence'].includes(page))render()},pause:()=>new Promise(resolve=>setTimeout(resolve,220))})
    remember(r)
    if(page==='reason'||page==='map')route('answer')
    else if(page!=='answer')toast('Run saved to History.')
  })
}
function editMap(action,v){
  const m=map
  if(!m||m.approved||m.example||m.mode==='calculator')return
  const nextId=()=>'d'+(Math.max(0,...m.nodes.map(n=>Number(n.id.slice(1))))+1)
  if(action==='add'){
    if(v==='nodes'){
      if(m.nodes.length>=(F.preset[m.depth]?.nodes||4))return toast(m.depth==='research'?'Research supports eight steps.':'Select Research on the Problem page for up to eight steps.')
      m.nodes.push({id:nextId(),title:'',needs:m.nodes.length?[m.nodes.at(-1).id]:[],kind:'logic'})
    }else if(v==='ends')m.ends.push({text:'',node:m.nodes.at(-1)?.id||'',added:true})
    else m[v].push('')
  }else{
    const [kind,k]=v.split('.')
    const [old]=m[kind].splice(+k,1)
    if(kind==='nodes'){
      m.nodes.forEach(x=>x.needs=x.needs.filter(y=>y!==old.id))
      m.ends.forEach(e=>{if(e.node===old.id)e.node=''})
    }
  }
  save('map',m);render()
}
function updateField(el){
  const path=el.dataset.field.split('.')
  const field=path.pop(),obj=path.reduce((o,k)=>o[k],map)
  obj[field]=el.value
  if(field==='precision'){
    if(el.value==='both'&&!map.ends.some(e=>e.branch==='approximate')){
      const n=map.nodes.at(-1)
      const id='d'+(Math.max(0,...map.nodes.map(e=>Number(e.id.slice(1))))+1)
      if(map.nodes.length<F.preset[map.depth].nodes){
        map.nodes.push({id,title:'Evaluate the separate approximate target and its tolerance.',kind:'math',needs:[],branch:'approximate'})
      }
      map.ends.push({text:'Approximate result with explicit error tolerance',node:map.nodes.at(-1)?.id||n?.id||'',branch:'approximate',added:true})
    }else if(el.value!=='both'){
      map.ends=map.ends.filter(e=>e.branch!=='approximate')
      const auto=map.nodes.find(n=>n.branch==='approximate')
      if(auto&&!map.ends.some(e=>e.node===auto.id)&&!map.nodes.some(n=>n.needs.includes(auto.id)))map.nodes=map.nodes.filter(n=>n!==auto)
    }
  }
  save('map',map)
}
document.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='question'||el.id==='sourceText'){
    if(el.id==='question'){draft.q=el.value;$('count').textContent=el.value.length+' / 3000'}else draft.source=el.value
    save('draft',draft)
  }
  if(el.dataset.field&&el.tagName==='INPUT'){
    updateField(el)
    const errors=F.issues(map)
    document.querySelectorAll('[data-a="approve"],[data-a="gpuMap"]').forEach(b=>b.disabled=busy()||!!errors.length)
    if($('issues'))$('issues').innerHTML=errors.length?tip(esc(errors.join(' ')),'AlertTriangle','warn'):''
  }
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='rounds'){rounds=Number(el.value);render()}
  if(el.dataset.need){
    const n=map.nodes[+el.dataset.need];n.needs=el.checked?[...n.needs,el.value]:n.needs.filter(x=>x!==el.value)
    save('map',map);render()
  }
  if(el.dataset.field&&el.tagName==='SELECT'){updateField(el);render()}
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu){menu=false;render()}
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&e.target.id==='question'&&!busy())doPlan()
})
async function act(a,v){
  if(['plan','example','edit','approve','gpuMap','history','reopen','retry','delete','clearHistory','eval','import','clearScores','calc'].includes(a)&&busy())return toast('Finish or stop the current task first.')
  switch(a){
    case 'menu':menu=!menu;$('root').className=menu?'menu':'';break
    case 'theme':theme=theme==='dark'?'light':'dark';save('theme',theme);render();break
    case 'go':close();route(v);break
    case 'close':close();break
    case 'role':explain(v);break
    case 'roles':explain();break
    case 'help':pop('help','How FELLM works',`<ol class="guide"><li>Enter your question. Add any text the roles should consult.</li><li>Check the intent map. Edit the outcomes, assumptions and dependencies.</li><li>Run on this computer or download an approved notebook for a hosted GPU.</li><li>Inspect each deduction and its evidence. Reopen a local branch to challenge it.</li></ol><p>Standard allows one extra review. Research allows up to three. Neither mode searches the web. Model output can be wrong.</p>${button('setup','Set up a model','Cpu','primary')}`);break
    case 'source':extra=!extra;render();if(extra)$('sourceText').focus();break
    case 'depth':draft.depth=v;save('draft',draft);render();toast(v==='research'?'Up to 8 deductions, 3 reviews and 28 calls.':'Up to 4 deductions, 1 review and 12 calls.');break
    case 'plan':await doPlan();break
    case 'calc':newMap(F.localMap('(18 + 6) × 4'));break
    case 'edit':draft={q:map.q,source:map.source,depth:map.depth};extra=!!draft.source;save('draft',draft);route('problem');break
    case 'example':newMap(C.caseMap(v));break
    case 'add':case 'remove':editMap(a,v);break
    case 'gpuBlank':notebook();break
    case 'gpuMap':{
      const m=M.clone(map);delete m.approved
      if(m.mapCalls){m.planner='Reviewed browser map';m.mapCalls=0}
      map=F.approve(m);save('map',map);render();notebook(map);break
    }
    case 'approve':
      if(map.mode==='device'&&!D.ready){setup();break}
      await execute(F.runFor(map.approved?map:F.approve(map),profile()));break
    case 'setup':setup();break
    case 'load':if(!loading&&!busy())await loadModel();break
    case 'cancelLoad':loading=false;D.close();fault='';close();render();break
    case 'unload':if(!busy()){D.close();close();render()}break
    case 'stop':controller?.abort();break
    case 'node':sel=v;if(page==='reason'){render();if(innerWidth<780)document.querySelector('.detail')?.scrollIntoView({block:'start'})}else route('reason');break
    case 'reject':
      pop('reject','Reject '+v.toUpperCase(),`<p>Describe the counterexample or error. This creates a separate user review, keeps the original record and withholds dependent conclusions.</p><textarea id="refutation" maxlength="350" aria-label="Reason" placeholder="What contradicts this claim?"></textarea>${button('confirmReject','Reject and withhold','CircleAlert','danger',v)}`)
      break
    case 'confirmReject':{
      const objection=$('refutation').value
      if(!objection.trim()){$('refutation').focus();break}
      const review=F.rejectClaim(run,v,objection)
      remember(review);close();openRun(review);break
    }
    case 'reopen':
      if(run.kind==='device'&&!D.ready){setup();break}
      pop('reopen','Reopen '+v.toUpperCase(),`<p>A new run will recheck ${F.affected(run.nodes,v).join(', ').toUpperCase()}. The original stays in History.</p><textarea id="objection" maxlength="350" placeholder="What needs a second look?" aria-label="Objection"></textarea>${button('retry','Reopen branch','RotateCcw','primary',v)}`);break
    case 'retry':{const text=$('objection').value;close();await execute(F.newRevision(run,v,text));break}
    case 'copy':{
      const report=F.packageReport(run)
      try{await navigator.clipboard.writeText(report);toast('Report copied.')}catch{pop('copy','Copy report',`<textarea id="report" readonly>${esc(report)}</textarea>`);$('report').select()}
      break
    }
    case 'download':download('FELLM-'+run.id.slice(0,8)+'.json',JSON.stringify(run,null,2));break
    case 'history':openRun(historyRows.find(r=>r.id===v));break
    case 'delete':case 'clearHistory':
      if(confirm(a==='delete'?'Delete this saved run?':'Delete all saved runs on this device?')){
        historyRows=a==='delete'?historyRows.filter(r=>r.id!==v):[]
        if(a==='clearHistory'||run?.id===v){run=historyRows[0];map=run?.map||null;save('map',map)}
        save('runs',historyRows);render()
      }break
    case 'rate':{
      const [id,role,score]=v.split('.')
      const row=F.assessment(run,nodeBy(id),role,score==='1')
      feedback=feedback.filter(x=>x.key!==row.key)
      if(score!=='remove')feedback.push(row)
      feedback=feedback.slice(-3000);save('feedback',feedback);render()
      toast(score==='remove'?'Rating removed.':'Review saved for this package.')
      break
    }
    case 'package':memPkg=v;render();break
    case 'clearScores':
      if(confirm('Delete this package’s Lab scores and your role ratings?')){
        feedback=feedback.filter(x=>x.pkg!==(memPkg==='gpu'?gpu:F).pkg);save('feedback',feedback)
        if(memPkg==='gpu'){gpuScores=[];save('gpuScores',[])}else{scores=[];save('scores',[])}
        render()
      }break
    case 'import':importGpu();break
    case 'diagnostics':diag=Lab.diagnostics(Math.floor(Math.random()*1e7));render();break
    case 'eval':
      if(!D.ready){setup();break}
      await start('lab',async signal=>{
        for(let j=0;j<rounds;j++){
          const seed=(scores.at(-1)?.seed??-1)+1
          const row=await Lab.evaluate(seed,D,signal,role=>{labProgress=`Task ${j+1} / ${rounds} · ${role}`;if(page==='lab')render()})
          if(signal.aborted)return
          scores=[...scores,row].slice(-300);save('scores',scores)
        }
        toast('Lab complete. View the scores in Memory.')
      });break
  }
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(a&&a.hash===location.hash){menu=false;$('root').className=''}
  const btn=e.target.closest('[data-a]')
  if(btn&&!btn.disabled)act(btn.dataset.a,btn.dataset.v).catch(err=>toast(err.message))
})
render()
})()

