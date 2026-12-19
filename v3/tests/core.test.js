'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const F=require('../app/engine'),C=require('../app/cases'),M=require('../app/core'),L=require('../app/device'),lab=require('../app/lab')
const gpu=F.withPackage(require('../gpu/manifest.json'))
const make=(m=F.localMap('What happens?'))=>F.runFor(F.approve(m))
const fake=(answer='An unverified response.',manifest=L.manifest)=>({ready:true,ask:async req=>{
  req.onStart?.()
  return {...manifest,text:typeof answer==='function'?await answer(req):answer}
}})
const run=(question,reply,extra={})=>F.execute(make(F.localMap(question)),{device:fake(reply),...extra})
test('scope must be approved before work',()=>{
  const m=F.localMap('What follows?')
  assert.throws(()=>F.runFor(m))
  const signed=F.approve(m)
  signed.goal='New goal'
  assert.throws(()=>F.runFor(signed))
})
test('goal, prerequisite order and unique IDs checked',()=>{
  const m=F.localMap('What follows?')
  m.goal=''
  m.nodes[0].needs=['d2']
  m.nodes[1].id='d1'
  m.ends[0].node='d9'
  assert.ok(F.issues(m).length>=4)
})
test('approval cannot be relabeled as a calculator',()=>{
  const m=F.localMap('Tell me something.')
  m.mode='calculator'
  assert.throws(()=>F.approve(m))
})
test('scope conflict blocks approval until explicitly resolved',()=>{
  const m=F.localMap('Exact solution. An approximation is acceptable.')
  assert.throws(()=>F.approve(m))
  m.precision='both'
  assert.throws(()=>F.approve(m))
  m.ends.push({node:'d1',branch:'approximate',text:'Estimate'})
  assert.ok(F.okMap(F.approve(m)))
})
test('the proof requirement cannot be bypassed by a method label',()=>{
  const m=F.localMap('Prove universal convergence.')
  const n={kind:'method',replies:Object.fromEntries(F.roles.map(r=>[r,{state:'answered',answer:'Converges.'}]))}
  assert.equal(F.classify(m,n),'proof')
  n.refutation={confirmed:true}
  assert.equal(F.classify(m,n),'refuted')
})
test('no-response, abstention and generic echo differ',()=>{
  const m=F.localMap('How many?')
  assert.equal(F.parseReply('D1: unknown',m.nodes).d1.state,'abstained')
  assert.equal(F.parseReply('D1: answer here',m.nodes).d1.state,'missing')
  assert.equal(F.parseReply('D1: Some response',m.nodes).d2.state,'missing')
  assert.equal(F.parseReply('D1: Yes | supplied\nD2: seven',m.nodes).d1.reason,'supplied')
})
test('one event-driven controller, three equal peers',()=>{
  assert.deepEqual(F.peers,['Center','Left','Right'])
  for(const k of ['math','forecast','evidence','proof','logic','reasoning']){
    assert.equal(Object.values(F.allocate(k)).reduce((a,b)=>a+b),100)
  }
})
test('fresh questions pass through a map, no model without consent',async()=>{
  const m=await F.plan('Try a new plan','','standard')
  assert.equal(m.mapCalls,0)
  assert.equal(m.mode,'device')
  await assert.rejects(F.execute(make(m)),/Load/)
})
test('a provided passage is preserved, no accidental calculator',()=>{
  assert.equal(F.localMap('4 + 4','Use as an example.').mode,'device')
})
test('planning uses an actual device response without solving',async()=>{
  const m=await F.plan('Why is the grass green?','','standard',fake('1. What is chlorophyll?\n2. What frequencies are reflected?'))
  assert.equal(m.mapCalls,1)
  assert.equal(m.nodes[1].title,'What frequencies are reflected?')
})
test('unseen arithmetic, powers and division by zero',async()=>{
  for(const [q,a] of [['(18+6) × 4',96],['What is 6/2?',3],['-2^2',-4],['2+3*4',14],['round(10.206,2)',10.21]]){
    const r=await F.execute(make(F.localMap(q)))
    assert.equal(r.summary,String(a))
    assert.equal(r.calls,0)
    assert.equal(r.status,'done')
  }
  assert.equal(C.evalExpression('1/0'),null)
  assert.equal(C.evalExpression('process.exit(1)'),null)
})
test('agreement never establishes proof',async()=>{
  const r=await run('Guarantee convergence for arbitrary networks.','D1: yes\nD2: yes\nD3: yes')
  assert.equal(r.status,'review')
  assert.match(r.summary,/unproved/)
  assert.ok(r.nodes.every(n=>n.state==='proof'))
  assert.doesNotMatch(F.packageReport(r),/SOURCE FOUND|verified proof/i)
})
test('machine arithmetic detects a conflicting calculation',async()=>{
  const r=await run('Determine the cost.','3 + 4 = 9')
  assert.equal(r.nodes[0].state,'conflict')
  assert.match(r.summary,/withheld|calculation/)
})
test('agreement is never evidence',async()=>{
  const r=await run('Will the bus come?','yes')
  assert.equal(r.status,'review')
  assert.ok(r.nodes.every(n=>n.state==='agreement'))
})
test('first pass is sealed, rotating peers get all questions, extra check runs',async()=>{
  const seen=[]
  const r=await run('Which matters?',req=>{
    if(req.user.includes('Task:'))seen.push(req.user)
    return 'PRIVATE_REPLY'
  })
  assert.equal(seen.length,8)
  assert.ok(seen.every(p=>!p.includes('PRIVATE_REPLY')))
  assert.equal(r.attempts[0].role,'Deep')
  assert.notEqual(r.attempts[1].role,r.attempts[5].role)
  assert.equal(r.attempts.filter(x=>x.stage==='challenge').length,1)
  assert.ok(r.nodes.every(n=>F.roles.every(role=>n.replies[role].state==='answered')))
  assert.ok(r.calls<=12)
})
test('a missing initial reply is retried without discarding good work',async()=>{
  let i=0
  const r=await run('What should I eat?',()=>++i===1?'':'test answer')
  assert.ok(r.attempts.some(t=>t.stage==='retry'&&t.role==='Deep'))
  assert.equal(r.nodes[0].replies.Deep.state,'answered')
})
test('blocked dependencies do not stop unrelated work',async()=>{
  const m=F.localMap('What should I consider?')
  m.nodes.push({id:'d3',title:'Which alternatives?',kind:'logic',needs:[]})
  const r=await F.execute(make(m),{device:fake(req=>req.user.includes('D1:')?'D1: unknown\nD2: ok':'D3: an alternative')})
  assert.equal(r.nodes[0].state,'unknown')
  assert.equal(r.nodes[1].state,'blocked')
  assert.equal(r.nodes[2].state,'agreement')
  assert.equal(r.status,'blocked')
})
test('call cap preserves the reason for never attempted work',async()=>{
  const r=await run('Explain why.','Yes',{max:3})
  assert.equal(r.status,'limit')
  assert.equal(r.calls,0)
  assert.match(r.stop,/Never attempted/)
})
test('cancelled run has no stale conclusion',async()=>{
  const ctl=new AbortController()
  const r=await run('Try again.',()=>{ctl.abort();return 'unsuitable'},{signal:ctl.signal})
  assert.equal(r.status,'cancelled')
  assert.equal(r.summary,'')
})
test('device response and run manifest must match the package',async()=>{
  const r=await F.execute(make(),{device:fake('Unreliable', {model:'unknown'})})
  assert.equal(r.blockedRoles.length,4)
  assert.match(r.summary,/identity/)
  assert.notEqual(F.pkg,gpu.pkg)
  const changed=make()
  changed.manifest={...L.manifest,dtype:'other'}
  await assert.rejects(F.execute(changed,{device:fake('ok')}),/changed/)
})
test('a confirmed rejection is visible in the copied report',async()=>{
  const r=await run('How many items?','yes')
  r.nodes[0].state='refuted'
  r.summary='DO_NOT_COPY'
  const report=F.packageReport(r)
  assert.match(report,/withheld/)
  assert.doesNotMatch(report,/DO_NOT_COPY/)
})
for(const k in C.cases)test('worked case '+k+' uses zero calls and four labeled contributions',async()=>{
  const r=await F.execute(make(C.caseMap(k)))
  assert.equal(r.calls,0)
  assert.ok(r.nodes.every(n=>F.roles.every(x=>n.replies[x].type==='prepared')))
  if(k==='relu'){
    assert.equal(r.nodes[0].checked,10)
    assert.equal(r.nodes[1].checked,43/216)
    assert.equal(r.nodes[2].checked,25/576)
    assert.equal(r.answers[0].state,'infeasible')
  }
  if(k==='goa')assert.equal(r.nodes.at(-1).checked,745)
  if(k==='forecast')assert.ok(Math.abs(r.nodes.at(-1).checked-.2625)<1e-12)
})
test('a changed example cannot display a stale prepared answer',()=>{
  const m=C.caseMap('relu');m.goal='Invent new proof'
  assert.throws(()=>F.approve(m))
})
test('reopening preserves sibling steps and original, blocks downstream conclusions',async()=>{
  const r=await F.execute(make(C.caseMap('forecast')))
  const r2=F.newRevision(r,'d2','Wrong event')
  assert.equal(r2.nodes[2].rev,1)
  assert.equal(r2.nodes[3].rev,2)
  assert.equal(r2.parent,r.id)
  await F.execute(r2)
  assert.equal(r2.nodes[3].state,'blocked')
  assert.equal(r2.summary,'')
  assert.ok(r.summary)
})
test('32 repeatable Lab families with fresh numeric keys',()=>{
  const names=new Set()
  for(let seed=0;seed<2048;seed++){
    const item=lab.question(seed)
    names.add(item.topic)
    assert.equal(lab.grade(item.value,item.value),'correct')
    assert.deepEqual(item,lab.question(seed))
    assert.equal(lab.grade('maybe 1',item.value),'unscored')
  }
  assert.equal(names.size,32)
  assert.equal(C.score(1.5,1,1),null)
})
test('Lab profiles ignore duplicates, ambiguous answers and other packages',async()=>{
  const rows=[]
  for(let seed=0;seed<6;seed++)rows.push(await lab.evaluate(seed,fake(String(lab.question(seed).value)),new AbortController().signal))
  rows[0].results.Deep.answer='maybe'
  rows[1].pkg=gpu.pkg
  const p=lab.profile([...rows,...rows])
  assert.equal(p.Center.n,5)
  assert.equal(p.Deep.n,4)
  assert.equal(p.Center.ok,5)
  assert.equal(lab.withEngine(gpu).profile(rows).Center.n,1)
})
test('Deep can adapt numeric allocation after five labels',()=>{
  assert.deepEqual(F.allocate('math',{Left:{n:4,ok:0}}),F.allocate('math'))
  assert.ok(F.allocate('math',{Left:{n:5,ok:5}}).Left>F.allocate('math').Left)
})
test('all offline diagnostics pass',()=>assert.ok(lab.diagnostics().every(t=>t.pass)))

