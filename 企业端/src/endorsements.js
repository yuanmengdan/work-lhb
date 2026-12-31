(()=>{
const D=LHB,h=React.createElement,{useState,useEffect,useMemo,useRef}=React,{Button,Input,Select,DatePicker,Table,Tag,Space,Tooltip,Modal,Radio,Result,Alert,Popconfirm,QRCode,Spin}=antd;
const TYPES=['批增','批减','更换被保人','注销','退保'],CHANNELS=['账户余额','微信支付','支付宝'],STORE='lhb-enterprise-endorsements-order-review-v2';
const now=()=>Date.now(),time=D.financeTime,fmt=n=>Number(n||0).toFixed(2),cents=v=>Math.round(Number(v||0)*100),sign=n=>n>0?'+'+fmt(n):fmt(n),dash=v=>v===null||v===undefined||v===''?'—':v;
const link=(label,fn)=>h(Button,{type:'link',className:'finance-link',onClick:fn},label),section=D.OrderSection,desc=D.orderDesc;
const prod=o=>D.products.find(p=>String(p.id)===String(o.product)),pname=o=>o.productName||prod(o)?.name||'—',plan=o=>o.planName||prod(o)?.plans[o.plan]?.name||'—';
const findPolicy=no=>D.policyRows(D.ordersState().rows).find(x=>x.no===no);
const changeLocked=r=>!!r?.change&&!['批改成功','已取消','已关闭','已注销','已退保','退保失败','申请未通过'].includes(r.change.status);
const active=r=>r&&['待生效','保障中'].includes(r.status);
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const norm=D.insuredRules.norm, keys=['name','type','number','sex','birth','phone'];
const personSame=(a,b)=>keys.every(k=>String(norm(a)[k]||'')===String(norm(b)[k]||''));
const number=p=>String(p?.number||'').trim().toUpperCase();
function patchPolicy(r,patch){const o=D.findOrder(r.orderNo);if(!o)return false;D.updateOrder(o.no,{policies:o.policies.map(p=>p.no===r.no?{...p,...patch}:p)});return true}
function copy(v){return JSON.parse(JSON.stringify(v))}
function sumLots(lots){return (lots||[]).reduce((n,x)=>n+x.cents,0)}
// Policy-level payment allocation. The original order remains an immutable purchase snapshot.
// Each member's original premium is apportioned in cents; subsequent payments are appended as new lots.
function policyLots(r){
 if(r.paymentLots)return copy(r.paymentLots);
 const tx=D.initialPayment(r.orderNo),m={},n=r.persons.length,tot=cents(r.premium);
 r.persons.forEach((p,i)=>{const share=n?Math.floor(tot/n)+(i<tot%n?1:0):0;m[p.id]=share?[{sourceTx:tx?.no||'',channel:tx?.channel||r.order.channel,cents:share,created:tx?.completed||r.issued}]:[]});return m;
}
function ageYears(birth,date){const [y,m,d]=String(birth).split('-').map(Number),[Y,M,Dd]=date.split('-').map(Number);return Y-y-((M<m||M===m&&Dd<d)?1:0)}
function insurerAgeError(p,o){
 const a=prod(o)?.ageRange;if(!a)return '';
 const n=ageYears(p.birth,o.start),days=dayjs(o.start).diff(dayjs(p.birth),'day');
 const ok=(a[0]<1?days>=Math.round(a[0]*365):n>=a[0])&&(a[1]===Infinity||n<=a[1]);
 return ok?'':'不符合该产品承保年龄要求（'+prod(o).age+'）';
}
// A local quote adapter simulates a carrier response. Actual rates and refunds are returned by the carrier.
function demoFactor(p,o){if(Number(o.product)!==7)return 1;const n=ageYears(p.birth,o.start);return n>=60?1.5:n<18?.8:1}
function takeLots(lots,amount){
 const taken=[];let rem=amount;lots.sort((a,b)=>String(a.created||'').localeCompare(String(b.created||'')));
 for(let i=lots.length-1;i>=0&&rem>0;i--){const k=lots[i],c=Math.min(k.cents,rem);taken.push({...k,cents:c});k.cents-=c;rem-=c}
 return {taken,left:lots.filter(k=>k.cents>0),rem}
}
function quotePolicy(r,type,input){
 if(!r)return {error:'保单不存在'};
 const o=r.order,fields=D.insuredRules.fieldsFor(prod(o)),existing=r.persons,oldMap=new Map(existing.map(p=>[p.id,p])),change=[];
 if(!input.length)return {error:type==='批增'?'请添加被保险人':type==='批减'?'请选择需要批减的被保险人':'请选择需要更换的被保险人'};
 let afterPersons=existing.map(p=>({...p})),bad=[];
 if(type==='批增'){
  const add=input.map(norm),reports=D.insuredRules.validate(add,fields,(prod(o)?.maxPersons||500)-existing.length,existing.map(number));
  bad=reports.filter(x=>x.reasons.length).map(x=>({id:x.id,name:x.p.name,reason:x.reasons.join('；')}));
  if(bad.length)return {error:'请完善新增被保险人信息',bad};
  afterPersons=[...afterPersons,...add];add.forEach(p=>change.push({id:p.id,before:null,after:p}));
 }else if(type==='批减'){
  const ids=new Set(input);if(ids.size>=existing.length)return {error:'批减至少保留 1 名被保险人'};
  if([...ids].some(id=>!oldMap.has(id)))return {error:'被保险人信息已变更，请重新选择'};
  afterPersons=existing.filter(p=>!ids.has(p.id));existing.filter(p=>ids.has(p.id)).forEach(p=>change.push({id:p.id,before:p,after:null}));
 }else{
  const map=new Map(input.map(p=>[p.id,norm(p)]));if([...map.keys()].some(id=>!oldMap.has(id)))return {error:'被保险人信息已变更，请重新选择'};
  const changed=[...map.values()],unselected=existing.filter(p=>!map.has(p.id));
  bad=D.insuredRules.validate(changed,fields,500,unselected.map(number)).filter(x=>x.reasons.length).map(x=>({id:x.id,name:x.p.name,reason:x.reasons.join('；')}));
  changed.forEach(p=>{if(personSame(oldMap.get(p.id),p))bad.push({id:p.id,name:p.name,reason:'更换后信息未发生变化'})});
  if(bad.length)return {error:'请完善更换后的被保险人信息',bad};
  afterPersons=existing.map(p=>map.get(p.id)||p);changed.forEach(p=>change.push({id:p.id,before:oldMap.get(p.id),after:p}));
 }
 const insurerErrors=change.filter(x=>x.after).map(x=>({id:x.id,name:x.after.name,reason:insurerAgeError(x.after,o)})).filter(x=>x.reason);
 if(insurerErrors.length)return {error:'试算未通过，请调整被保险人信息',bad:insurerErrors,carrier:true};
 const lots=policyLots(r),initialUnit=Math.round(cents(o.amount)/Math.max(1,o.count)),credit=[],charge=[];
 let delta=0;
 for(const x of change){
  let prior=sumLots(lots[x.id]),price=prior;
  if(type==='批增')price=Math.round(initialUnit*demoFactor(x.after,o));
  else if(type==='批减'){
   const fraction=r.status==='保障中'?Math.max(0,Math.min(1,(dayjs(o.end).diff(dayjs(time().slice(0,10)),'day')+1)/Math.max(1,o.days))):1;
   price=prior-Math.round(prior*fraction);
  }else price=Math.round(prior*demoFactor(x.after,o)/demoFactor(x.before,o));
  x.deltaCents=price-prior;delta+=x.deltaCents;
  if(x.deltaCents<0){const cut=takeLots(lots[x.id]||[],-x.deltaCents);if(cut.rem)return {error:'当前可退保费不足，请联系客服'};lots[x.id]=cut.left;credit.push(...cut.taken.map(l=>({...l,personId:x.id})))}
  else if(x.deltaCents>0){lots[x.id]=lots[x.id]||[];charge.push({id:x.id,cents:x.deltaCents})}
 }
 // Net fee for one endorsement. Offset credits between affected people while retaining original payment provenance.
 const paymentAllocations=[];
 for(const a of charge){let remaining=a.cents;while(remaining&&credit.length){const c=credit[0],part=Math.min(remaining,c.cents);lots[a.id].push({sourceTx:c.sourceTx,channel:c.channel,cents:part,created:c.created});remaining-=part;c.cents-=part;if(!c.cents)credit.shift()}if(remaining)paymentAllocations.push({id:a.id,cents:remaining})}
 const splits=[...credit.filter(x=>x.cents>0).map(x=>({sourceTx:x.sourceTx,cents:x.cents,personId:x.personId,channel:x.channel}))];
 const grouped=new Map();for(const x of splits)grouped.set(x.sourceTx,(grouped.get(x.sourceTx)||0)+x.cents);
 if([...grouped].some(([source,ct])=>!source||D.refundableCents(source)<ct))return {error:'原支付交易可退金额不足，请联系客服',carrier:true};
 return {delta:delta/100,beforePremium:r.premium,afterPremium:(cents(r.premium)+delta)/100,beforeCount:r.count,afterCount:afterPersons.length,changes:change,nextLots:lots,paymentAllocations,refundSplits:splits};
}
// Live preview is scoped to valid, changed and carrier-eligible people. Submission still uses the strict full-input quote.
function previewEndorsement(r,type,input){
 const total=input.length,rowIssues={};
 if(!r||!total)return {quote:null,total,included:0,rowIssues};
 if(type==='批减'){
  const q=quotePolicy(r,type,input);return {quote:q.error?null:q,total,included:q.error?0:total,rowIssues,error:q.error};
 }
 const fields=D.insuredRules.fieldsFor(prod(r.order)),oldMap=new Map(r.persons.map(p=>[p.id,p])),replacing=type==='更换被保人',selected=new Set(replacing?input.map(p=>p.id):[]);
 const existing=replacing?r.persons.filter(p=>!selected.has(p.id)):r.persons;
 let eligible=D.insuredRules.validate(input,fields,replacing?500:Math.max(0,(prod(r.order)?.maxPersons||500)-r.count),existing.map(number)).filter(x=>!x.reasons.length).map(x=>x.p).filter(p=>{
  if(replacing&&!oldMap.has(p.id)){rowIssues[p.id]='被保险人信息已变更，请重新选择';return false}
  if(replacing&&personSame(oldMap.get(p.id),p))return false;
  const reason=insurerAgeError(p,r.order);if(reason){rowIssues[p.id]=reason;return false}return true;
 });
 // Excluded replacements leave their original covered person in place. Recheck document-number collisions until stable.
 if(replacing){let changed=true;while(changed){const ids=new Set(eligible.map(p=>p.id)),retained=new Set(r.persons.filter(p=>!ids.has(p.id)).map(number));const next=eligible.filter(p=>{if(retained.has(number(p))){rowIssues[p.id]='证件号码与保单现有被保险人重复';return false}return true});changed=next.length!==eligible.length;eligible=next}}
 if(!eligible.length)return {quote:null,total,included:0,rowIssues};
 const q=quotePolicy(r,type,eligible);
 if(q.error){for(const issue of q.bad||[])rowIssues[issue.id]=issue.reason;return {quote:null,total,included:0,rowIssues,error:q.bad?.length?undefined:q.error};}
 return {quote:q,total,included:eligible.length,rowIssues};
}
let state;try{state=JSON.parse(sessionStorage.getItem(STORE)||'null')}catch{}const fresh=!Array.isArray(state?.rows);if(fresh)state={seq:100,rows:[]};
const listeners=new Set();
function save(s){state=s;try{sessionStorage.setItem(STORE,JSON.stringify(s))}catch{}listeners.forEach(f=>f(s))}
function useEndorsements(){const [s,setS]=useState(state);useEffect(()=>{setS(state);listeners.add(setS);return()=>listeners.delete(setS)},[]);return s}
const findEndorsement=no=>state.rows.find(x=>x.no===no);
function update(no,patch){save({...state,rows:state.rows.map(r=>r.no===no?{...r,...patch}:r)})}
function setPolicyChange(r,st){const p=findPolicy(r.policyNo);if(p)patchPolicy(p,{change:{no:r.no,type:r.type,status:st}})}
function newRecord(r,type,q,options={}){
 const seq=state.seq+1,stamp=options.created||time(),no=options.no||'BG'+stamp.slice(0,10).replaceAll('-','')+String(seq).padStart(4,'0');
 const record={no,policyNo:r.no,orderNo:r.orderNo,productName:pname(r.order),planName:plan(r.order),type,...copy(q),amount:Math.max(0,q.delta),operator:options.operator||'管理员',status:q.delta>0?'pending':'processing',channel:null,paid:null,created:stamp,expires:now()+15*60*1000,completed:null,...options};
 save({...state,seq,rows:[record,...state.rows]});setPolicyChange(record,record.status==='pending'?'待支付':'处理中');return record;
}
function createEndorsement(policyNo,type,input){
 const r=findPolicy(policyNo);if(!active(r))return {error:'当前保单状态不支持批改'};
 if(changeLocked(r))return {error:'该保单存在未完成的变更业务，请先处理'};
 const q=quotePolicy(r,type,input);if(q.error)return q;
 const record=newRecord(r,type,q);if(record.status==='processing')scheduleFinish(record.no);return {record};
}
const paymentRecord=r=>({...r,amount:Math.max(0,r.delta)});
function chooseBatchChannel(no,channel){const r=findEndorsement(no);if(!r||r.status!=='pending')return null;const tx=D.batchAttempt(paymentRecord(r),channel);if(tx)update(no,{channel});return tx}
function payEndorsement(no,txNo){const r=findEndorsement(no);if(!r||r.status!=='pending')return false;const t=D.completeBatchFunds(paymentRecord(r),txNo);if(!t)return false;update(no,{paid:t.completed,channel:t.channel,paymentTx:t.no,status:'processing'});setPolicyChange(r,'处理中');scheduleFinish(no);return true}
const timers=new Set();
function scheduleFinish(no){if(timers.has(no))return;timers.add(no);setTimeout(()=>{timers.delete(no);finishEndorsement(no)},1800)}
function scheduleRefund(no){setTimeout(()=>D.completeRefund(no),3000)}
function finishEndorsement(no,seedRefund){
 const r=findEndorsement(no);if(!r||r.status!=='processing')return;
 const p=findPolicy(r.policyNo);if(!p||p.change?.no!==r.no)return;
 if(r.delta>0&&!r.paymentTx)return;
 const map=new Map(r.changes.map(x=>[x.id,x])),next=p.persons.filter(x=>!map.has(x.id)||map.get(x.id).after).map(x=>map.get(x.id)?.after||x);
 r.changes.filter(x=>!x.before&&x.after).forEach(x=>next.push(x.after));
 const lots=copy(r.nextLots||{});if(r.paymentTx){for(const a of r.paymentAllocations||[]){lots[a.id]=lots[a.id]||[];lots[a.id].push({sourceTx:r.paymentTx,cents:a.cents,channel:r.channel,created:r.paid})}}
 let refundRows=[],fundError=null;
 if(r.delta<0){refundRows=D.postRefunds(r.no,'批改退费',r.refundSplits||[],r.operator);if(!refundRows){fundError='退款金额待核实，请联系客服';refundRows=[]}}
 const personalNos={...(p.personalNos||{})};let personalSeq=p.personalSeq||0;if(p.individual)next.forEach(person=>{if(!personalNos[person.id])personalNos[person.id]=p.no+'-'+String(++personalSeq).padStart(3,'0')});
 const stamp=r.seedCompleted||time();patchPolicy(p,{insuredRows:next,premium:r.afterPremium,paymentLots:lots,...(p.individual?{personalNos,personalSeq}:{}),change:{no:r.no,type:r.type,status:'批改成功'}});
 update(no,{status:'success',completed:stamp,refundTx:refundRows.map(t=>t.no),fundError});
 if(r.delta<0)for(const [i,row] of refundRows.entries()){
  const outcome=Array.isArray(seedRefund)?seedRefund[i]:seedRefund;
  if(outcome==='success')D.completeRefund(row.no);
  else if(outcome==='failed')D.seedRefundFailure(row.no,i?'支付渠道暂无法完成退款，请联系客服处理。':'原支付账户存在异常，请联系客服处理。');
  else if(outcome!=='processing')scheduleRefund(row.no);
 }
}
function cancelEndorsement(no,reason='用户主动取消支付。'){
 const r=findEndorsement(no);if(!r||r.status!=='pending')return false;D.closeBatchFunds(no,reason);update(no,{status:'cancelled',reason,completed:time()});setPolicyChange(r,'已关闭');return true;
}
function expireEndorsements(){state.rows.filter(r=>r.status==='pending'&&r.expires<=now()).forEach(r=>cancelEndorsement(r.no,'支付超时，批改已关闭。'))}
function refundRows(r,s){return s.tx.filter(t=>t.ref===r.no&&t.kind==='退款')}
function expectedRefund(r){return exitType(r.type)?r.refundAmount:!['success'].includes(r.status)||r.delta>=0?null:Math.abs(r.delta)}
function refundProgress(r,s){
 const tx=refundRows(r,s),expected=expectedRefund(r),success=tx.filter(t=>t.status==='success').reduce((n,t)=>n+cents(t.amount),0)/100,generated=tx.reduce((n,t)=>n+cents(t.amount),0)/100,failed=tx.filter(t=>t.status==='failed');
 const missing=expected==null?0:Math.max(0,cents(expected)-cents(generated))/100;
 // Only actual refund transactions count as generated; a completed reconciliation supersedes an old creation error.
 const generationError=missing>0?(r.fundError||'请联系客服核实退款处理情况。'):null;
 return {tx,expected,success,generated,failed,missing,generationError,remaining:expected==null?null:Math.max(0,cents(expected)-cents(success))/100};
}
function generationMessage(x){return x.generationError}
function fundState(r,s){
 const none={label:'—',color:null};
 if(r.status==='cancelled'||r.status==='review'||r.status==='rejected')return none;
 if(!exitType(r.type)&&r.delta>0)return r.paid?{label:'已支付',color:'success'}:{label:'待支付',color:'warning'};
 const x=refundProgress(r,s);
 if(x.generationError||x.failed.length)return {label:'退款异常',color:'error',reason:x.generationError?generationMessage(x):(x.success>0?'部分退款未到账':'退款未到账')+'，请查看详情'};
 if(x.expected==null||x.expected<=0)return none;
 if(x.tx.length&&x.tx.every(t=>t.status==='success')&&x.remaining===0)return {label:'已退款',color:'success'};
 return {label:'退款中',color:'processing'};
}
const businessLabels={pending:'—',processing:'处理中',success:'批改成功',cancelled:'已关闭',review:'待处理',revoked:'注销成功',surrendered:'已退保',rejected:'退保失败'};
function statusTag(label,color,reason=null){if(!color)return h('span',{className:'order-secondary'},'—');const t=h(Tag,{color,className:'order-status'+(color==='default'?' endorse-neutral-tag':'')},label);return reason?h(Tooltip,{title:reason,overlayStyle:{maxWidth:320}},t):t}
function businessTag(r){return statusTag(businessLabels[r.status],{processing:'processing',success:'success',cancelled:'default',review:'warning',revoked:'success',surrendered:'success',rejected:'error'}[r.status],r.status==='cancelled'?r.reason:r.status==='rejected'?r.feedback:null)}
function fundsTag(r,s){const f=fundState(r,s);return statusTag(f.label,f.color,f.reason)}
const statusTabs=[['','全部'],['pending','待支付'],['handling','处理中'],['completed','已完成'],['exception','异常'],['closed','已关闭']];
function tabFor(r,s){const f=fundState(r,s).label;if(r.status==='cancelled')return 'closed';if(r.status==='pending')return 'pending';if(r.status==='rejected'||f==='退款异常')return 'exception';if(['processing','review'].includes(r.status)||f==='退款中')return 'handling';return 'completed'}
const tabParam=k=>({processing:'handling',review:'handling',success:'completed',revoked:'completed',surrendered:'completed',rejected:'exception',cancelled:'closed'}[k]||k);
// Whole-policy cancellation and assisted surrender. Business completion and refund settlement are independent.
const exitType=t=>t==='注销'||t==='退保',deltaText=v=>v===null||v===undefined?'—':sign(v);
function newExitRecord(p,type,reason='',options={}){
 const seq=state.seq+1,stamp=options.created||time(),no=options.no||'BG'+stamp.slice(0,10).replaceAll('-','')+String(seq).padStart(4,'0');
 const r={no,policyNo:p.no,orderNo:p.orderNo,productName:pname(p.order),planName:plan(p.order),type,status:type==='注销'?'processing':'review',delta:null,beforePremium:p.premium,beforeCount:p.count,afterCount:null,afterPremium:null,changes:[],operator:options.operator||'管理员',applyReason:reason,created:stamp,completed:null,requestedRefund:type==='注销'?p.premium:null,coverageStart:p.order.start,coverageEnd:p.order.end,persons:copy(p.persons),...options};
 save({...state,seq,rows:[r,...state.rows]});setPolicyChange(r,type==='注销'?'处理中':'待处理');return r;
}
function createExit(policyNo,type,reason=''){
 const p=findPolicy(policyNo);if(!p)return {error:'保单不存在'};
 if(!exitType(type)||p.status!==(type==='注销'?'待生效':'保障中'))return {error:'当前保单状态不支持'+type};
 if(changeLocked(p))return {error:'该保单存在未完成的变更业务，请先处理'};
 if(type==='退保'&&!reason.trim())return {error:'请填写退保原因'};
 const r=newExitRecord(p,type,reason.trim());if(type==='注销'){completeExit(r.no,r.requestedRefund);return {record:findEndorsement(r.no)}}return {record:r};
}
function exitRefundLots(policy,amount){
 const lots=policyLots(policy),all=[];
 for(const [personId,ls] of Object.entries(lots))for(let i=0;i<ls.length;i++)all.push({personId,i,...ls[i]});
 all.sort((a,b)=>String(b.created||'').localeCompare(String(a.created||''))||b.i-a.i);
 const cap=new Map(),splits=[];let remaining=cents(amount);
 for(const l of all){if(remaining<=0)break;const available=cap.has(l.sourceTx)?cap.get(l.sourceTx):D.refundableCents(l.sourceTx),take=Math.min(remaining,l.cents,available);cap.set(l.sourceTx,available-take);if(take<=0)continue;
  lots[l.personId][l.i].cents-=take;splits.push({sourceTx:l.sourceTx,channel:l.channel,personId:l.personId,cents:take});remaining-=take;
 }
 return {lots,splits,remaining};
}
function markOrderExit(p,r){
 const o=D.findOrder(p.orderNo),stamp=r.completed||time(),policies=o.policies.map(x=>x.no===p.no?{...x,status:r.type==='注销'?'已注销':'已退保',returned:stamp,change:{no:r.no,type:r.type,status:r.type==='注销'?'已注销':'已退保'}}:x);
 const all=policies.every(x=>['已注销','已退保'].includes(x.status)),types=new Set(policies.map(x=>x.status));const patch={policies};
 if(all)Object.assign(patch,{status:'returned',returned:stamp,returnReason:types.size>1?'整单注销及退保':types.has('已注销')?'整单注销':'整单退保'});
 D.updateOrder(o.no,patch);
}
function completeExit(no,amount,options={}){
 const r=findEndorsement(no);if(!r||!exitType(r.type)||!['processing','review'].includes(r.status))return false;
 const p=findPolicy(r.policyNo);if(!p||p.change?.no!==r.no)return false;
 if(!Number.isFinite(amount)||amount<0)return false;
 const allocation=exitRefundLots(p,amount),biz=r.type==='注销'?'注销退款':'退保退款',stamp=options.completed||time();
 // Insurance carrier decides the refundable amount. Never refund more than the unrefunded original funding lots.
 let refundRows=allocation.remaining?null:D.postRefunds(r.no,biz,allocation.splits,r.operator);
 const status=r.type==='注销'?'revoked':'surrendered',updated={...r,status,delta:-amount,refundAmount:amount,completed:stamp,refundTx:refundRows?.map(t=>t.no)||[],fundError:refundRows?null:'退款金额待核实，请联系客服。'};
 // Preserve the final insured roster / premium as the historical policy snapshot.
 if(refundRows)patchPolicy(p,{paymentLots:allocation.lots});
 markOrderExit(findPolicy(p.no),updated);update(no,updated);
 if(refundRows)refundRows.forEach((t,i)=>{
  const outcome=options.outcomes?.[i]||'auto';
  if(outcome==='success')D.completeRefund(t.no);
  else if(outcome==='failed')D.seedRefundFailure(t.no,i?'支付渠道暂无法完成退款，请联系客服处理。':'原支付账户存在异常，请联系客服处理。');
  else if(outcome!=='processing')scheduleRefund(t.no);
 });
 return true;
}
function rejectExit(no,reason){
 const r=findEndorsement(no);if(!r||r.type!=='退保'||r.status!=='review'||!String(reason||'').trim())return false;
 update(no,{status:'rejected',feedback:reason.trim(),completed:time()});setPolicyChange(r,'退保失败');return true;
}
function PolicyExitModal({no,type,onClose,onComplete}){
 const orders=D.useOrders(),p=D.policyRows(orders.rows).find(x=>x.no===no),cancel=type==='注销',[reason,setReason]=useState(''),[saving,setSaving]=useState(false);
 const valid=p&&p.status===(cancel?'待生效':'保障中')&&!changeLocked(p),submit=()=>{
  if(saving)return;setSaving(true);const result=createExit(no,cancel?'注销':'退保',reason);
  if(result.error){setSaving(false);antd.message.warning(result.error);return}
  antd.message.success(cancel?'保单已注销':'退保申请已提交');if(onComplete)onComplete(result.record.no);else openRecord(result.record.no);
 };
 return h(Modal,{key:no+'-'+type,title:cancel?'注销保单':'申请退保',open:true,onCancel:onClose,centered:true,width:600,maskClosable:false,className:'policy-exit-modal',footer:valid?h(Space,null,h(Button,{onClick:onClose},'取消'),h(Button,{type:'primary',disabled:!cancel&&!reason.trim(),loading:saving,onClick:submit},cancel?'确认注销':'提交申请')):null},
 !valid?h(Result,{status:'warning',title:!p?'保单不存在':changeLocked(p)?'该保单存在未完成的变更业务':'当前保单状态不支持此操作'}):h(React.Fragment,null,
 h(Alert,{type:cancel?'warning':'info',showIcon:true,message:cancel?'注销成功后，整张保单将失效，无法恢复。':'退保申请提交后，由平台工作人员协助办理。',description:cancel?'保费将按原支付方式退回，实际退款金额以保险公司返回为准。':'申请期间保单仍按原保障状态展示，退保结果及退款金额以保险公司确认结果为准。',className:'policy-exit-alert'}),
 h('div',{className:'policy-exit-info'},desc([['保单号',h(D.CopyNumber,{value:p.no,label:'保单号'})],['被保人数',p.count+' 人'],['保险产品',pname(p.order),2],['保障方案',plan(p.order)],['保费（元）',fmt(p.premium)],['保障期限',p.order.start+' 至 '+p.order.end,2]],2)),
 cancel?h('div',{className:'policy-exit-refund'},h('span',null,'预计退款金额（元）'),h('strong',null,fmt(p.premium))):
 h('div',{className:'policy-exit-reason'},h('label',null,h('span',{className:'required-mark'},'*'),' 退保原因'),h(Input.TextArea,{value:reason,onChange:e=>setReason(e.target.value),placeholder:'请说明申请退保的原因',maxLength:200,showCount:true,rows:4})),
 h('div',{className:'policy-exit-note'},cancel?'本次注销涉及该保单全部被保险人。':'本次申请涉及整张保单当前全部被保险人。')));
}

function seedRecords(){
 // Representative records are tied to actual demo policies and actual transaction records.
 const people=(n,seed)=>Array.from({length:n},(_,i)=>{const birth='1993-08-'+String(i%28+1).padStart(2,'0'),sex=i%2?'女':'男';return {id:'bg-'+seed+'-'+i,name:['周晓','刘明','张静','杨帆','陈宇'][i%5]+(i>=5?String(Math.floor(i/5)+1):''),type:'身份证',number:D.rosterPeople.makeID(birth,seed+i,sex),sex,birth,phone:''}});
 let p=findPolicy('P202612280022');if(p){
  const q=quotePolicy(p,'批增',people(75,330));const paid=D.financeState().tx.find(t=>t.ref==='BG202612280005'&&t.status==='success');
  if(!q.error&&paid)newRecord(p,'批增',q,{no:'BG202612280005',created:'2026-12-28 10:20:10',status:'processing',channel:paid.channel,paid:paid.completed,paymentTx:paid.no,seed:true});
 }
 p=findPolicy('P202612280024');if(p){const q=quotePolicy(p,'批增',people(2,420));if(!q.error){const r=newRecord(p,'批增',q,{no:'BG202612280014',seed:true,created:time(),operator:'张敏'});chooseBatchChannel(r.no,'微信支付')}}
 p=findPolicy('P202612280023');if(p){const person={...p.persons[0],name:'陈晓晓'},q=quotePolicy(p,'更换被保人',[person]);if(!q.error){const r=newRecord(p,'更换被保人',q,{no:'BG202612280015',seed:true,created:'2026-12-28 10:40:21',operator:'李娜'});finishEndorsement(r.no,'success')}}
 p=findPolicy('P202612280025');if(p){const q=quotePolicy(p,'批增',people(1,450));if(!q.error){const r=newRecord(p,'批增',q,{no:'BG202612280016',seed:true,created:'2026-12-28 13:40:02'});chooseBatchChannel(r.no,'支付宝');cancelEndorsement(r.no,'用户主动取消支付。')}}
 for(const [ix,outcome] of ['success','processing','failed'].entries()){p=findPolicy('P202612280025');if(!p)break;const q=quotePolicy(p,'批减',[p.persons[0].id]);if(!q.error){const r=newRecord(p,'批减',q,{no:'BG2026122800'+(17+ix),seed:true,created:'2026-12-28 13:'+String(45+ix*3)+':08',operator:'李娜'});finishEndorsement(r.no,outcome)}}
 // Realistic historical samples: one earlier paid endorsement followed by a split-channel surrender refund.
 p=findPolicy('P202612210009');if(p){const old=quotePolicy(p,'批增',people(20,470)),pay=D.financeState().tx.find(t=>t.no==='JY202612240080');if(!old.error&&pay){const b=newRecord(p,'批增',old,{no:'BG202612240080',created:'2026-12-24 12:10:10',status:'processing',paid:pay.completed,channel:pay.channel,paymentTx:pay.no,seed:true,seedCompleted:'2026-12-24 12:12:15'});finishEndorsement(b.no,'success')}
  p=findPolicy(p.no);const a=newExitRecord(p,'退保','行程调整，申请整单退保。',{no:'BG202612260013',created:'2026-12-26 11:18:20',seed:true,operator:'管理员'});completeExit(a.no,200,{completed:'2026-12-26 13:30:03',outcomes:['failed','success']});}
 p=findPolicy('P202612270008');if(p){const a=newExitRecord(p,'注销','',{no:'BG202612250010',created:'2026-12-28 08:57:10',seed:true});completeExit(a.no,150,{completed:'2026-12-28 09:00:00',outcomes:['success']})}
 p=findPolicy('P202612280026');if(p){const a=newExitRecord(p,'注销','',{no:'BG202612290020',created:'2026-12-29 10:04:00',seed:true,operator:'张敏'});completeExit(a.no,p.premium,{completed:'2026-12-29 10:04:01',outcomes:['success']})}
 p=findPolicy('P202612280027');if(p)newExitRecord(p,'退保','团队行程提前结束，需申请退保。',{no:'BG202612290021',created:'2026-12-29 10:12:08',seed:true,operator:'李娜'});
 p=findPolicy('P202612280028');if(p){const a=newExitRecord(p,'退保','客户行程变更，申请整单退保。',{no:'BG202612290022',created:'2026-12-29 09:42:18',seed:true,operator:'张敏'});rejectExit(a.no,'经保险公司确认，该保单不符合本次退保条件。');}
 p=findPolicy('P202612280029');if(p){const a=newExitRecord(p,'退保','团队旅行提前结束。',{no:'BG202612290023',created:'2026-12-29 09:50:18',seed:true});completeExit(a.no,20,{completed:'2026-12-29 10:18:44',outcomes:['processing']})}
 p=findPolicy('P202612280030');if(p){const a=newExitRecord(p,'退保','行程提前结束，申请退保。',{no:'BG202612290024',created:'2026-12-29 09:55:18',seed:true});completeExit(a.no,40,{completed:'2026-12-29 10:25:44',outcomes:['success']})}
}
// Dedicated demonstration cases: each added business is connected to a real demo order,
// policy, payment and (when applicable) original-source refund transactions.
function seedAdditionalRecords(){
 if(state.demoMatrixV1)return;
 const stamp='2026-12-28 14:10:00',operator='张敏';
 const people=(n,seed)=>Array.from({length:n},(_,i)=>{const birth='1993-08-'+String(i%28+1).padStart(2,'0'),sex=i%2?'女':'男';return {id:'demo-'+seed+'-'+i,name:['陈晓','王宇','周文','刘洋'][i%4],type:'身份证',number:D.rosterPeople.makeID(birth,seed+i,sex),sex,birth,phone:''}});
 const demoPolicy=(ix,{productId=1,channel='支付宝',active=false}={})=>{
  const no='TB202612289'+String(ix).padStart(3,'0'),policyNo='P'+no.slice(2);
  if(findPolicy(policyNo))return findPolicy(policyNo);
  const pr=D.products.find(x=>x.id===productId),o=D.findOrder('TB202612280025'),start=dayjs(time().slice(0,10)).add(active?-1:1,'day').format('YYYY-MM-DD'),end=dayjs(start).add(2,'day').format('YYYY-MM-DD'),unit=pr.plans[0].price;
  D.appendEndorsementDemoOrder({...o,no,product:productId,plan:0,productName:pr.name,planName:pr.plans[0].name,companyName:pr.company,count:4,amount:unit*4,start,end,days:3,period:'3 天',destination:productId===7?'日本':'四川',created:stamp,paid:'2026-12-28 14:11:00',status:'complete',channel,attemptChannel:null,note:'',operator,insured:{mode:'many',rows:people(4,100+ix*8)},policies:[{no:policyNo,issued:'2026-12-28 14:11:01',status:active?'保障中':'待生效'}],endorsementDemo:true});
  return findPolicy(policyNo);
 };
 const batch=(p,ix,type,input,{outcome='success',pay=false,attempt=false,channel='微信支付',close=null,normal=false}={})=>{
  const no='BG202612289'+String(ix).padStart(3,'0');
  if(findEndorsement(no))return findEndorsement(no);
  const q=quotePolicy(p,type,input);if(q.error){console.warn('Demo endorsement',no,q.error);return null}
  const r=newRecord(p,type,q,{no,seed:true,example:!normal,created:close&&close.includes('超时')?'2026-12-28 14:15:00':time(),operator});
  if(close){if(pay)chooseBatchChannel(r.no,channel);cancelEndorsement(r.no,close);return findEndorsement(no)}
  if(attempt&&q.delta>0)chooseBatchChannel(r.no,channel);
  if(q.delta>0&&pay){const t=chooseBatchChannel(r.no,channel),paid=t&&D.completeBatchFunds(paymentRecord(r),t.no);if(!paid)return findEndorsement(no);update(no,{paid:paid.completed,channel:paid.channel,paymentTx:paid.no,status:'processing'});setPolicyChange(r,'处理中')}
  if(outcome!=='handling'&&findEndorsement(no).status==='processing')finishEndorsement(no,outcome);
  return findEndorsement(no);
 };
 // Closed after a payment attempt: same transaction display as an active cancellation.
 let p=demoPolicy(1);batch(p,1,'批增',people(1,401),{close:'支付超时，批改已关闭。',pay:true,channel:'支付宝'});
 p=demoPolicy(2);batch(p,3,'批减',[p.persons[0].id],{outcome:'handling'});
 // Replacement quote: the same person fields can produce either extra premium or refund.
 p=demoPolicy(3,{productId:7});let person=p.persons[0],birth='1964-08-08';batch(p,4,'更换被保人',[{...person,name:'许佳',birth,number:D.rosterPeople.makeID(birth,478,person.sex)}],{pay:true,outcome:'success'});
 p=findPolicy(p.no);person=p.persons[0];birth='1990-08-08';batch(p,5,'更换被保人',[{...person,name:'韩梅',birth,number:D.rosterPeople.makeID(birth,479,person.sex)}],{outcome:'success'});
 // The confirmed matrix: restore and add only examples represented in the five business groups.
 const exit=(p,ix,type,amount,outcomes)=>{
  const no='BG202612289'+String(ix).padStart(3,'0');if(findEndorsement(no))return;
  const r=newExitRecord(p,type,type==='退保'?'行程发生调整，申请整单退保。':'',{no,seed:true,example:true,operator,created:time()});completeExit(r.no,amount,{outcomes});
 };
 p=demoPolicy(4);batch(p,6,'批增',people(1,410),{pay:true,normal:true});p=findPolicy(p.no);batch(p,7,'批减',[p.persons[0].id,p.persons.at(-1).id],{outcome:['success','failed']});
 // Replacement with additional premium, identical flow to 增保.
 const replacement=(person,birth,serial,name)=>({...person,name,birth,number:D.rosterPeople.makeID(birth,serial,person.sex)});
 const replaceAt=(ix,pol,opts,birth='1964-08-08')=>{
  const q=demoPolicy(pol,{productId:7});return batch(q,ix,'更换被保人',[replacement(q.persons[0],birth,500+ix,'许佳')],opts);
 };
 replaceAt(17,12,{attempt:true,channel:'账户余额'}); // 待支付：关联真实演示余额冻结记录
 replaceAt(18,13,{pay:true,outcome:'handling'});
 replaceAt(19,14,{pay:true,close:'用户主动取消支付。',channel:'支付宝'});
 replaceAt(20,15,{pay:true,close:'支付超时，批改已关闭。',channel:'支付宝'});
 // Replacement with refund, including an actual split refund across two funding sources.
 replaceAt(21,16,{outcome:'handling'},'2012-08-08');
 replaceAt(22,17,{outcome:'processing'},'2012-08-08');
 replaceAt(23,18,{outcome:'failed'},'2012-08-08');
 p=demoPolicy(19,{productId:7});batch(p,24,'批增',people(1,414),{pay:true,normal:true});p=findPolicy(p.no);
 batch(p,25,'更换被保人',[replacement(p.persons[0],'2012-08-08',525,'韩梅'),replacement(p.persons.at(-1),'2013-08-08',526,'许佳')],{outcome:['success','failed']});
 // Same-premium replacement processing; existing normal successful record is retained.
 p=demoPolicy(20);batch(p,26,'更换被保人',[{...p.persons[0],name:'陈晓晓'}],{outcome:'handling'});
 // Whole-policy cancellation and assisted surrender.
 p=demoPolicy(5);exit(p,8,'注销',p.premium,['processing']);
 p=demoPolicy(6);exit(p,9,'注销',p.premium,['failed']);
 p=demoPolicy(7);batch(p,10,'批增',people(1,411),{pay:true,normal:true});p=findPolicy(p.no);exit(p,11,'注销',p.premium,['failed','success']);
 p=demoPolicy(8,{active:true});exit(p,12,'退保',p.premium/2,['failed']);
 save({...state,demoCasesV1:true,demoMatrixV1:true});
}
save(state);if(fresh)seedRecords();else{state.rows.filter(r=>r.status==='processing'&&r.type==='注销').forEach(r=>completeExit(r.no,r.requestedRefund,{...(r.seed?{outcomes:['success']}: {})}));state.rows.filter(r=>r.status==='processing'&&!r.seed&&!exitType(r.type)).forEach(r=>scheduleFinish(r.no));state.rows.filter(r=>['success','revoked','surrendered'].includes(r.status)&&!r.seed).forEach(r=>D.financeState().tx.filter(t=>t.ref===r.no&&t.kind==='退款'&&t.status==='processing').forEach(t=>scheduleRefund(t.no)))}
// Only retire untouched, isolated mock records. Retain any policy with user-created business.
const retiredGroups=[[9,[13,14]],[10,[15]],[11,[16]]];
for(const [ix,recordIxs] of retiredGroups){
 const suffix='202612289'+String(ix).padStart(3,'0'),orderNo='TB'+suffix,policyNo='P'+suffix,recordNos=recordIxs.map(n=>'BG202612289'+String(n).padStart(3,'0'));
 const group=state.rows.filter(r=>r.orderNo===orderNo||r.policyNo===policyNo);
 if(group.length===recordNos.length&&group.every(r=>r.seed&&recordNos.includes(r.no)&&r.orderNo===orderNo&&r.policyNo===policyNo)&&D.removeRetiredEndorsementDemoOrder(orderNo,policyNo,recordNos))save({...state,rows:state.rows.filter(r=>!recordNos.includes(r.no))});
}
const oldPending=findEndorsement('BG202612289002'),oldClosed=findEndorsement('BG202612289001');
if(oldPending?.seed&&oldClosed?.seed&&oldPending.policyNo===oldClosed.policyNo&&['pending','cancelled'].includes(oldPending.status)&&!D.financeState().tx.some(t=>t.ref===oldPending.no)){
 const p=findPolicy(oldPending.policyNo);
 if(p?.change?.no===oldPending.no){patchPolicy(p,{change:{no:oldClosed.no,type:oldClosed.type,status:'已关闭'}});save({...state,rows:state.rows.filter(r=>r.no!==oldPending.no)});}
}
if(oldClosed?.seed)D.ensureDemoClosedBatch(oldClosed);
seedAdditionalRecords();expireEndorsements();setInterval(expireEndorsements,1000);
const openRecord=no=>{const p=D.readRoute().params;D.navigate('endorsement-detail',{no,...(p.policy?{policy:p.policy}:{}),...(p.status?{status:p.status}:{})})},openPayment=no=>D.navigate('endorsement-payment',{no}),backPolicies=()=>D.navigate('policies'),openPolicy=no=>D.navigate('policy-detail',{no}),txLink=no=>D.navigate('finance',{tab:'tx',no});
const dt=v=>v?h('span',{className:'finance-datetime'},v.slice(0,10),h('br'),v.slice(11)):'—';
const countDown=(expires,tick)=>{const n=Math.max(0,Math.ceil((expires-tick)/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
function CancelPayment({r,small=false,asButton=false}){return h(Popconfirm,{title:'确定取消本次批改？',description:'取消后本次批改不生效，已提交的信息不会变更保单。',onConfirm:()=>{if(cancelEndorsement(r.no))antd.message.success('批改已关闭')},okText:'确定取消',cancelText:'返回'},h(Button,{type:small&&!asButton?'link':'default',size:asButton?'small':undefined,className:small&&!asButton?'finance-link':''},'取消批改'))}
function PersonSelect({r,type,selected,onChange}){
 const [q,setQ]=useState(''),[applied,setApplied]=useState(''),[page,setPage]=useState(1);const rows=r.persons.filter(p=>!applied||[p.name,p.number].some(v=>String(v||'').toLowerCase().includes(applied.toLowerCase())));
 const query=()=>{setApplied(q.trim());setPage(1)},reset=()=>{setQ('');setApplied('');setPage(1)};
 function change(ids){if(type==='批减'&&ids.length>=r.count){antd.message.warning('批减至少保留 1 名被保险人');ids=ids.slice(0,Math.max(0,r.count-1))}onChange(ids)}
 const columns=[{title:'姓名',dataIndex:'name',width:116},{title:'证件类型',dataIndex:'type',width:100},{title:'证件号码',dataIndex:'number',width:192},{title:'性别',dataIndex:'sex',width:68,render:dash},{title:'出生日期',dataIndex:'birth',width:117,render:dash},{title:'手机号码',dataIndex:'phone',width:138,render:dash}];
 return h('div',{className:'endorsement-selection'},type==='批减'&&h(Alert,{type:'info',showIcon:true,className:'endorsement-selection-note',message:r.count<=1?'该保单仅剩 1 名被保险人，不能通过批减取消整张保单。'+(r.status==='待生效'?'如需整单取消，请返回保单办理注销。':'如需整单取消，请返回保单申请退保。'):'批减至少保留 1 名被保险人；若需取消全部人员，请通过整单'+(r.status==='待生效'?'注销':'退保申请')+'办理。'}),
 h('div',{className:'endorse-table-toolbar'},h(Space,{size:8},h(Input,{allowClear:true,placeholder:'姓名/证件号码',value:q,onChange:e=>setQ(e.target.value),onPressEnter:query,style:{width:235}}),h(Button,{type:'primary',onClick:query},'查询'),h(Button,{onClick:reset},'重置')),h(Space,{size:10},h('span',{className:'endorse-selected-count'},'已选 ',h('strong',null,selected.length),' 人'),h(Button,{type:'link',disabled:!selected.length,onClick:()=>onChange([])},'清空选择'))),
 h(Table,{rowKey:'id',size:'small',className:'finance-table endorse-person-table',columns,dataSource:rows,scroll:{x:760},rowSelection:{selectedRowKeys:selected,preserveSelectedRowKeys:true,onChange:change,getCheckboxProps:p=>({disabled:type==='批减'&&(r.count<=1||(!selected.includes(p.id)&&selected.length>=r.count-1))})},pagination:{current:page,pageSize:8,total:rows.length,showSizeChanger:false,showTotal:n=>'共 '+n+' 人',onChange:setPage},locale:{emptyText:'暂无符合条件的人员'}}))
}
function ReplacementEditor({r,selected,edits,onChange,onRemove,rowIssues={}}){
 const oldMap=new Map(r.persons.map(p=>[p.id,p])),rows=selected.map(id=>edits[id]||oldMap.get(id)).filter(Boolean),fields=D.insuredRules.fieldsFor(prod(r.order)),baseSet=new Set(selected),existing=r.persons.filter(p=>!baseSet.has(p.id)).map(number),local=D.insuredRules.validate(rows,fields,500,existing),errors=new Map(local.map(x=>[x.id,x]));
 function change(p,key,value){let next={...p,[key]:value??''};if(key==='type'&&value!==p.type){next.sex='';next.birth=''}if(key==='number')next.number=String(value||'').toUpperCase();const n=norm(next);n.name=next.name;n.phone=next.phone;onChange(p.id,n)}
 if(!rows.length)return h('div',{className:'endorse-empty-editor'},h(antd.Empty,{image:antd.Empty.PRESENTED_IMAGE_SIMPLE,description:'请选择需要更换的被保险人'}));
 return h('div',{className:'replacement-editors'},...rows.map((p,i)=>{
  const old=oldMap.get(p.id),err=errors.get(p.id),same=personSame(old,p);
  return h('div',{className:'replacement-row',key:p.id},h('div',{className:'replacement-row-head'},h('span',{className:'replacement-origin'},h('strong',null,'原被保险人'),h('span',null,old.name+' · '+old.type+' · '+old.number)),h(Space,{size:9},h(Button,{type:'link',onClick:()=>onChange(p.id,{...old})},'还原'),h(Button,{type:'link',danger:true,onClick:()=>onRemove(p.id)},'移除'))),
   h('div',{className:'replacement-fields'},...fields.map(f=>{
    const disabled=p.type==='身份证'&&['sex','birth'].includes(f.key),error=err?.errors?.[f.key]||(err?.duplicate&&f.key==='number'?'证件号码重复':''),label=f.label+' '+(i+1),value=p[f.key]||'';
    let ctl=f.options?h(Select,{'aria-label':label,placeholder:f.label,value:value||undefined,options:f.options.map(x=>({value:x,label:x})),disabled,onChange:v=>change(p,f.key,v),status:error?'error':undefined,style:{width:'100%'}}):f.key==='birth'?h(DatePicker,{'aria-label':label,placeholder:'出生日期',value:value&&dayjs(value).isValid()?dayjs(value):null,disabled,disabledDate:d=>d&&d.isAfter(dayjs(),'day'),onChange:(_,s)=>change(p,f.key,s),status:error?'error':undefined,style:{width:'100%'}}):h(Input,{'aria-label':label,placeholder:f.label,value,disabled,onChange:e=>change(p,f.key,e.target.value),maxLength:f.max,showCount:!!f.max,status:error?'error':undefined});
    return h('div',{className:'replacement-field',key:f.key},h('label',null,!f.optional&&h('span',{className:'apply-required'},'*'),f.label,f.optional&&h('span',{className:'order-secondary'},'（选填）')),ctl,error&&h('div',{className:'insured-field-error'},error))
   })),same&&h('div',{className:'replacement-unchanged'},'更换后信息未发生变化，请修改需要更换的内容。'),rowIssues[p.id]&&h('div',{className:'insured-field-error'},rowIssues[p.id]))
 }))
}
function QuotePanel({r,type,preview,working,submitting,onSubmit,onCancel}){
 const {quote,total,included,error}=preview,hasQuote=!!quote&&!working,complete=hasQuote&&included===total&&total>0,delta=hasQuote?quote.delta:null,feeStatus=delta===null?'':delta>0?'需补费':delta<0?'预计退款':'保费不变';
 const hint=error||(!total?'请'+(type==='批增'?'填写新增人员信息':type==='批减'?'选择批减人员':'选择并修改被保险人信息')+'，完成后自动试算保费。':working?'正在试算保费…':included<total?(included?'已试算 '+included+' / '+total+' 人，暂未计入其余人员。完善信息后方可提交。':'暂无符合试算条件的人员，请完善人员信息。'):'试算通过，实际保费以保险公司返回结果为准。');
 return h('section',{className:'endorse-quote-panel'},h('div',{className:'endorse-quote-content'},
  h('div',{className:'endorse-quote-metrics'},h('div',null,h('span',null,'原被保人数'),h('strong',null,r.count+' 人')),h('div',null,h('span',null,'批改后人数'),h('strong',null,hasQuote?quote.afterCount+' 人':'—')),h('div',null,h('span',null,'原保费（元）'),h('strong',null,fmt(r.premium))),h('div',null,h('span',null,'批改后保费（元）'),h('strong',null,hasQuote?fmt(quote.afterPremium):'—'))),
  h('div',{className:'endorse-quote-total'},h('div',null,h('span',{className:'endorse-quote-label'},'保费变动（元）'),h('div',{className:'endorse-quote-amount '+(delta!==null&&delta<0?'refund':'')},working?h(Spin,{size:'small'}):delta===null?'—':sign(delta)),feeStatus&&h('span',{className:'endorse-quote-caption'},feeStatus)),h(Space,{size:10},h(Button,{disabled:submitting,onClick:onCancel},'取消'),h(Button,{type:'primary',size:'large',disabled:!complete&&!submitting,loading:submitting,onClick:onSubmit},submitting?'提交中':delta>0?'提交并支付':'提交批改')))),
  h('div',{className:'endorse-quote-hint','aria-live':'polite'},hint))
}
function EndorsementApply({params}){
 const {rows}=D.useOrders(),r=useMemo(()=>D.policyRows(rows).find(x=>x.no===params.no),[rows,params.no]),type=TYPES.includes(params.type)?params.type:'批增';
 const [add,setAdd]=useState([]),[selected,setSelected]=useState([]),[edits,setEdits]=useState({}),[settledKey,setSettledKey]=useState(null),[submitting,setSubmitting]=useState(false),submitLock=useRef(false),submitTimer=useRef(null);
 useEffect(()=>()=>{if(submitTimer.current!==null)clearTimeout(submitTimer.current)},[]);
 const existingNumbers=useMemo(()=>r?.persons.map(number)||[],[r]);const input=useMemo(()=>type==='批增'?add:type==='批减'?selected:selected.map(id=>edits[id]||r?.persons.find(p=>p.id===id)).filter(Boolean),[type,add,selected,edits,r]);
 const preview=useMemo(()=>previewEndorsement(r,type,input),[r,type,input]);
 // Key the simulated response by the actual quoted people, not by excluded or blank rows.
 const requestKey=preview.quote?JSON.stringify([r.no,r.premium,r.count,type,preview.quote.changes,preview.quote.delta]):null,working=!!requestKey&&requestKey!==settledKey;
 useEffect(()=>{if(!requestKey){setSettledKey(null);return}const id=setTimeout(()=>setSettledKey(requestKey),450);return()=>clearTimeout(id)},[requestKey]);
 const back=()=>D.navigate('policy-detail',{no:params.no});
 if(!r||!active(r)||(changeLocked(r)&&!submitting))return h('main',{className:'finance-page'},h(Result,{status:'warning',title:!r?'保单不存在':changeLocked(r)?'当前保单存在未完成的变更业务':'当前保单状态不支持批改',extra:h(Button,{type:'primary',onClick:back},'返回保单详情')}));
 const onSelect=ids=>{setSelected(ids);setEdits(old=>Object.fromEntries(ids.map(id=>[id,old[id]||{...r.persons.find(p=>p.id===id)}])))};
 const submit=()=>{
  if(submitLock.current||working||!preview.quote||preview.included!==preview.total)return;
  submitLock.current=true;setSubmitting(true);
  const complete=()=>{submitTimer.current=null;const result=createEndorsement(r.no,type,input);if(result.error){submitLock.current=false;setSubmitting(false);antd.message.warning(result.error);return}if(result.record.delta>0)openPayment(result.record.no);else{D.navigate('endorsements');antd.message.success('批改已提交')}};
  // Simulate the brief request latency for no-payment submissions. Lock the form until the result arrives.
  if(preview.quote.delta<=0)submitTimer.current=setTimeout(complete,550);else complete();
 };
 return h('main',{className:'finance-page endorsement-apply'},h('nav',{className:'detail-breadcrumb',inert:submitting?'':undefined},link('保单管理',backPolicies),h('span',null,' / '),link(r.no,back),h('span',null,' / '+type)),h('h1',{className:'finance-title'},type),
 h('section',{className:'apply-panel endorse-panel',inert:submitting?'':undefined},h('h2',{className:'apply-heading'},'保单信息'),desc([['保单号',h(D.CopyNumber,{value:r.no,label:'保单号',onOpen:back})],['保险产品',pname(r.order)],['保障方案',plan(r.order)],['保障期限',r.order.start+' 至 '+r.order.end],['当前被保人数',r.count+' 人'],['当前保费（元）',fmt(r.premium)]],3)),
 h('section',{className:'apply-panel endorse-panel',inert:submitting?'':undefined},h('h2',{className:'apply-heading'},type==='批增'?'新增被保险人':type==='批减'?'选择批减人员':'选择原被保险人'),
  type==='批增'?h(D.Insured,{key:r.no,product:prod(r.order),plan:r.order.plan,copies:r.order.copies,maxPersons:Math.max(0,(prod(r.order)?.maxPersons||500)-r.count),initial:{rows:[],mode:'many'},batch:true,existingNumbers,rowIssues:preview.rowIssues,onChange:v=>setAdd(v.rows)}):h(PersonSelect,{r,type,selected,onChange:onSelect})),
 type==='更换被保人'&&h('section',{className:'apply-panel endorse-panel',inert:submitting?'':undefined},h('h2',{className:'apply-heading'},'更换后被保险人信息'),h(ReplacementEditor,{r,selected,edits,rowIssues:preview.rowIssues,onChange:(id,p)=>setEdits(old=>({...old,[id]:p})),onRemove:id=>onSelect(selected.filter(k=>k!==id))})),
 h(QuotePanel,{r,type,preview,working,submitting,onSubmit:submit,onCancel:backPolicies}))
}
function EndorsementPayment({params}){
 const {rows}=useEndorsements(),r=rows.find(x=>x.no===params.no),s=D.useFinance(),[tick,setTick]=useState(now()),[channel,setChannel]=useState(()=>findEndorsement(params.no)?.channel||null),[qr,setQR]=useState(null),[checking,setChecking]=useState(false),[error,setError]=useState(''),[policyNo,setPolicyNo]=useState(null),[fundNo,setFundNo]=useState(null);
 useEffect(()=>{const id=setInterval(()=>{setTick(now());expireEndorsements()},1000);return()=>clearInterval(id)},[]);
 const back=()=>D.navigate('endorsements');
 if(!r)return h('main',{className:'finance-page'},h(Result,{status:'warning',title:'批改记录不存在',extra:h(Button,{onClick:backPolicies},'返回保单管理')}));
 const pending=r.status==='pending',attempt=s.tx.find(t=>t.ref===r.no&&t.biz==='批改补费'&&t.status==='pending'),own=(s.frozen||[]).find(x=>x.no===r.no),available=D.available(s),insufficient=available+(own?.amount||0)<r.delta,currentQR=qr||(attempt&&attempt.channel!=='账户余额'&&attempt.channel===channel?attempt.no:null),hasQR=currentQR&&attempt?.no===currentQR&&attempt.channel===channel&&pending;
 function start(){if(!pending||!channel||checking)return;setError('');const tr=chooseBatchChannel(r.no,channel);if(!tr){setError(channel==='账户余额'?'当前可用余额不足，请选择其他支付方式。':'支付已结束，请查看批改详情。');return}if(channel==='账户余额'){setChecking(true);setTimeout(()=>{if(!payEndorsement(r.no,tr.no)){D.closeBatchFunds(r.no,'余额支付未完成');if(findEndorsement(r.no)?.status==='pending')update(r.no,{channel:null});setError('支付未完成，请重新选择支付方式。')}setChecking(false)},650)}else setQR(tr.no)}
 function confirm(no){if(checking)return;setChecking(true);setError('');setTimeout(()=>{if(!payEndorsement(r.no,no))setError('支付未完成，请确认当前状态。');setChecking(false)},650)}
 const summary=desc([['业务单号',h(D.CopyNumber,{value:r.no,label:'业务单号'})],['关联保单',h(D.CopyNumber,{value:r.policyNo,label:'保单号',onOpen:()=>setPolicyNo(r.policyNo)})],['保险产品',r.productName],['批改类型',r.type],['批改人数',r.changes.length+' 人'],['操作用户',r.operator]],2);
 return h('main',{className:'finance-page payment-page order-payment-page'},h('nav',{className:'detail-breadcrumb'},link('批改及退保记录',()=>D.navigate('endorsements')),h('span',null,' / 批改支付')),h('h1',{className:'finance-title'},'批改支付'),
 h('section',{className:'finance-pay-card order-payment-card'},pending?h(React.Fragment,null,
 h('div',{className:'pay-order-top'},h('div',null,h('div',{className:'pay-caption'},'应付金额（元）'),h('strong',{className:'pay-big'},'¥ '+fmt(r.delta))),h('div',{className:'pay-deadline'},'请在 ',h('strong',null,countDown(r.expires,tick)),' 内完成支付')),h('div',{className:'pay-order-info'},summary),h('div',{className:'order-payment-method-title'},'选择支付方式'),
 h(Radio.Group,{value:channel,onChange:e=>{if(attempt&&attempt.channel!==e.target.value){D.closeBatchFunds(r.no,'已切换支付方式');update(r.no,{channel:null})}setChannel(e.target.value);setQR(null);setError('')},className:'order-payment-methods',disabled:checking},...CHANNELS.map(c=>h(Radio,{key:c,value:c,disabled:c==='账户余额'&&insufficient,className:'order-method'},h('span',{className:'order-method-brand '+(c==='账户余额'?'balance':c==='微信支付'?'wechat':'alipay')},c==='账户余额'?'¥':c==='微信支付'?'微':'支'),h('span',{className:'order-method-content'},h('strong',null,c),c==='账户余额'&&h('span',{className:'order-method-note'},'当前可用余额 ¥ '+fmt(available),own&&h('span',null,'（本单已冻结 ¥ '+fmt(own.amount)+'）'),insufficient&&h('span',{className:'order-insufficient'},'余额不足')))))),
 error&&h(Alert,{type:'warning',showIcon:true,title:error,className:'order-payment-alert'}),
 hasQR?h('div',{className:'pay-qr-area order-qr'},h('div',{className:'pay-channel-title'},channel==='微信支付'?'微信扫码支付':'支付宝扫码支付'),h('button',{className:'pay-qr-button',type:'button','aria-label':'扫码支付',disabled:checking,onClick:()=>confirm(currentQR)},h(QRCode,{value:'https://example.invalid/lhb/endorsement/'+encodeURIComponent(currentQR),size:204,bordered:false})),h('p',null,'请使用'+(channel==='微信支付'?'微信':'支付宝')+'扫描二维码'),h(Button,{type:'primary',loading:checking,onClick:()=>confirm(currentQR)},'我已支付')):h('div',{className:'order-pay-submit'},h(Button,{type:'primary',size:'large',disabled:!channel||channel==='账户余额'&&insufficient,loading:checking,onClick:start},'立即支付 ¥ '+fmt(r.delta))),
 h('div',{className:'order-pay-bottom'},link('返回批改记录',back),h(CancelPayment,{r,small:true})))
 :h(React.Fragment,null,h(Result,{status:r.status==='cancelled'?'warning':'success',title:r.status==='cancelled'?'批改已关闭':'支付成功',subTitle:r.status==='cancelled'?r.reason:r.status==='success'?'批改成功':'正在办理批改，请耐心等待。',extra:h(Space,null,h(Button,{onClick:()=>openPolicy(r.policyNo)},'查看保单'),h(Button,{type:'primary',onClick:back},'查看批改记录'))}),h('div',{className:'pay-result-info'},summary,desc([['支付方式',r.channel],['支付时间',r.paid],['交易单号',h(D.CopyNumber,{value:r.paymentTx,label:'交易单号',onOpen:r.paymentTx?()=>setFundNo(r.paymentTx):undefined})]],2)))),policyNo&&h(D.PolicyDetail,{key:policyNo,no:policyNo,onClose:()=>setPolicyNo(null)}),fundNo&&h(D.FundRecordDialog,{key:fundNo,no:fundNo,onClose:()=>setFundNo(null)}))
}
// Example order follows the user-confirmed business/status matrix exactly.
const sampleOrder=[
 'BG202612280014','BG202612280005','BG202612240080','BG202612280016','BG202612289001',
 'BG202612289003','BG202612280018','BG202612280017','BG202612280019','BG202612289007',
 'BG202612289017','BG202612289018','BG202612289004','BG202612289019','BG202612289020',
 'BG202612289021','BG202612289022','BG202612289005','BG202612289023','BG202612289025',
 'BG202612289026','BG202612280015',
 'BG202612289008','BG202612290020','BG202612289009','BG202612289011',
 'BG202612290021','BG202612290023','BG202612290024','BG202612289012','BG202612260013','BG202612290022'
];
function sampleRank(r){const i=sampleOrder.indexOf(r.no);return i>=0?i:r.seed?1000:-1}
function sampleName(r,s){
 if(!sampleOrder.includes(r.no))return '';
 const f=fundState(r,s).label,x=refundProgress(r,s);
 let scene;
 if(r.status==='pending')scene='待支付';
 else if(r.status==='cancelled')scene=r.reason?.includes('超时')?'支付超时':'主动取消';
 else if(r.status==='processing')scene=f==='已支付'?'处理中（已支付）':'处理中';
 else if(r.status==='review')scene='待处理';
 else if(r.status==='rejected')scene='退保失败';
 else if(f==='退款异常')scene=x.generationError?'退款异常':x.failed.length<x.tx.length?'部分退款失败':'全部退款失败';
 else if(f==='已退款')scene='已退款';
 else if(f==='退款中')scene='退款中';
 else if(f==='已支付')scene='批改成功';
 else scene='批改成功';
 const direction=r.type==='更换被保人'?(r.delta>0?' - 补费':r.delta<0?' - 退费':' - 保费无变化'):'';
 return r.type+direction+' - '+scene;
}
function SampleNote({r,s}){const scene=sampleName(r,s);if(!scene)return null;const label='示例 · '+scene;return h(Tooltip,{title:label,overlayStyle:{maxWidth:320}},h('div',{className:'endorse-example'},label))}
function RecordActions({r}){return r.status==='pending'?h('div',{className:'endorse-list-actions'},h(Button,{type:'primary',size:'small',onClick:()=>openPayment(r.no)},'继续支付'),h(CancelPayment,{r,small:true,asButton:true})):h('span',{className:'order-secondary'},'—')}
function Endorsements({params={},route}){
 const {rows}=useEndorsements(),s=D.useFinance(),[draft,setDraft]=useState(()=>({...(params.policy?{q:params.policy}:{}),...(params.status?{status:tabParam(params.status)}:{})})),[applied,setApplied]=useState(()=>({...(params.policy?{q:params.policy}:{}),...(params.status?{status:tabParam(params.status)}:{})})),[page,setPage]=useState(1),[size,setSize]=useState(50),[tick,setTick]=useState(now()),[recordNo,setRecordNo]=useState(null),[policyNo,setPolicyNo]=useState(null);
 const actualRecord=route==='endorsement-detail'?params.no:recordNo;const closeRecord=()=>{setRecordNo(null);if(route==='endorsement-detail')D.navigate('endorsements',{...(params.policy?{policy:params.policy}:{}),...(params.status?{status:tabParam(params.status)}:{})})};
 useEffect(()=>{const id=setInterval(()=>setTick(now()),1000);return()=>clearInterval(id)},[]);
 useEffect(()=>{if(route==='endorsements'&&(params.policy||params.status)){const f={...(params.policy?{q:params.policy}:{}),...(params.status?{status:tabParam(params.status)}:{})};setDraft(f);setApplied(f);setPage(1)}},[params.policy,params.status,route]);
 const set=(k,v)=>setDraft(old=>({...old,[k]:v})),query=()=>{setApplied({...draft});setPage(1)},clear=()=>{setDraft({});setApplied({});setPage(1)};
 const counts=Object.fromEntries(statusTabs.map(([k])=>[k,k?rows.filter(r=>tabFor(r,s)===k).length:rows.length]));
 const list=rows.filter(r=>(!applied.q||[r.no,r.policyNo,r.orderNo,r.productName].some(v=>String(v||'').toLowerCase().includes(applied.q.trim().toLowerCase())))&&(!applied.status||tabFor(r,s)===applied.status)&&(!applied.type?.length||applied.type.includes(r.type))&&(!applied.fund?.length||applied.fund.includes(fundState(r,s).label))&&(!applied.operator?.length||applied.operator.includes(r.operator))&&D.withinTimestampRange(r.created,applied.date)).sort((a,b)=>(sampleRank(a)-sampleRank(b))||b.created.localeCompare(a.created));
 const select=(key,label,opts,width)=>h(Select,{mode:'multiple',allowClear:true,showSearch:true,maxTagCount:'responsive',placeholder:label,value:draft[key]||[],style:{width},options:opts.map(v=>({value:v,label:v})),onChange:v=>set(key,v)});
 const cols=[
 {title:'业务单号',dataIndex:'no',width:163,render:(v,r)=>h('div',{className:'endorse-no-cell'},h(D.CopyNumber,{value:v,label:'业务单号',onOpen:()=>setRecordNo(v)}),h(SampleNote,{r,s}))},
 {title:'关联保单号',dataIndex:'policyNo',width:176,render:v=>h(D.CopyNumber,{value:v,label:'保单号',onOpen:()=>setPolicyNo(v)})},
 {title:'业务类型',dataIndex:'type',width:90},
 {title:'保费变动（元）',dataIndex:'delta',width:106,render:v=>h('span',{className:'finance-amount'},deltaText(v))},
 {title:'业务状态',dataIndex:'status',width:91,render:(_,r)=>businessTag(r)},
 {title:'资金状态',key:'fund',width:105,render:(_,r)=>h('div',{className:'order-table-status'},fundsTag(r,s),r.status==='pending'&&h('span',{className:'order-card-note'},'剩余 ',h('strong',{className:'order-countdown'},countDown(r.expires,tick))))},
 {title:'申请时间',dataIndex:'created',width:103,render:dt},
 {title:'操作用户',dataIndex:'operator',width:76},
 {title:'操作',key:'actions',width:173,render:(_,r)=>h(RecordActions,{r})}
 ];
 return h('main',{className:'finance-page order-page shop-orders endorsement-list-page'},h('h1',{className:'finance-title'},'批改及退保记录'),h('section',{className:'order-filter-panel'},h('div',{className:'order-status-filters shop-status-filters'},statusTabs.map(([key,label])=>[key,label,counts[key]]).map(([key,label,count])=>h(Button,{key,type:'text',className:(applied.status||'')===key?'active':'',onClick:()=>{setDraft(d=>({...d,status:key||undefined}));setApplied(d=>({...d,status:key||undefined}));setPage(1)}},label,h('span',{className:'order-status-count'},count)))),
 h('div',{className:'finance-filters order-filters'},h(Input,{allowClear:true,value:draft.q||'',placeholder:'业务单号/保单号/订单编号/产品名称',style:{width:280},onChange:e=>set('q',e.target.value),onPressEnter:query}),select('type','业务类型',TYPES,130),select('fund','资金状态',['待支付','已支付','退款中','已退款','退款异常'],132),select('operator','操作用户',D.accountNames,125),h(DatePicker.RangePicker,{...D.timestampRangeProps('申请时间'),value:draft.date||null,onChange:v=>set('date',v),style:{width:336}}),h(Button,{type:'primary',onClick:query},'查询'),h(Button,{onClick:clear},'重置'))),
 h('section',{className:'finance-records order-records'},h(Table,{rowKey:'no',className:'finance-table order-table',tableLayout:'fixed',size:'small',columns:cols,dataSource:list,scroll:{x:1112},locale:{emptyText:'暂无符合条件的记录'},pagination:{current:page,pageSize:size,total:list.length,showSizeChanger:true,pageSizeOptions:[10,20,50],showTotal:n=>'共 '+n+' 条',onChange:(p,n)=>{setPage(p);setSize(n)}}})),actualRecord&&h(EndorsementDetail,{key:actualRecord,no:actualRecord,onClose:closeRecord}),policyNo&&h(D.PolicyDetail,{key:policyNo,no:policyNo,onClose:()=>setPolicyNo(null)}))
}
function ChangePeople({r}){
 const rows=r.changes.map((x,i)=>({...x,key:x.id,i:i+1,person:x.after||x.before})),personText=p=>p?h('div',{className:'endorse-person-snapshot'},h('strong',null,p.name),h('span',null,p.type+' · '+p.number),h('span',null,[p.sex,p.birth,p.phone].filter(Boolean).join(' · '))):'—';
 const cols=r.type==='更换被保人'?[{title:'序号',dataIndex:'i',width:50},{title:'原被保险人',dataIndex:'before',render:personText},{title:'更换后被保险人',dataIndex:'after',render:personText},{title:'保费变动（元）',width:115,render:(_,x)=>sign(x.deltaCents/100)}]:[{title:'序号',dataIndex:'i',width:50},{title:'姓名',render:(_,x)=>x.person.name,width:110},{title:'证件类型',render:(_,x)=>x.person.type,width:90},{title:'证件号码',render:(_,x)=>x.person.number,width:168},{title:'性别',render:(_,x)=>dash(x.person.sex),width:65},{title:'出生日期',render:(_,x)=>dash(x.person.birth),width:112},{title:'保费变动（元）',width:112,render:(_,x)=>sign(x.deltaCents/100)}];
 return h(Table,{rowKey:'key',size:'small',className:'finance-table order-person-table',columns:cols,dataSource:rows,scroll:{x:r.type==='更换被保人'?680:747},pagination:rows.length>5?{defaultPageSize:5,showSizeChanger:true,pageSizeOptions:[5,10,20,50],showTotal:n=>'共 '+n+' 人'}:false})
}
// All short fields take one third of the row; only genuinely long reason text spans the full row.
function detailFields(fields){
 return h(antd.Row,{className:'endorse-detail-fields',gutter:[18,8]},...fields.map(([label,value,span=1],i)=>h(antd.Col,{key:i,xs:24,sm:span===3?24:12,lg:span===3?24:8},h('div',{className:'endorse-detail-field'+(span===3?' endorse-detail-field-long':'')},h('span',{className:'endorse-field-label'},label),h('div',{className:'endorse-field-value'},span===3?h('span',{className:'endorse-field-long-text'},dash(value)):React.isValidElement(value)?value:h(D.OrderClipText,{value}))))))
}
function emptyFundsText(r,x){
 return x.generationError?null:'暂无资金交易记录';
}
function EndorsementDetail({no,onClose,onPolicy}){
 const {rows}=useEndorsements(),r=rows.find(x=>x.no===no),s=D.useFinance(),[tick,setTick]=useState(now()),[policyNo,setPolicyNo]=useState(null),[orderNo,setOrderNo]=useState(null),[fundNo,setFundNo]=useState(null);
 useEffect(()=>{const id=setInterval(()=>setTick(now()),1000);return()=>clearInterval(id)},[]);
 if(!r)return h(Modal,{title:'批改详情',open:true,centered:true,footer:null,onCancel:onClose},h(Result,{status:'warning',title:'批改记录不存在'}));
 const tx=s.tx.filter(t=>t.ref===r.no&&['批改补费','批改退费','注销退款','退保退款'].includes(t.biz)&&D.visibleFundTransaction(t)),pending=r.status==='pending',refund=refundProgress(r,s),batchComplete=r.status==='success',emptyText=emptyFundsText(r,refund);
 const metric=(label,value)=>h('div',{className:'endorse-summary-metric'},h('span',{className:'endorse-summary-label'},label),h('div',{className:'endorse-summary-value'},value));
 const stateBlocks=h('div',{className:'endorse-summary fund-detail-head'},metric('业务状态',businessTag(r)),metric('资金状态',h(React.Fragment,null,fundsTag(r,s),pending&&h('span',{className:'order-card-note'},'剩余 ',h('strong',{className:'order-countdown'},countDown(r.expires,tick))))),metric(exitType(r.type)?'应退金额（元）':batchComplete?'保费变动（元）':'预计保费变动（元）',h('strong',{className:'endorse-summary-amount'},exitType(r.type)?(r.refundAmount==null?'—':fmt(r.refundAmount)):deltaText(r.delta))));
 const txCols=[{title:'交易单号',dataIndex:'no',width:169,render:v=>h(D.CopyNumber,{value:v,label:'交易单号',onOpen:()=>setFundNo(v)})},{title:'交易类型',dataIndex:'biz',width:98},{title:'交易方式',dataIndex:'channel',width:90},{title:'交易金额（元）',dataIndex:'amount',width:105,render:(_,x)=>D.txAmount(x)},{title:'原支付交易单号',dataIndex:'sourceTx',width:169,render:v=>h(D.CopyNumber,{value:v,label:'原支付交易单号',onOpen:v&&s.tx.some(t=>t.no===v)?()=>setFundNo(v):undefined})},{title:'交易状态',dataIndex:'status',width:155,render:(v,x)=>h('div',{className:'endorse-tx-state'},D.transactionStatusTag(x),v==='failed'&&x.reason&&h(Tooltip,{title:x.reason,overlayStyle:{maxWidth:320}},h('span',{className:'endorse-tx-reason'},x.reason)))},{title:'完成时间',dataIndex:'completed',width:110,render:dt}];
 const footer=pending?h(Space,null,h(CancelPayment,{r}),h(Button,{type:'primary',onClick:()=>openPayment(r.no)},'继续支付')):null;
 return h(React.Fragment,null,h(Modal,{title:exitType(r.type)?r.type+'详情':'批改详情',open:true,onCancel:onClose,centered:true,width:1040,footer,className:'order-detail-modal endorsement-detail-modal',styles:{body:{maxHeight:'calc(100vh - 212px)',overflowY:'auto',paddingInlineEnd:6}}},stateBlocks,
 h(section,{title:'业务信息'},detailFields([['业务单号',h(D.CopyNumber,{value:r.no,label:'业务单号'})],['关联保单',h(D.CopyNumber,{value:r.policyNo,label:'保单号',onOpen:()=>onPolicy?onPolicy(r.policyNo):setPolicyNo(r.policyNo)})],['业务类型',r.type],['保险产品',r.productName],['保障方案',r.planName],['操作用户',r.operator],['申请时间',r.created],[r.status==='cancelled'?'关闭时间':'完成时间',r.completed],['关联订单',h(D.CopyNumber,{value:r.orderNo,label:'订单编号',onOpen:()=>setOrderNo(r.orderNo)})],...(r.status==='cancelled'&&r.reason?[['关闭原因',r.reason,3]]:[]),...(r.status==='rejected'&&r.feedback?[['失败原因',r.feedback,3]]:[]) ])),
 exitType(r.type)?h(section,{title:r.type==='注销'?'注销信息':'退保信息'},detailFields([['保障期限',r.coverageStart&&r.coverageEnd?r.coverageStart+' 至 '+r.coverageEnd:'—'],['涉及被保人数',r.beforeCount+' 人'],['保单保费（元）',fmt(r.beforePremium)],...(r.type==='注销'?[['预计退款金额（元）',r.requestedRefund==null?'—':fmt(r.requestedRefund)]]:[]),...(r.type==='退保'?[['退保原因',r.applyReason,3]]:[])])):h(section,{title:'批改信息'},detailFields([['原被保人数',r.beforeCount+' 人'],['批改人数',r.changes.length+' 人'],[batchComplete?'批改后人数':'预计人数',r.afterCount+' 人'],['原保费（元）',fmt(r.beforePremium)],[batchComplete?'保费变动（元）':'预计保费变动（元）',sign(r.delta)],[batchComplete?'批改后保费（元）':'预计保费（元）',fmt(r.afterPremium)]])),
 !exitType(r.type)&&h(section,{title:r.type==='批增'?'新增被保险人':r.type==='批减'?'批减被保险人':'更换被保险人',extra:h('span',{className:'order-secondary'},'共 '+r.changes.length+' 人')},h(ChangePeople,{r})),
 h(section,{title:'资金交易记录'},refund.expected>0&&h('div',{className:'endorse-refund-summary compact'},h('span',null,'应退金额 ',h('strong',null,fmt(refund.expected)+' 元')),h('span',null,'已到账金额 ',h('strong',null,fmt(refund.success)+' 元')),h('span',null,'未到账金额 ',h('strong',null,fmt(refund.remaining)+' 元'))),
 refund.generationError&&h('div',{className:'endorse-fund-error'},h('span',{className:'endorse-fund-error-label'},'退款异常：'),h('span',null,refund.generationError)),
 tx.length?h(Table,{rowKey:'no',size:'small',columns:txCols,dataSource:tx,className:'finance-table endorse-tx-table',scroll:{x:896},pagination:false}):emptyText&&h('div',{className:'order-secondary endorse-empty-fund'},emptyText))),

 policyNo&&h(D.PolicyDetail,{key:policyNo,no:policyNo,onClose:()=>setPolicyNo(null),onChange:recordNo=>{if(recordNo===r.no){setPolicyNo(null);return true}return false}}),
 orderNo&&h(D.OrderDetail,{params:{no:orderNo},onClose:()=>setOrderNo(null)}),
 fundNo&&D.FundRecordDialog&&h(D.FundRecordDialog,{no:fundNo,onClose:()=>setFundNo(null),onBusiness:(ref,kind)=>{if(kind==='endorsement'&&ref===r.no){setFundNo(null);return true}return false}}));
}
function EndorsementHistory({policyNo,onOpen=openRecord}){const {rows}=useEndorsements(),s=D.useFinance(),list=rows.filter(r=>r.policyNo===policyNo).sort((a,b)=>b.created.localeCompare(a.created));if(!list.length)return null;
 const cols=[{title:'业务单号',dataIndex:'no',width:175,render:v=>h(D.CopyNumber,{value:v,label:'业务单号',onOpen:()=>onOpen(v)})},{title:'业务类型',dataIndex:'type',width:100},{title:'保费变动（元）',dataIndex:'delta',width:112,render:deltaText},{title:'业务状态',width:92,render:(_,r)=>businessTag(r)},{title:'资金状态',width:92,render:(_,r)=>fundsTag(r,s)},{title:'申请时间',dataIndex:'created',width:130,render:dt},{title:'操作用户',dataIndex:'operator',width:85}];
 return h(section,{title:'保单变更记录',extra:link('查看全部',()=>D.navigate('endorsements',{policy:policyNo}))},h(Table,{rowKey:'no',size:'small',className:'finance-table order-person-table',dataSource:list.slice(0,5),columns:cols,scroll:{x:766},pagination:false}))
}
Object.assign(D,{findPolicy,policyLots,quotePolicy,previewEndorsement,createEndorsement,findEndorsement,useEndorsements,chooseBatchChannel,payEndorsement,cancelEndorsement,expireEndorsements,Endorsements,EndorsementDetail,EndorsementApply,EndorsementPayment,EndorsementHistory,endorsementFundState:fundState,finishEndorsement,PolicyExitModal,createExit,completeExit,rejectExit,exitRefundLots});
})();
