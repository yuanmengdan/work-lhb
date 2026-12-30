(()=>{
const h=React.createElement,{useState,useEffect,useMemo}=React, D=LHB;
const {Button,Input,InputNumber,Select,DatePicker,Table,Tabs,Modal,Radio,Tag,Space,Tooltip,Descriptions,Result,QRCode,Alert,Popconfirm,Divider,Empty,Form}=antd;
const STORE='lhb-enterprise-finance-order-review-v2',FROZEN=[];
const time=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date()),fmt=n=>Number(n||0).toFixed(2),now=()=>Date.now();
const statuses={pending:'待支付',processing:'处理中',success:'成功',failed:'失败',closed:'已关闭'};
const category=['在线充值','人工充值','人工扣减','投保支付','批改补费','批改退费','注销退款','退保退款'];
const paymentChannels=['账户余额','微信支付','支付宝'];
function seed(){
 let ledger=[],tx=[],balance=0;
 const entries=[
 ['2026-12-18 09:20:34','在线充值','微信支付',10000,'CZ202612180001','管理员',''],
 ['2026-12-19 14:32:16','人工充值','人工调整',5000,'CZ202612190002','平台运营','线下转账充值'],
 ['2026-12-22 10:05:48','投保支付','账户余额',-640,'TB202612220018','管理员',''],
 ['2026-12-25 11:12:44','人工扣减','人工调整',-320,'TZ202612250003','平台运营','线下资金调整'],
 ['2026-12-28 09:18:28','在线充值','支付宝',1000,'CZ202612280001','张敏',''],
 ['2026-12-28 10:21:08','批改补费','账户余额',-600,'BG202612280005','管理员',''],
 ['2026-12-28 08:45:42','投保支付','账户余额',-100,'TB202612280030','管理员','']
 ];
 entries.forEach(([date,biz,channel,delta,ref,operator,remark],i)=>{
  const tno='JY'+date.slice(0,10).replaceAll('-','')+String(i+1).padStart(4,'0'),no='MX'+date.slice(0,10).replaceAll('-','')+String(i+1).padStart(4,'0');
  const kind=biz.includes('充值')?'充值':biz==='人工扣减'?'人工扣减':biz.includes('退费')||biz.includes('退款')?'退款':'支付';
  if(!biz.startsWith('人工'))tx.push({no:tno,ref,biz,kind,channel,amount:Math.abs(delta),status:'success',created:date,completed:date,operator,remark,ledgerNo:no});
  ledger.push({no,biz,delta,before:balance,after:balance+delta,ref,tx:biz.startsWith('人工')?null:tno,operator,time:date,remark});
  balance+=delta;
 });
 const extra=[
 ['2026-12-23 12:50:13','投保支付','微信支付',380,'TB202612230011','success',''],
 ['2026-12-24 09:42:25','批改补费','支付宝',200,'BG202612240006','success',''],
 ['2026-12-24 09:45:11','批改退费','微信支付',80,'BG202612240009','success',''],
 ['2026-12-25 16:45:30','注销退款','支付宝',150,'BG202612250010','success',''],
 ['2026-12-26 13:30:03','退保退款','支付宝',100,'BG202612260013','success',''],
 ['2026-12-26 13:30:03','退保退款','微信支付',100,'BG202612260013','failed','原支付账户存在异常，请联系客服处理。'],
 ['2026-12-27 14:11:12','退保退款','微信支付',250,'BG202612270006','processing',''],
 ['2026-12-27 16:03:37','在线充值','微信支付',500,'CZ202612270003','failed','支付未能完成，请重新充值。'],
 ['2026-12-28 08:35:18','在线充值','支付宝',1000,'CZ202612280002','closed','支付超时，交易已关闭。'],
 ['2026-12-21 10:20:11','投保支付','支付宝',500,'TB202612210009','success',''],
 ['2026-12-22 13:12:32','投保支付','微信支付',600,'TB202612220021','success','']
 ];
 extra.forEach(([date,biz,channel,amount,ref,status,reason],i)=>{
  if(['注销退款','退保退款','批改补费','批改退费'].includes(biz))return;
  const no='JY'+date.slice(0,10).replaceAll('-','')+String(i+20).padStart(4,'0');
  const kind=biz.includes('充值')?'充值':biz.includes('退款')||biz.includes('退费')?'退款':'支付';
  tx.push({no,ref,biz,kind,channel,amount,status,created:date,completed:['success','failed','closed'].includes(status)?date:null,operator:'管理员',reason});
 });
 tx.push({no:'JY202612240080',ref:'BG202612240080',kind:'支付',biz:'批改补费',channel:'微信支付',amount:100,status:'success',created:'2026-12-24 12:12:12',completed:'2026-12-24 12:12:12',operator:'管理员'});
 tx.push({no:'JY202612280030',ref:'CZ202612280003',kind:'充值',biz:'在线充值',channel:'微信支付',amount:2000,status:'pending',created:time(),completed:null,operator:'管理员',expires:now()+15*60*1000});
 return {balance,ledger,tx,seq:51,frozen:FROZEN.map(x=>({...x}))};
}
let state;
try{const saved=sessionStorage.getItem(STORE);state=saved?JSON.parse(saved):seed();if(!state.tx||!state.ledger)state=seed()}catch{state=seed()}
const listeners=new Set();
function save(next){state=next;try{sessionStorage.setItem(STORE,JSON.stringify(state))}catch{}listeners.forEach(fn=>fn(state))}
function useFinance(){const [s,setS]=useState(state);useEffect(()=>{listeners.add(setS);return()=>listeners.delete(setS)},[]);return s}
function available(s){return s.balance-(s.frozen||[]).reduce((a,r)=>a+r.amount,0)}
function newNo(prefix,seq){return prefix+time().slice(0,10).replaceAll('-','')+String(seq).padStart(4,'0')}
function makeRecharge(amount,channel){
 const s=state,seq=s.seq+1,stamp=time(),no=newNo('JY',seq),ref=newNo('CZ',seq);
 const row={no,ref,kind:'充值',biz:'在线充值',channel,amount:Number(amount),status:'pending',created:stamp,completed:null,operator:'管理员',expires:now()+15*60*1000};
 save({...s,seq,tx:[row,...s.tx]});return no;
}
function closeTx(no,reason='用户取消支付'){const r=state.tx.find(t=>t.no===no);if(!r||r.status!=='pending')return;if(r.biz==='投保支付'&&D.cancelOrder){D.cancelOrder(r.ref,reason);return}if(r.biz==='批改补费'&&D.cancelEndorsement){D.cancelEndorsement(r.ref,reason);return}save({...state,tx:state.tx.map(t=>t.no===no?{...t,status:'closed',completed:time(),reason}:t)})}
function expireTx(){D.expireEndorsements?.();const expired=state.tx.some(r=>r.biz!=='投保支付'&&r.biz!=='批改补费'&&r.status==='pending'&&r.expires&&r.expires<=now());if(expired){save({...state,tx:state.tx.map(t=>t.biz!=='投保支付'&&t.biz!=='批改补费'&&t.status==='pending'&&t.expires&&t.expires<=now()?{...t,status:'closed',completed:time(),reason:'支付超时，交易已关闭。'}:t)})}}
setInterval(expireTx,1000);
function completeRecharge(no){const r=state.tx.find(t=>t.no===no);if(!r||r.biz!=='在线充值'||r.status!=='pending'||r.expires<=now()){expireTx();return}const before=state.balance,after=Math.round((before+r.amount)*100)/100,seq=state.seq+1,ln=newNo('MX',seq),stamp=time();const row={no:ln,biz:'在线充值',delta:r.amount,before,after,ref:r.ref,tx:r.no,operator:r.operator,time:stamp,remark:''};save({...state,balance:after,seq,ledger:[row,...state.ledger],tx:state.tx.map(t=>t.no===no?{...t,status:'success',completed:stamp,ledgerNo:ln}:t)})}
function statusLabel(r){if(r.status==='pending')return '待支付';if(r.status==='closed')return '已关闭';if(r.kind==='退款')return {processing:'退款处理中',success:'退款成功',failed:'退款失败'}[r.status];if(r.kind==='充值')return {processing:'充值处理中',success:'充值成功',failed:'充值失败'}[r.status];if(r.kind==='支付')return {processing:'支付处理中',success:'支付成功',failed:'支付失败'}[r.status];return statuses[r.status]}
function statusTag(r){return h(Tag,{color:{pending:'warning',processing:'processing',success:'success',failed:'error',closed:'default'}[r.status],className:'finance-status'},statusLabel(r))}
function link(text,fn,field){return h(Button,{type:'link',className:'finance-link',onClick:fn,title:field||text},text)}
function money(value,sign=false){return h('span',{className:'finance-amount '+(sign?(value>0?'amount-plus':value<0?'amount-minus':''):'')},(sign&&value>0?'+':'')+fmt(value))}
function copy(text){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>antd.message.success('复制成功')).catch(()=>fallbackCopy(text))}else fallbackCopy(text)}
function fallbackCopy(text){const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();antd.message[ok?'success':'error'](ok?'复制成功':'复制失败')}
function goPayment(no){expireTx();const r=state.tx.find(t=>t.no===no);if(r?.status==='pending'){if(r.biz==='投保支付')D.navigate('order-payment',{no:r.ref});else if(r.biz==='批改补费')D.navigate('endorsement-payment',{no:r.ref});else D.navigate('finance-payment',{no})}else antd.message.warning('该交易已结束')}
function datetime(v){if(!v)return '—';return h('span',{className:'finance-datetime'},v.slice(0,10),h('br'),v.slice(11))}
function Recharge({open,onClose}){const [chosen,setChosen]=useState(null),[custom,setCustom]=useState(null),[channel,setChannel]=useState('微信支付');useEffect(()=>{if(open){setChosen(null);setCustom(null);setChannel('微信支付')}},[open]);const amount=chosen==='custom'?custom:chosen,valid=Number.isFinite(Number(amount))&&amount!==null&&Number(amount)>=200&&Number(amount)<=50000&&Math.abs(Number(amount)*100-Math.round(Number(amount)*100))<.0001;const err=chosen==='custom'&&custom!==null&&!valid;function submit(){if(!valid)return;const no=makeRecharge(Number(amount),channel);onClose();D.navigate('finance-payment',{no})}
return h(Modal,{title:'账户充值',open,onCancel:onClose,width:510,centered:true,maskClosable:false,footer:h(Space,null,h(Button,{onClick:onClose},'取消'),h(Button,{type:'primary',disabled:!valid,onClick:submit},'立即支付'))},
 h('div',{className:'finance-recharge-form'},
 h('div',{className:'recharge-label required'},'充值金额'),
 h('div',{className:'recharge-presets'},[500,1000,2000,5000,10000,20000].map(n=>h(Button,{key:n,type:chosen===n?'primary':'default',className:'recharge-preset '+(chosen===n?'selected':''),onClick:()=>setChosen(n)},h('strong',null,n),h('span',null,'元')))),
 h('div',{className:'recharge-custom'},h(Radio,{checked:chosen==='custom',onChange:()=>setChosen('custom')},'自定义金额'),h(InputNumber,{min:0,precision:2,maxLength:9,step:100,value:custom,onChange:v=>{setCustom(v);setChosen('custom')},onFocus:()=>setChosen('custom'),placeholder:'请输入充值金额',controls:false,suffix:'元',status:err?'error':undefined,style:{width:192}})),
 h('div',{className:err?'recharge-range error':'recharge-range'},err?'请输入 200～50000 元的金额':'单次充值金额：200～50000 元'),
 h(Divider,{style:{margin:'18px 0'}}),
 h('div',{className:'recharge-label required'},'支付方式'),
 h(Radio.Group,{value:channel,onChange:e=>setChannel(e.target.value),className:'recharge-channels'},['微信支付','支付宝'].map(c=>h(Radio,{key:c,value:c,className:'channel-radio'},h('span',{className:'channel-brand '+(c==='微信支付'?'wechat':'alipay')},c==='微信支付'?'微':'支'),c))),
 h('div',{className:'recharge-total'},h('span',null,'应付金额'),h('strong',null,'¥ ',valid?fmt(amount):'0.00'))));
}
function FreezeModal({open,onClose,s}){return h(Modal,{title:'冻结明细',open,onCancel:onClose,footer:null,width:760,centered:true,className:'freeze-detail-modal'},h('div',{className:'freeze-summary'},'冻结金额：',h('strong',null,'¥ '+fmt((s.frozen||[]).reduce((a,r)=>a+r.amount,0)))),h(Table,{rowKey:'no',size:'small',pagination:false,dataSource:s.frozen||[],columns:[{title:'关联业务单号',dataIndex:'no',render:(v,r)=>link(v,()=>{onClose();D.navigate(r.type==='批改补费'?'endorsement-detail':'order-detail',{no:v})})},{title:'业务类型',dataIndex:'type'},{title:'冻结金额（元）',dataIndex:'amount',render:v=>fmt(v)},{title:'操作用户',dataIndex:'operator'},{title:'冻结时间',dataIndex:'time'}]}))}
function Summary({s,onRecharge,onFrozen}){return h('section',{className:'finance-overview'},
 h('div',{className:'finance-overview-top'},h('div',{className:'finance-corp'},h('span',{className:'finance-corp-icon'}, D.icon('shield',19)),h('strong',null,'未来旅行社')),h(Button,{type:'primary',onClick:onRecharge},'充值')),
 h('div',{className:'finance-overview-grid'},h('div',{className:'fund-metric primary'},h('span',null,'可用余额（元）'),h('strong',null,fmt(available(s)))),h('div',{className:'fund-metric'},h('span',null,'账户余额（元）'),h('strong',null,fmt(s.balance))),h('div',{className:'fund-metric'},h('span',null,'冻结金额（元） ',h(Tooltip,{title:'已为正在处理的业务锁定的金额，暂不可用于其他支付。'},h('span',{className:'fund-info'},'ⓘ'))),h('div',{className:'frozen-value'},h('strong',null,fmt((s.frozen||[]).reduce((a,r)=>a+r.amount,0))),link('查看明细',onFrozen)))));
}
const isManual=r=>r.biz==='人工充值'||r.biz==='人工扣减';
const visibleTx=r=>!isManual(r);
const signAmount=r=>r.status==='success'?(r.kind==='支付'?-r.amount:r.amount):r.amount;
function txAmount(r){const amt=signAmount(r);return h('span',{className:'finance-amount tx-signed-amount'},(r.status==='success'&&amt>0?'+':'')+fmt(amt))}
function refNode(r,onClose,onBusiness){const kind=r.biz==='投保支付'&&D.findOrder?.(r.ref)?'order':D.findEndorsement?.(r.ref)?'endorsement':null;if(!kind)return r.ref||'—';return link(r.ref,()=>{if(onBusiness){onBusiness(r.ref,kind);return}onClose?.();D.navigate(kind==='order'?'order-detail':'endorsement-detail',{no:r.ref})})}
function Detail({record,onClose,s,onRelation,onBusiness}){
 if(!record)return null;const r=record,ledger=r.delta!==undefined,manual=isManual(r),related=ledger?(manual?null:s.tx.find(t=>t.no===r.tx)):s.ledger.find(t=>t.no===r.ledgerNo),orig=!ledger&&r.kind==='退款'?s.tx.find(t=>t.no===r.sourceTx):null;
 const fields=ledger?[
 ['明细单号',h(Space,null,r.no,link('复制',()=>copy(r.no)))],['变动类型',r.biz],['变动前余额（元）',fmt(r.before)],['变动后余额（元）',fmt(r.after)],['关联业务单号',refNode(r,onClose,onBusiness)],...(!manual?[['关联交易单号',related?link(related.no,()=>onRelation(related)):r.tx||'—']]:[]),['操作用户',r.operator||'—'],['操作时间',r.time],['备注',r.remark||'—',2]]:
 [['交易单号',h(Space,null,r.no,link('复制',()=>copy(r.no)))],['交易类型',r.biz],['支付方式',r.channel||'—'],['关联业务单号',refNode(r,onClose,onBusiness)],...(r.kind==='退款'?[['原支付交易单号',orig?link(orig.no,()=>onRelation(orig)):r.sourceTx||'—']]:[]),...(r.channel==='账户余额'&&r.status==='success'||r.biz==='在线充值'&&r.status==='success'?[['账户变动明细',related?link(related.no,()=>onRelation(related)):'—']]:[]),['操作用户',r.operator||'—'],['创建时间',r.created],['完成时间',r.completed||'—'],...(r.remark?[['备注',r.remark,2]]:[])];
 const title=ledger?'账户变动详情':'资金交易详情';
 const amountTitle=ledger?'变动金额':r.status==='success'?'交易金额':r.kind==='退款'?'申请退款金额':'应付金额';
 return h(Modal,{title,open:true,width:680,onCancel:onClose,centered:true,className:'fund-detail-modal',footer:r.status==='pending'?h(Space,null,h(Popconfirm,{title:'确定取消本次支付？',onConfirm:()=>{closeTx(r.no);onClose()},okText:'确定',cancelText:'取消'},h(Button,null,'取消支付')),h(Button,{type:'primary',onClick:()=>{onClose();goPayment(r.no)}},'继续支付')):null},
 h('div',{className:'fund-detail-summary'},h('div',null,h('span',{className:'fund-detail-caption'},amountTitle+'（元）'),h('strong',{className:'fund-detail-amount'},ledger?money(r.delta,true):txAmount(r))),!ledger&&h(Tag,{color:{pending:'warning',processing:'processing',success:'success',failed:'error',closed:'default'}[r.status]},statusLabel(r))),
 h(Descriptions,{column:2,bordered:false,size:'small',items:fields.map(([label,children,span],i)=>({key:i,label,children,span:span||1}))}),
 !ledger&&r.reason&&h(Alert,{className:'finance-detail-alert',type:r.status==='failed'?'warning':'info',showIcon:true,title:r.status==='failed'?(r.kind==='退款'?'退款失败原因':'失败原因'):'处理说明',description:r.reason}),
 !ledger&&r.status==='failed'&&r.kind==='退款'&&h('div',{className:'finance-help'},'如需协助，请联系平台客服：400-000-0000'));
}
function FundRecordDialog({no,onClose,onBusiness}){
 const s=useFinance(),[trail,setTrail]=useState([no]),[business,setBusiness]=useState(null),current=trail[trail.length-1],record=s.tx.find(r=>r.no===current)||s.ledger.find(r=>r.no===current);
 const close=()=>trail.length>1?setTrail(t=>t.slice(0,-1)):onClose();
 const openBusiness=(ref,kind)=>{if(onBusiness?.(ref,kind)===true)return;setBusiness({ref,kind})};
 return h(React.Fragment,null,record?h(Detail,{record,onClose:close,s,onRelation:r=>setTrail(t=>[...t,r.no]),onBusiness:openBusiness}):h(Modal,{title:'资金交易详情',open:true,centered:true,footer:null,onCancel:onClose},h(Result,{status:'warning',title:'交易记录不存在'})),
 business?.kind==='order'&&h(D.OrderDetail,{params:{no:business.ref},onClose:()=>setBusiness(null)}),business?.kind==='endorsement'&&h(D.EndorsementDetail,{no:business.ref,onClose:()=>setBusiness(null)}));
}
function Filters({type,value,setValue,setApplied,onReset}){
 const select=(key,placeholder,opts,width)=>h(Select,{mode:'multiple',showSearch:true,allowClear:true,maxTagCount:'responsive',placeholder,value:value[key]||[],style:{width},options:opts.map(v=>typeof v==='string'?{value:v,label:v}:v),onChange:v=>setValue(o=>({...o,[key]:v}))});
 return h('div',{className:'finance-filters'},
 h(Input,{allowClear:true,placeholder:type==='ledger'?'明细单号/关联业务单号':'交易单号/关联业务单号',value:value.q||'',onChange:e=>setValue(o=>({...o,q:e.target.value})),onPressEnter:()=>setApplied({...value}),style:{width:240}}),
 select('biz',type==='ledger'?'变动类型':'交易类型',type==='ledger'?category:category.filter(x=>!['人工充值','人工扣减'].includes(x)),145),
 type==='tx'&&select('channel','支付方式',paymentChannels,124),
 type==='tx'&&select('status','交易状态',Object.entries(statuses).map(([value,label])=>({value,label})),122),
 select('operator','操作用户',D.accountNames,132),
 h(DatePicker.RangePicker,{placeholder:['开始日期','结束日期'],value:value.date||null,onChange:v=>setValue(o=>({...o,date:v})),style:{width:234}}),
 h(Button,{type:'primary',onClick:()=>setApplied({...value})},'查询'),h(Button,{onClick:onReset},'重置'))
}
function RecordTable({type,s,onDetail,initialStatus}){
 const filters=()=>type==='tx'&&initialStatus?{status:[initialStatus]}:{};const [draft,setDraft]=useState(filters),[applied,setApplied]=useState(filters),[page,setPage]=useState(1),[size,setSize]=useState(20);
 const rows=useMemo(()=>{
  const src=type==='ledger'?s.ledger:s.tx.filter(visibleTx),q=(applied.q||'').trim().toLowerCase(),match=(a,v)=>!a?.length||a.includes(v);
  const filtered=src.filter(r=>(!q||[r.no,r.ref].some(v=>String(v||'').toLowerCase().includes(q)))&&match(applied.operator,r.operator)&&match(applied.biz,r.biz)&&match(applied.channel,r.channel)&&match(applied.status,r.status)&&(!applied.date?.[0]||!dayjs(type==='ledger'?r.time:r.created).isBefore(applied.date[0],'day'))&&(!applied.date?.[1]||!dayjs(type==='ledger'?r.time:r.created).isAfter(applied.date[1],'day')));
  if(type==='ledger')return filtered.sort((a,b)=>b.time.localeCompare(a.time)||b.no.localeCompare(a.no));
  // The opening fixtures form a compact demonstration set; newly generated transactions go first.
  const sampleRank=r=>{if(Number(r.no.slice(-4))>55)return -1;if(r.ref==='TB202612280018'&&r.status==='pending')return 0;if(r.no==='JY202612220003')return 1;if(r.no==='JY202612280007')return 2;if(r.no==='JY202612240005')return 3;if(r.no==='JY202612270026')return 4;if(r.no==='JY202612260025')return 5;if(r.no==='JY202612280028')return 6;if(r.ref==='CZ202612280003'&&r.status==='pending')return 7;if(r.status==='failed')return 8;if(r.status==='closed')return 9;return 10};
  return filtered.sort((a,b)=>sampleRank(a)-sampleRank(b)||b.created.localeCompare(a.created)||b.no.localeCompare(a.no))
 },[s,applied,type]);
 useEffect(()=>setPage(1),[applied]);
 const col=(title,dataIndex,width,extra={})=>({title,dataIndex,width,...extra});
 const columns=type==='ledger'?[col('明细单号','no',145,{render:(v,r)=>link(v,()=>onDetail(r))}),col('变动类型','biz',104),col('变动金额（元）','delta',116,{render:v=>money(v,true)}),col('变动前余额（元）','before',128,{render:v=>money(v)}),col('变动后余额（元）','after',128,{render:v=>money(v)}),col('关联业务单号','ref',145,{render:(v,r)=>refNode(r)}),col('操作用户','operator',90,{render:v=>v||'—'}),col('操作时间','time',145,{render:v=>h('span',{className:'finance-code'},v)}),col('备注','remark',132,{render:v=>v?h(Tooltip,{title:v},h('span',{className:'finance-ellipsis'},v)):'—'})]:[
 col('交易单号','no',145,{render:(v,r)=>link(v,()=>onDetail(r))}),
 col('交易类型','biz',112),
 col(h('span',null,'交易金额（元）',h(Tooltip,{title:'成功交易按业务方向显示正负号；未成功的交易显示原交易金额。余额变动以账户变动明细为准。'},h('span',{className:'fund-info',style:{marginLeft:3}},'ⓘ'))),'amount',126,{render:(_,r)=>txAmount(r)}),
 col('支付方式','channel',100,{render:v=>v||'—'}),
 col('关联业务单号','ref',145,{render:(v,r)=>refNode(r)}),
 col('交易状态','status',96,{render:(_,r)=>h(Tag,{color:{pending:'warning',processing:'processing',success:'success',failed:'error',closed:'default'}[r.status],className:'finance-status'},statuses[r.status])}),
 col('操作用户','operator',84,{render:v=>v||'—'}),
 col('创建时间','created',110,{render:datetime}),
 col('完成时间','completed',110,{render:datetime}),
 {title:'操作',key:'action',width:140,fixed:'right',render:(_,r)=>h(Space,{size:8,wrap:false},r.status==='pending'?h(React.Fragment,null,link('继续支付',()=>goPayment(r.no)),h(Popconfirm,{title:'确定取消本次支付？',onConfirm:()=>{closeTx(r.no);antd.message.success('交易已关闭')},okText:'确定',cancelText:'取消'},h(Button,{type:'link',className:'finance-link'},'取消'))):link('详情',()=>onDetail(r)))}];
 return h(React.Fragment,null,h(Filters,{type,value:draft,setValue:setDraft,setApplied,onReset:()=>{setDraft({});setApplied({})}}),h(Table,{rowKey:'no',className:'finance-table',size:'small',columns,dataSource:rows,scroll:{x:type==='ledger'?1104:1126},pagination:{current:page,pageSize:size,total:rows.length,showSizeChanger:true,locale:{items_per_page:'条/页',jump_to:'跳至',page:'页',prev_page:'上一页',next_page:'下一页'},pageSizeOptions:[10,20,50,100],showTotal:t=>'共 '+t+' 条',onChange:(p,n)=>{setPage(p);setSize(n)}},locale:{emptyText:h(Empty,{image:Empty.PRESENTED_IMAGE_SIMPLE,description:'暂无记录'})}}));
}
function Finance({params={}}){const s=useFinance(),[tab,setTab]=useState(params.tab==='tx'?'tx':'ledger'),[recharge,setRecharge]=useState(false),[frozen,setFrozen]=useState(false),[detail,setDetail]=useState(()=>params.no?s.tx.find(r=>r.no===params.no&&visibleTx(r))||s.ledger.find(r=>r.no===params.no)||null:null);
 useEffect(()=>{setTab(params.tab==='tx'?'tx':'ledger');setDetail(params.no?state.tx.find(r=>r.no===params.no&&visibleTx(r))||state.ledger.find(r=>r.no===params.no)||null:null)},[params.tab,params.no]);
 useEffect(()=>{expireTx();const id=setInterval(expireTx,1000);return()=>clearInterval(id)},[]);
 const actual=detail?(detail.delta!==undefined?s.ledger.find(r=>r.no===detail.no):s.tx.find(r=>r.no===detail.no))||detail:null;
 return h('main',{className:'finance-page'},h('h1',{className:'finance-title'},'财务中心'),h(Summary,{s,onRecharge:()=>setRecharge(true),onFrozen:()=>setFrozen(true)}),h('section',{className:'finance-records'},h(Tabs,{activeKey:tab,onChange:k=>{setTab(k);D.navigate('finance',k==='tx'?{tab:'tx'}:{})},items:[{key:'ledger',label:'账户变动明细'},{key:'tx',label:h('span',{className:'finance-tab-label'},'资金交易记录',h(antd.Badge,{count:s.tx.filter(t=>t.status==='pending').length,size:'small',title:'待支付交易',className:'nav-pending-badge'}))}]}),h(RecordTable,{key:tab+'-'+(params.status||''),type:tab,s,onDetail:setDetail,initialStatus:params.status})),h(Recharge,{open:recharge,onClose:()=>setRecharge(false)}),h(FreezeModal,{open:frozen,onClose:()=>setFrozen(false),s}),h(Detail,{record:actual,onClose:()=>{setDetail(null);if(params.no)D.navigate('finance',tab==='tx'?{tab:'tx'}:{})},onRelation:setDetail,s}));
}
function Payment({params}){const s=useFinance(),r=s.tx.find(x=>x.no===params.no),[tick,setTick]=useState(now()),[checking,setChecking]=useState(false);useEffect(()=>{expireTx();const id=setInterval(()=>{setTick(now());expireTx()},1000);return()=>clearInterval(id)},[params.no]);
 const back=()=>D.navigate('finance',{tab:'tx'});
 if(!r||r.biz!=='在线充值')return h('main',{className:'finance-page'},h('section',{className:'finance-pay-card'},h(Result,{status:'warning',title:'交易不存在',extra:h(Button,{type:'primary',onClick:back},'返回财务中心')})));
 const remaining=Math.max(0,Math.ceil(((r.expires||tick)-tick)/1000)),count=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
 function simulate(){if(checking||r.status!=='pending')return;setChecking(true);setTimeout(()=>{completeRecharge(r.no);setChecking(false)},950)}
 const summary=h(Descriptions,{column:2,size:'small',items:[{key:'1',label:'充值单号',children:r.ref},{key:'2',label:'支付方式',children:r.channel},{key:'3',label:'创建时间',children:r.created},{key:'4',label:'交易单号',children:r.no}]});
 return h('main',{className:'finance-page payment-page'},h('div',{className:'finance-payment-heading'},h(Button,{type:'text',icon:D.icon('back',17),onClick:back},'返回财务中心'),h('h1',{className:'finance-title'},'账户充值支付')),
 h('section',{className:'finance-pay-card'},r.status==='pending'?h(React.Fragment,null,h('div',{className:'pay-order-top'},h('div',null,h('div',{className:'pay-caption'},'应付金额（元）'),h('strong',{className:'pay-big'},'¥ '+fmt(r.amount))),h('div',{className:'pay-deadline'},'请在 ',h('strong',null,count),' 内完成支付')),h('div',{className:'pay-order-info'},summary),h('div',{className:'pay-qr-area'},h('div',{className:'pay-channel-title'},h('span',{className:'channel-brand '+(r.channel==='微信支付'?'wechat':'alipay')},r.channel==='微信支付'?'微':'支'),(r.channel==='微信支付'?'微信':'支付宝')+'扫码支付'),h('button',{className:'pay-qr-button',onClick:simulate,'aria-label':'扫码支付',type:'button'},h(QRCode,{value:'https://example.invalid/lhb/recharge/'+encodeURIComponent(r.no),size:220,bordered:false})),h('p',null,'请使用'+(r.channel==='微信支付'?'微信':'支付宝')+'扫描二维码'),h(Button,{type:'primary',loading:checking,onClick:simulate},'我已支付'),h('div',{className:'pay-qr-secondary'},h(Popconfirm,{title:'确定取消本次充值？',onConfirm:()=>{closeTx(r.no);antd.message.success('交易已关闭')},okText:'确定',cancelText:'取消'},h(Button,{type:'link'},'取消支付'))))):h(Result,{status:r.status==='success'?'success':r.status==='closed'?'warning':'error',title:r.status==='success'?'充值成功':r.status==='closed'?'交易已关闭':'充值未完成',subTitle:r.status==='success'?'¥ '+fmt(r.amount)+' 已充值至企业账户':r.reason||'请返回财务中心查看交易记录',extra:h(Button,{type:'primary',onClick:back},'返回财务中心')}),r.status!=='pending'&&h('div',{className:'pay-result-info'},summary)));
}
function paymentAttempt(o,channel,biz){
 const s=state,own=(s.frozen||[]).find(x=>x.no===o.no), existing=s.tx.find(t=>t.biz===biz&&t.ref===o.no&&t.status==='pending');
 if(o.expires<=now()||o.status!=='pending')return null;
 if(channel==='账户余额'&&available(s)+(own?.amount||0)<o.amount)return null;
 if(existing?.channel===channel&&((channel!=='账户余额')||own?.amount===o.amount))return existing;
 let seq=s.seq+1,stamp=time(),frozen=(s.frozen||[]).filter(x=>x.no!==o.no);
 if(channel==='账户余额')frozen.push({no:o.no,type:biz,amount:o.amount,operator:o.operator,time:stamp});
 const row={no:newNo('JY',seq),ref:o.no,kind:'支付',biz,channel,amount:o.amount,status:'pending',created:stamp,completed:null,operator:o.operator,expires:o.expires};
 save({...s,seq,frozen,tx:[row,...s.tx.map(t=>t.biz===biz&&t.ref===o.no&&t.status==='pending'?{...t,status:'closed',completed:stamp,reason:'已切换支付方式'}:t)]});return row;
}
function closePaymentFunds(ref,reason,biz){const s=state,stamp=time();save({...s,frozen:(s.frozen||[]).filter(x=>x.no!==ref),tx:s.tx.map(t=>t.biz===biz&&t.ref===ref&&t.status==='pending'?{...t,status:'closed',completed:stamp,reason}:t)})}
function completePaymentFunds(o,no,biz){
 const s=state, r=s.tx.find(t=>t.no===no&&t.ref===o.no&&t.biz===biz);
 if(o.status!=='pending'||o.expires<=now()||!r||r.status!=='pending')return null;
 const own=(s.frozen||[]).find(x=>x.no===o.no);
 if(r.channel==='账户余额'&&(!own||own.amount!==o.amount||available(s)+own.amount<o.amount))return null;
 let seq=s.seq, balance=s.balance,ledger=s.ledger,ln=null,stamp=time();
 if(r.channel==='账户余额'){const before=balance;balance=Math.round((before-r.amount)*100)/100;ln=newNo('MX',++seq);ledger=[{no:ln,biz,delta:-r.amount,before,after:balance,ref:o.no,tx:no,operator:o.operator,time:stamp,remark:''},...ledger]}
 const success={...r,status:'success',completed:stamp,ledgerNo:ln};
 save({...s,seq,balance,ledger,frozen:(s.frozen||[]).filter(x=>x.no!==o.no),tx:s.tx.map(t=>t.no===no?success:t.biz===biz&&t.ref===o.no&&t.status==='pending'?{...t,status:'closed',completed:stamp,reason:biz==='批改补费'?'该批改已完成支付':'该订单已完成支付'}:t)});return success;
}
function ensureOrderFunds(orders){let s=state,seq=s.seq,tx=[...s.tx];
 orders.forEach(o=>{const channel=o.channel||o.attemptChannel;if(!channel||tx.some(t=>t.ref===o.no&&t.biz==='投保支付'))return;
 if(o.status==='pending'||o.status==='closed'||o.paid){tx.push({no:newNo('JY',++seq),ref:o.no,biz:'投保支付',kind:'支付',channel,amount:o.amount,status:o.status==='pending'?'pending':o.status==='closed'?'closed':'success',created:o.created,completed:o.paid||o.closed||null,operator:o.operator,expires:o.expires,reason:o.reason})}
 });if(seq!==s.seq)save({...s,seq,tx})}
