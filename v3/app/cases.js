/* English teaching cases. No prewritten response can enter a live session or update performance. */
((root, factory) => {
  if(typeof module!=='undefined')module.exports=factory(require('./core.js'))
  else root.Cases=factory(root.Mool)
})(globalThis,M=>{
  'use strict'
  const roles=['Deep','Center','Left','Right']
  const matrix=(text,why,extra)=>Object.fromEntries(roles.map((r,i)=>[r,{answer:text,reason:why[i],...extra}]))
  const d=(title,needs,answer,why,check,kind='logic')=>({title,needs,answer,why,check,kind})
  const cases={
    relu:{
      title:'Can a guarantee exist?',category:'Mathematics',icon:'function-square',
      question:'Given an arbitrary finite-width, multi-layer ReLU neural network with non-separable training data and standard L₂ loss, derive a closed-form polynomial-time optimization schedule that mathematically guarantees convergence to the exact global minimum without overparameterization (m << N)',
      goal:'Determine whether every such network admits an exact optimizer before constructing a training schedule.',
      rules:['Unregularized squared error','Arbitrary finite width and depth','Exact global minimum','Far fewer parameters than observations'],
      assumptions:['Repeated inputs may have conflicting binary labels. The readout is affine and weights are finite, without a fixed norm bound.'],
      ends:[['A universal training schedule','closed-form polynomial-time optimization schedule',5],['Proof of convergence','mathematically guarantees convergence',5],['Existence of a minimizer','',4]],
      nodes:[
        d('Does this narrow architecture meet the brief?',[],
          'Use two inputs, hidden widths 1 and 2, and one affine output. There are 10 trainable parameters and 216 observations.',
          ['One admissible network is enough to test a universal claim.','This is a fully connected network with two ReLU layers.','The parameter count is 3 + 4 + 3 = 10.','Repeating the dataset preserves its mean squared loss and can make N arbitrarily large.'], '2+1+2+2+2+1','math'),
        d('What lower bound do the labels impose?',['d1'],
          'Use 8 binary labels per input. At (0,0) and (0,1) use 1 and 2 ones. For rows s = 1…5 and columns j = 0…4 use s + 2 ones per input. MSE is at least 43/216.',
          ['The 27 groups all contain both classes.','At every input the best unconstrained prediction is its group mean.','The numerator of the variance sum is 7 + 12 + 5 × (15 + 16 + 15 + 12 + 7) = 344 over 27 × 64.','Equality requires matching every group mean.'], '(7+12+5*(15+16+15+12+7))/(27*64)','math'),
        d('Can finite networks approach that value?',['d2'],
          'Let R denote ReLU, 0 < ε ≤ 1 and t = R(s + εj). Use f = [1 + R(t)/ε + (1 − 1/ε)R(t − ε)]/8. The MSE is 43/216 + 25ε²/576.',
          ['The sequence establishes the infimum, leaving attainment open.','The first neuron computes t. Two downstream neurons compute R(t) and R(t − ε).','Both anchors fit. The grid residual relative to each mean is ε(j − 1)/8. Sum the squares and divide by 27.','Each ε is positive, so all weights in any single example are finite.'], '5*(1+0+1+4+9)/(27*64)','math'),
        d('Is the bound ever attained?',['d2','d3'],
          'No. Write the network as H(as + bj + c). H has at most four affine pieces. If b = 0 the two anchors coincide. Otherwise each row requires its own constant piece, so five pieces are necessary.',
          ['The piece count applies to every weight assignment in this architecture.','The first ReLU is constant for a nonpositive projection. Two more ReLUs add at most two breakpoints on the positive part.','Five distinct projections per row and four pieces force two projections onto one piece. Equal predictions at these two points force the piece to be constant.','The five different means cannot share one constant piece. The two anchors exclude b = 0.'],null,'proof'),
        d('What does this imply for the schedule?',['d4'],
          'No universal schedule exists under these assumptions. The loss approaches 43/216, but no finite weights attain it. Even unlimited time cannot produce a minimizer that does not exist.',
          ['Feasibility fails before the runtime test.','This resolves the universal request by counterexample.','The approximation sequence establishes convergence of loss values only.','A bounded weight set or a relaxed tolerance would define another problem.'],null,'proof')
      ],
      summary:'An exact optimizer need not exist. In this width-two example the loss approaches 43/216 without attaining it. That single case rules out a universal exact schedule, regardless of runtime.',
      caveat:'The argument allows conflicting labels at repeated inputs. The code checks arithmetic and sample losses. The non-attainment step is an inspectable mathematical argument.'
    },
    goa:{
      title:'Plan a trip to Goa',category:'Budget',icon:'map-pin',
      question:'Four friends are driving from Pune to Goa and back. It is 450 km each way, the car delivers 15 km/L and fuel costs ₹103/L. We need two rooms at ₹2,800 per room for three nights. Food costs ₹500 per person per day for four days. What is the cost per person and is ₹7,000 enough?',
      goal:'Price the return trip and compare each person’s share with the budget.',
      rules:['Four travelers','Three nights and four days','Return journey included'],
      assumptions:['Split shared costs equally. Exclude tolls, parking and local travel.'],
      ends:[['Cost per person','cost per person',4],['Budget remaining','is ₹7,000 enough',5]],
      nodes:[
        d('How much does fuel cost?',[],'Fuel costs ₹6,180.',['Both directions count.','The trip covers 900 km.','900 ÷ 15 gives 60 litres.','The quoted rate is ₹103 per litre.'],'450*2/15*103','math'),
        d('How much are the two rooms?',[],'Accommodation costs ₹16,800.',['Each room is billed for three nights.','Six room-nights are needed.','₹2,800 × 6 equals ₹16,800.','The rate is per room, not per person.'],'2*2800*3','math'),
        d('What is the food allowance?',[],'Food costs ₹2,000 per person.',['The allowance is per day.','Include the departure and return days.','Four times ₹500 gives ₹2,000.','Keep individual spending separate from shared costs.'],'4*500','math'),
        d('What is the individual total?',['d1','d2','d3'],'Each traveler pays ₹7,745.',['Divide only shared expenses.','Add food after dividing fuel and rooms.','₹22,980 ÷ 4 + ₹2,000 = ₹7,745.','This excludes parking and tolls.'],'(6180+16800)/4+2000','math'),
        d('Does the budget cover it?',['d4'],'The budget is short by ₹745 per traveler.',['Compare like units.','Spend is above the budget.','₹7,745 − ₹7,000 = ₹745.','Other costs could increase the shortfall.'],'7745-7000','math')
      ],
      summary:'Budget ₹7,745 per person. Each traveler is ₹745 over the ₹7,000 limit before tolls, parking or local travel.',
      caveat:'The four travelers split fuel and rooms equally. Every arithmetic step can be rerun.'
    },
    forecast:{
      title:'Audit a match forecast',category:'Prediction',icon:'chart-no-axes-combined',
      question:'In a simulated match, Blue has a 65% pre-match win estimate. After the toss, Gold has a 60% win estimate. Can the two predictions both be right? How should we score them if Gold wins?',
      goal:'Keep the snapshots separate and score both against one outcome.',
      rules:['Binary outcome','Lower Brier loss is better','Preserve the two forecast stages'],
      assumptions:['Treat the event as completed with Gold winning for this exercise.'],
      ends:[['Interpret the picks','both be right',1],['Score both probabilities','score them if Gold wins',4]],
      nodes:[
        d('Can both picked winners be correct?',[],'No. The snapshots favor opposite teams in one binary event.',['Track one event.','The forecasts are at different times.','One binary event has one winner.','Both estimates can be reasonable even though one pick loses.'],null),
        d('Score the pre-match estimate.',['d1'],'Blue gets a Brier loss of 0.4225.',['The predicted side was Blue.','The binary outcome for Blue is 0.','Square 0.65 minus 0.','The result is conditional on Gold winning.'],'(0.65-0)^2','math'),
        d('Score the post-toss estimate.',['d1'],'Gold gets a Brier loss of 0.16.',['The pick has changed.','The binary outcome for Gold is 1.','Square 0.60 minus 1.','Preserve the original snapshot.'],'(0.60-1)^2','math'),
        d('Which score is smaller?',['d2','d3'],'The later score is lower by 0.2625.',['Compare losses for the same event.','The second forecast was closer.','Subtract 0.16 from 0.4225.','A single event cannot demonstrate calibration.'],'0.4225-0.16','math')
      ],summary:'If Gold wins, the pre-match pick scores 0.4225 and the post-toss pick scores 0.16. Only the second pick wins. One event cannot establish calibration.',caveat:'A worked example with simulated probabilities. No real match or market data was used.'
    }
  }
  function evalExpression(text){
    const exp=text.trim().replace(/^(?:please )?(?:calculate|evaluate|compute|solve|what is|what's|how much is)\s*:?\s*/i,'').replace(/[?=]\s*$/,'')
    if(!exp||exp.length>350||exp.includes('=')||/[\n\r<>;{}[\]]/.test(exp)||!/\d/.test(exp))return null
    const result=M.calc(exp)
    return result==null?null:{exp,result}
  }
  function caseMap(key){
    const c=cases[key]
    return {q:c.question,example:key,goal:c.goal,rules:c.rules.slice(),assumptions:c.assumptions.slice(),ends:c.ends.map(([text,quote,i])=>({text,quote,node:'d'+i})),
      nodes:c.nodes.map((x,i)=>({id:'d'+(i+1),title:x.title,needs:x.needs.slice(),kind:x.kind})),precision:'exact',source:'',depth:'standard'}
  }
  function prepared(key,id){
    const n=cases[key].nodes[Number(id.slice(1))-1]
    return matrix(n.answer,n.why,{state:'answered',type:'prepared'})
  }
  function score(probability,side,winner){
    if(![0,1].includes(winner)||![0,1].includes(side)||!Number.isFinite(probability)||probability<0||probability>1)return null
    return (probability-Number(side===winner))**2
  }
  return {cases,caseMap,prepared,evalExpression,roles,score}
})