test('recorded rejection creates a new review and withholds all dependent claims',async()=>{
  const r=await F.execute(make(C.caseMap('forecast')))
  assert.throws(()=>F.rejectClaim(r,'d2',''))
  const x=F.rejectClaim(r,'d2','The result was disputed.')
  assert.equal(x.nodes[1].state,'refuted')
  assert.equal(x.nodes[3].state,'blocked')
  assert.equal(x.nodes[2].state,'math')
  assert.equal(x.parent,r.id)
  assert.ok(!F.packageReport(x).includes(r.summary))
  assert.ok(F.packageReport(x).includes('The result was disputed.'))
  assert.equal(r.nodes[3].state,'math')
})
test('GPU Deep routes to an eligible reviewer without changing the graph',async()=>{
  const cfg=require('../gpu/manifest.json')
  const m=gpu.approve(gpu.localMap('State the result.'))
  const r=await gpu.execute(gpu.runFor(m),{device:fake(req=>req.tokens===32?'D2 | Right | evidence':'D1: possible\nD2: possible',cfg)})
  assert.equal(r.nodes.length,2)
  assert.equal(r.nodes[1].checks[0].role,'Right')
  assert.ok(r.events.some(x=>x.why.includes('Deep selected')))
})
test('GPU ignores an invented routing target and stays within budget',async()=>{
  const cfg=require('../gpu/manifest.json')
  const m=gpu.approve(gpu.localMap('State the result.','','research'))
  const r=await gpu.execute(gpu.runFor(m),{device:fake(req=>req.tokens===32?'D99 | Fifth | change goal':'D1: possible\nD2: possible',cfg)})
  assert.ok(r.events.some(x=>x.action==='Routing fallback'))
  assert.ok(r.calls<=28)
  assert.equal(r.nodes.length,2)
  assert.equal(r.attempts.filter(t=>t.stage==='challenge').length,2)
})
test('reviewed role feedback is deduplicated, isolated, scoped and used by Deep',async()=>{
  const r=await run('Question about 500 people?','A draft')
  const step=r.nodes[1],rows=[]
  assert.equal(step.kind,'math')
  for(let j=0;j<5;j++){
    const entry={...r,map:{...r.map,q:'My question '+j}}
    rows.push(F.assessment(entry,step,'Left',false))
  }
  const stats=F.feedbackStats([...rows,...rows])
  assert.equal(stats.math.Left.n,5)
  assert.equal(stats.math.Left.ok,0)
  assert.deepEqual(gpu.feedbackStats(rows),{})
  const p=F.profileFor({},stats)
  assert.match(F.memoryHint(p,'math'),/equation/)
  assert.equal(F.memoryHint(p,'evidence'),'')
  assert.ok(F.allocate('math',p).Left<F.allocate('math').Left)
  assert.throws(()=>F.assessment({...r,kind:'example'},step,'Left',true))
})
test('valid calculations from independent replies reach the final prompt without clipping the conclusion',async()=>{
  let last=''
  const r=await run('How many after giving away 4 of 10?',req=>{
    if(req.user.includes('Checked calculations:')){
      last=req.user
      return 'Review the inputs. Begin with ten. Subtract four. Final answer is six.'
    }
    return '10 - 4 = 6'
  })
  assert.match(last,/10 - 4 = 6/)
  assert.match(r.summary,/Final answer is six/)
  assert.match(F.packageReport(r),/Checked calculation/)
  assert.equal(r.status,'review')
})