const orderAttempt=(o,channel)=>paymentAttempt(o,channel,'投保支付'),closeOrderFunds=(ref,reason)=>closePaymentFunds(ref,reason,'投保支付'),completeOrderFunds=(o,no)=>completePaymentFunds(o,no,'投保支付');
const batchAttempt=(o,channel)=>paymentAttempt(o,channel,'批改补费'),closeBatchFunds=(ref,reason)=>closePaymentFunds(ref,reason,'批改补费'),completeBatchFunds=(o,no)=>completePaymentFunds(o,no,'批改补费');
function initialPayment(orderNo){return state.tx.find(t=>t.ref===orderNo&&t.biz==='投保支付'&&t.status==='success')}
function refundableCents(sourceNo){const t=state.tx.find(x=>x.no===sourceNo&&x.kind==='支付'&&x.status==='success');if(!t)return 0;return Math.max(0,Math.round(t.amount*100)-state.tx.filter(x=>x.kind==='退款'&&x.sourceTx===sourceNo&&['processing','success','failed'].includes(x.status)).reduce((n,x)=>n+Math.round(x.amount*100),0))}
function postRefunds(ref,biz,splits,operator){
 const s=state,prior=s.tx.filter(t=>t.ref===ref&&t.kind==='退款'&&t.biz===biz);if(prior.length)return prior;
 const grouped=new Map();for(const split of splits){if(split.cents>0)grouped.set(split.sourceTx,(grouped.get(split.sourceTx)||0)+split.cents)}
 if([...grouped].some(([source,cents])=>refundableCents(source)<cents))return null;
 let seq=s.seq,stamp=time();const rows=[...grouped].map(([sourceTx,cents])=>{const src=s.tx.find(t=>t.no===sourceTx);return {no:newNo('JY',++seq),ref,kind:'退款',biz,channel:src.channel,amount:cents/100,status:'processing',created:stamp,completed:null,operator,sourceTx,attempts:0}});
 save({...s,seq,tx:[...rows,...s.tx]});return rows;
}
// A failed response is retried up to three times after the initial attempt. A failed refund keeps its original reserved amount.
function reportRefundFailure(no,reason){const s=state,r=s.tx.find(t=>t.no===no&&t.kind==='退款'&&t.status==='processing');if(!r)return {retry:false};
 const log=[...(r.attemptLog||[]),{time:time(),reason}];const retry=log.length<=3,next={...r,attemptLog:log,attempts:Math.min(3,log.length),status:retry?'processing':'failed',completed:retry?null:time(),reason:retry?'':reason};save({...s,tx:s.tx.map(t=>t.no===no?next:t)});return {retry,row:next};}
