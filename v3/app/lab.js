/* Reproducible English exercises. No model grades its own work. */
((root,make)=>{
  if(typeof module!=='undefined')module.exports=make(require('./engine.js'),require('./cases.js'),require('./core.js'))
  else root.Lab=make(root.FELLM,root.Cases,root.Mool)
})(globalThis,function makeLab(F,C,M){
  'use strict'
  const topics=['Difference','Division','Remainder','Proportion','Sale price','Simple interest','Average','Distance','Rate','Rectangle','Perimeter','Volume','Consecutive numbers','Arithmetic sequence','Geometric sequence','Powers','Square root','Solve for x','Combinations','Permutations','Set union','Probability','Brier loss','Weighted sum','Binary conversion','Median','Range','Calendar','Unit conversion','Logic','Work rate','Break-even']
  function question(seed=1){
    let h=seed>>>0
    const int=n=>((h=(Math.imul(1664525,h)+1013904223)>>>0)>>>8)%n
    const a=2+int(13),b=2+int(8),c=1+int(6),x=1+int(8),i=(seed>>>0)%topics.length
    const [q,value]=[
      [`Subtract ${a} from ${a+b}.`,b],
      [`Split ${a*b} coins equally among ${b} people. Coins each?`,a],
      [`What is the remainder of ${a*b+1} divided by ${b}?`,1],
      [`${c} chairs cost ${a*c}. What do ${b} chairs cost at the same rate?`,a*b],
      [`A product costs ${a*100}. What is its price after a ${b*5}% discount?`,a*(100-b*5)],
      [`Simple interest only on ${a*100} for ${c} years at ${b}% per year?`,a*b*c],
      [`Arithmetic mean of ${a}, ${a+b} and ${a+2*b}?`,a+b],
      [`Distance in km for ${a} hours at ${b} km/h?`,a*b],
      [`${a*b} jobs in ${b} hours. Jobs per hour?`,a],
      [`Area of a ${a} by ${b} rectangle?`,a*b],
      [`Perimeter of a rectangle with sides ${a} and ${b}?`,2*(a+b)],
      [`Volume of a cuboid with edges ${a}, ${b}, ${c}?`,a*b*c],
      [`Two consecutive integers sum to ${2*a+1}. Find the larger.`,a+1],
      [`An arithmetic sequence starts ${a}, ${a+b}. Find term ${c+3} (one-based).`,a+(c+2)*b],
      [`A geometric sequence starts ${a}, ${a*c}. Find its fourth term.`,a*c**3],
      [`What is ${a} cubed?`,a**3],
      [`Positive square root of ${a*a}?`,a],
      [`Solve ${a}x + ${b} = ${a*c+b}.`,c],
      [`How many unordered pairs from ${a} distinct items?`,a*(a-1)/2],
      [`How many ways to choose a leader and a different deputy from ${b} people?`,b*(b-1)],
      [`Sets with ${a+c} and ${b+c} elements share ${c} elements. Union size?`,a+b+c],
      [`${x} of 10 equally likely outcomes win. Win probability as a decimal?`,x/10],
      [`Binary Brier loss for probability ${x/10} and outcome 1?`,(10-x)**2/100],
      [`A ${a} kg item and ${c} items of ${b} kg each. Total kg?`,a+c*b],
      [`Convert the binary integer ${(a+b).toString(2)} to decimal.`,a+b],
      [`Median of ${a+b}, ${a+b+c}, ${a}?`,a+b],
      [`Range of ${a}, ${a+b}, ${a+b+c}?`,b+c],
      [`How many days in ${b} weeks plus ${c} days?`,7*b+c],
      [`Convert ${a} hours ${b} minutes to minutes.`,60*a+b],
      [`Exactly ${a} of ${a+b} lights are on. How many are off?`,b],
      [`${a} identical workers finish a job in ${b*c} hours. How many hours for ${a*c} workers at constant individual rates?`,b],
      [`Fixed costs are ${a*b}. Each unit sells for ${b+c} with variable cost ${c}. Units to break even?`,a]
    ][i]
    return {q,value,seed,topic:topics[i]}
  }
  function grade(str,key){
    const raw=String(str??'').trim().replace(/^(?:answer\s*[:=]\s*)/i,'').replace(/\.$/,'')
    if(!/^[+-]?\d+(\.\d+)?$/.test(raw))return 'unscored'
    return Math.abs(Number(raw)-key)<1e-8?'correct':'incorrect'
  }
  async function evaluate(seed,device,signal,progress=()=>{}){
    const item=question(seed),results={}
    for(const role of F.roles){
      if(signal.aborted)throw Error('Stopped. Incomplete exercise discarded.')
      progress(role)
      const res=await device.ask({signal,system:'Answer in English. '+F.actor[role]+' Return one number only. No explanation, units or punctuation.',tokens:18,user:item.q})
      if(!F.identity(res))throw Error('Model identity mismatch. Exercise discarded.')
      results[role]={answer:res.text,grade:grade(res.text,item.value)}
    }
    return {...item,at:Date.now(),pkg:F.pkg,results}
  }
  function profile(rows){
    const p={},seen=new Set()
    for(const r of F.roles)p[r]={n:0,ok:0}
    for(const row of rows){
      if(row.pkg!==F.pkg||seen.has(row.q))continue
      seen.add(row.q)
      for(const r of F.roles){
        const g=grade(row.results[r].answer,row.value)
        if(g==='unscored')continue
        p[r].n++;if(g==='correct')p[r].ok++
      }
    }
    p.focus=p.Deep.n>=5&&p.Deep.ok/p.Deep.n<.8?'Add an explicit arithmetic check.':''
    return p
  }
  function diagnostics(seed=0){
    const out=[]
    function test(name,pass,detail){out.push({name,pass:!!pass,detail})}
    const {q,value,topic}=question(seed)
    test('Numeric grading',grade(value,value)==='correct'&&grade(value+1,value)==='incorrect'&&grade('maybe '+value,value)==='unscored',topic+' · '+q+' Answer key '+value+'.')
    const map=F.localMap(C.cases.relu.question)
    const reply={state:'answered',answer:'Yes, the schedule always converges.'}
    const n={...map.nodes[0],kind:'method',replies:Object.fromEntries(F.roles.map(r=>[r,reply]))}
    test('Universal claim',F.classify(map,n)==='proof','A unanimous unsupported guarantee still requires proof, including steps labeled as methods.')
    const s=F.localMap('Find an exact minimum. An approximation is acceptable.')
    test('Ambiguous intent',F.issues(s).length>0,'Approval pauses until exact and approximate outcomes are separated.')
    const m=F.approve(map)
    m.nodes[0].title='Changed'
    test('Approval integrity',!F.okMap(m),'An edit invalidates the existing approval.')
    const graph=C.caseMap('forecast').nodes
    test('Selective reopening',F.affected(graph,'d2').join(',')==='d2,d4','Reopening D2 also reopens D4. The sibling D3 stays intact.')
    const f=(w,b,x)=>Math.max(0,w*x+b)
    let w=0,b=-1
    for(let t=0;t<50;t++){
      const delta=[0,1].map(y=>(f(w,b,0)-y)*Number(b>0))
      b-=delta.reduce((a,y)=>a+y,0)/(t+1)
    }
    const loss=b=>(f(w,b,0)**2+(f(w,b,0)-1)**2)/2
    test('Dead ReLU counterexample',b===-1&&loss(b)===.5&&loss(.5)===.25,'At x = 0 with labels 0 and 1, negative bias gives zero gradient. Loss stays 0.5 for 50 steps of 1/(t+1). Bias 0.5 attains 0.25.')
    const err=e=>{
      let total=0
      for(let i=0;i<=5;i++)for(let j=0;j<(i?5:2);j++){
        const t=Math.max(0,i+e*j),v=(1+t/e+(1-1/e)*Math.max(0,t-e))/8
        for(let k=0;k<8;k++)total+=(v-Number(k<(i?i+2:j+1)))**2
      }
      return total/216
    }
    test('ReLU witness',[1,.5,.25,.125,.0625].every(e=>Math.abs(err(e)-(43/216+25*e*e/576))<1e-12),'Recomputed all 216 observations at five widths of the transition. This checks the loss formula. The nonattainment argument still needs mathematical review.')
    test('Forecast scoring',Math.abs(C.score(.65,0,1)-.4225)<1e-8&&Math.abs(C.score(.6,1,1)-.16)<1e-8,'The losing 65% pick scores 0.4225. The winning 60% pick scores 0.16.')
    return out
  }
  return {withEngine:engine=>makeLab(engine,C,M),question,topics,grade,profile,evaluate,diagnostics}
})