function seedRefundFailure(no,reason){for(let i=0;i<4;i++)reportRefundFailure(no,reason);}
function completeRefund(no,reason,manual=false){
 const s=state,r=s.tx.find(t=>t.no===no&&t.kind==='退款'&&(t.status==='processing'||manual&&t.status==='failed'));if(!r)return null;
 if(reason)return reportRefundFailure(no,reason).row||null;
 let seq=s.seq,balance=s.balance,ledger=s.ledger,ln=null,stamp=time();
 if(r.channel==='账户余额'){const before=balance;balance=Math.round((balance+r.amount)*100)/100;ln=newNo('MX',++seq);ledger=[{no:ln,biz:r.biz,delta:r.amount,before,after:balance,ref:r.ref,tx:r.no,operator:r.operator,time:stamp,remark:''},...ledger]}
 const success={...r,status:'success',attempts:r.attempts||0,completed:stamp,ledgerNo:ln,reason:'',resolvedFromFailure:manual&&r.status==='failed'?r.reason:r.resolvedFromFailure};save({...s,seq,balance,ledger,tx:s.tx.map(t=>t.no===no?success:t)});return success;
}
Object.assign(D,{Finance,FundRecordDialog,FinancePayment:Payment,useFinance,available,financeState:()=>state,financeTime:time,orderAttempt,closeOrderFunds,completeOrderFunds,ensureOrderFunds,copyText:copy,batchAttempt,closeBatchFunds,completeBatchFunds,initialPayment,refundableCents,postRefunds,completeRefund,reportRefundFailure,seedRefundFailure,resolveRefund:no=>completeRefund(no,undefined,true)});
})();
