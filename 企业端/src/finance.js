(()=>{
const h=React.createElement,{useState,useEffect,useMemo}=React, D=LHB;
const {Button,Input,InputNumber,Select,DatePicker,Table,Tabs,Modal,Radio,Tag,Space,Tooltip,Descriptions,Result,QRCode,Alert,Popconfirm,Divider,Empty,Form}=antd;
const STORE='lhb-enterprise-finance-order-review-v2',FROZEN=[];
const time=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date()),fmt=n=>Number(n||0).toFixed(2),now=()=>Date.now();
const statuses={processing:'处理中',success:'成功',failed:'失败'};
const category=['在线充值','人工充值','人工扣减','投保支付','批改补费','批改退费','注销退款','退保退款'];
const paymentChannels=['账户余额','微信支付','支付宝'];
function seed(){
 let ledger=[],tx=[],balance=0;
 const entries=[
 ['2026-12-18 09:20:34','在线充值','微信支付',10000,null,'管理员',''],
 ['2026-12-19 14:32:16','人工充值','人工调整',5000,null,'平台运营','线下转账充值'],
 ['2026-12-22 10:05:48','投保支付','账户余额',-640,'TB202612220018','管理员',''],
 ['2026-12-25 11:12:44','人工扣减','人工调整',-320,null,'平台运营','线下资金调整'],
 ['2026-12-28 09:18:28','在线充值','支付宝',1000,null,'张敏',''],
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
 ['2026-12-27 16:03:37','在线充值','微信支付',500,null,'failed','支付未能完成，请重新充值。'],
 ['2026-12-28 08:35:18','在线充值','支付宝',1000,null,'closed','支付超时，交易已关闭。'],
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
 tx.push({no:'JY202612280030',ref:null,kind:'充值',biz:'在线充值',channel:'微信支付',amount:2000,status:'pending',created:time(),completed:null,operator:'管理员',expires:now()+15*60*1000});
 return {balance,ledger,tx,seq:51,frozen:FROZEN.map(x=>({...x}))};
}
let state;
try{const saved=sessionStorage.getItem(STORE);state=saved?JSON.parse(saved):seed();if(!state.tx||!state.ledger)state=seed()}catch{state=seed()}
// Old prototype sessions may contain obsolete recharge/adjustment references.
const noBusinessRef=r=>['在线充值','人工充值','人工扣减'].includes(r.biz);
const clearUnusedRef=r=>noBusinessRef(r)&&r.ref!=null?{...r,ref:null}:r;
state={...state,ledger:state.ledger.map(clearUnusedRef),tx:state.tx.map(clearUnusedRef)};
try{sessionStorage.setItem(STORE,JSON.stringify(state))}catch{}
const listeners=new Set();
function save(next){state=next;try{sessionStorage.setItem(STORE,JSON.stringify(state))}catch{}listeners.forEach(fn=>fn(state))}
function useFinance(){const [s,setS]=useState(state);useEffect(()=>{listeners.add(setS);return()=>listeners.delete(setS)},[]);return s}
function available(s){return s.balance-(s.frozen||[]).reduce((a,r)=>a+r.amount,0)}
function newNo(prefix,seq){return prefix+time().slice(0,10).replaceAll('-','')+String(seq).padStart(4,'0')}
function makeRecharge(amount,channel){
 const s=state,seq=s.seq+1,stamp=time(),no=newNo('JY',seq),ref=null;
 const row={no,ref,kind:'充值',biz:'在线充值',channel,amount:Number(amount),status:'pending',created:stamp,completed:null,operator:'管理员',expires:now()+15*60*1000};
 save({...s,seq,tx:[row,...s.tx]});return no;
}
function closeTx(no,reason='用户取消支付'){const r=state.tx.find(t=>t.no===no);if(!r||r.status!=='pending')return;if(r.biz==='投保支付'&&D.cancelOrder){D.cancelOrder(r.ref,reason);return}if(r.biz==='批改补费'&&D.cancelEndorsement){D.cancelEndorsement(r.ref,reason);return}save({...state,tx:state.tx.map(t=>t.no===no?{...t,status:'closed',completed:time(),reason}:t)})}
function expireTx(){D.expireEndorsements?.();const expired=state.tx.some(r=>r.biz!=='投保支付'&&r.biz!=='批改补费'&&r.status==='pending'&&r.expires&&r.expires<=now());if(expired){save({...state,tx:state.tx.map(t=>t.biz!=='投保支付'&&t.biz!=='批改补费'&&t.status==='pending'&&t.expires&&t.expires<=now()?{...t,status:'closed',completed:time(),reason:'支付超时，交易已关闭。'}:t)})}}
setInterval(expireTx,1000);
function completeRecharge(no){const r=state.tx.find(t=>t.no===no);if(!r||r.biz!=='在线充值'||r.status!=='pending'||r.expires<=now()){expireTx();return}const before=state.balance,after=Math.round((before+r.amount)*100)/100,seq=state.seq+1,ln=newNo('MX',seq),stamp=time();const row={no:ln,biz:'在线充值',delta:r.amount,before,after,ref:null,tx:r.no,operator:r.operator,time:stamp,remark:''};save({...state,balance:after,seq,ledger:[row,...state.ledger],tx:state.tx.map(t=>t.no===no?{...t,status:'success',completed:stamp,ledgerNo:ln}:t)})}
function statusTag(r){return statuses[r.status]?h(Tag,{color:{processing:'processing',success:'success',failed:'error'}[r.status],className:'finance-status'},statuses[r.status]):'—'}
function link(text,fn,field){return h(Button,{type:'link',className:'finance-link',onClick:fn,title:field||text},text)}
function money(value,sign=false){return h('span',{className:'finance-amount '+(sign?'tx-signed-amount':'')},(sign&&value>0?'+':'')+fmt(value))}
function copy(text){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>antd.message.success('复制成功')).catch(()=>fallbackCopy(text))}else fallbackCopy(text)}
function fallbackCopy(text){const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();antd.message[ok?'success':'error'](ok?'复制成功':'复制失败')}
function goPayment(no){expireTx();const r=state.tx.find(t=>t.no===no);if(r?.status==='pending'){if(r.biz==='投保支付')D.navigate('order-payment',{no:r.ref});else if(r.biz==='批改补费')D.navigate('endorsement-payment',{no:r.ref});else D.navigate('finance-payment',{no})}else antd.message.warning('该交易已结束')}
function datetime(v){if(!v)return '—';return h('span',{className:'finance-datetime'},v.slice(0,10),h('br'),v.slice(11))}
const TIMESTAMP_FORMAT='YYYY-MM-DD HH:mm';
function timestampRangeProps(label){const day=dayjs().startOf('day');return {placeholder:[label,label],format:TIMESTAMP_FORMAT,showTime:{format:'HH:mm',showSecond:false,defaultOpenValue:[day,day.hour(23).minute(59)]},needConfirm:true}}
function withinDateRange(value,range){if(!range?.[0]&&!range?.[1])return true;const d=dayjs(value);return !!value&&d.isValid()&&(!range[0]||!d.isBefore(range[0],'day'))&&(!range[1]||!d.isAfter(range[1],'day'))}
function withinTimestampRange(value,range){if(!range?.[0]&&!range?.[1])return true;const stamp=dayjs(value);if(!value||!stamp.isValid())return false;return (!range[0]||!stamp.isBefore(dayjs(range[0]).startOf('minute')))&&(!range[1]||!stamp.isAfter(dayjs(range[1]).endOf('minute')))}

function Recharge({open,onClose,s}){const [chosen,setChosen]=useState(null),[custom,setCustom]=useState(null),[channel,setChannel]=useState('微信支付');useEffect(()=>{if(open){setChosen(null);setCustom(null);setChannel('微信支付')}},[open]);const amount=chosen==='custom'?custom:chosen,valid=Number.isFinite(Number(amount))&&amount!==null&&Number(amount)>=200&&Number(amount)<=50000&&Math.abs(Number(amount)*100-Math.round(Number(amount)*100))<.0001;const err=chosen==='custom'&&custom!==null&&!valid;
 const pending=(s?.tx||[]).filter(t=>t.biz==='在线充值'&&t.status==='pending'&&(!t.expires||t.expires>now())).sort((a,b)=>b.created.localeCompare(a.created)||b.no.localeCompare(a.no))[0];
 function submit(){if(!valid)return;const existing=state.tx.find(t=>t.biz==='在线充值'&&t.status==='pending'&&(!t.expires||t.expires>now()));const no=existing?.no||makeRecharge(Number(amount),channel);onClose();goPayment(no)}
 if(open&&pending)return h(Modal,{title:'账户充值',open,onCancel:onClose,width:510,centered:true,maskClosable:false,footer:h(Space,null,h(Popconfirm,{title:'确定取消这笔充值？',description:'取消后可重新选择充值金额和支付方式。',okText:'确定取消',cancelText:'暂不取消',onConfirm:()=>closeTx(pending.no)},h(Button,null,'取消充值')),h(Button,{type:'primary',onClick:()=>{onClose();goPayment(pending.no)}},'继续支付'))},
  h(Alert,{type:'info',showIcon:true,message:'你有一笔尚未完成的充值',style:{marginBottom:18}}),
  h(Descriptions,{column:1,size:'small',items:[{key:'amount',label:'充值金额（元）',children:fmt(pending.amount)},{key:'channel',label:'支付方式',children:pending.channel},{key:'time',label:'创建时间',children:pending.created}]}));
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
function FreezeModal({open,onClose,s,onBusiness}){
 const rows=s.frozen||[],total=rows.reduce((a,r)=>a+r.amount,0);
 return h(Modal,{title:'冻结明细',open,onCancel:onClose,footer:null,width:820,centered:true,className:'freeze-detail-modal'},
 h('div',{className:'freeze-summary'},h('span',null,'冻结金额（元）'),h('strong',null,fmt(total))),
 h(Table,{rowKey:'no',size:'small',pagination:false,dataSource:rows,className:'finance-table freeze-table',locale:{emptyText:h(Empty,{image:Empty.PRESENTED_IMAGE_SIMPLE,description:'暂无冻结记录'})},scroll:{x:700},columns:[{title:'关联业务单号',dataIndex:'no',width:178,render:(v,r)=>businessNumber(v,onBusiness)},{title:'业务类型',dataIndex:'type',width:108},{title:'冻结金额（元）',dataIndex:'amount',width:115,render:v=>money(v)},{title:'操作用户',dataIndex:'operator',width:95},{title:'冻结时间',dataIndex:'time',width:165,render:v=>h('span',{className:'finance-code'},v)}]})
 );
}
function Summary({s,onRecharge,onFrozen}){return h('section',{className:'finance-overview'},
 h('div',{className:'finance-overview-top'},h('div',{className:'finance-corp'},h('span',{className:'finance-corp-icon'}, D.icon('shield',19)),h('strong',null,'未来旅行社')),h(Button,{type:'primary',onClick:onRecharge},'充值')),
 h('div',{className:'finance-overview-grid'},h('div',{className:'fund-metric primary'},h('span',null,'可用余额（元）'),h('strong',null,fmt(available(s)))),h('div',{className:'fund-metric'},h('span',null,'账户余额（元）'),h('strong',null,fmt(s.balance))),h('div',{className:'fund-metric'},h('span',null,'冻结金额（元） ',h(Tooltip,{title:'使用账户余额支付时，尚未完成扣款而暂时占用的金额。支付取消、超时或改用其他支付方式后，将解除冻结。'},h('span',{className:'fund-info'},'ⓘ'))),h('div',{className:'frozen-value'},h('strong',null,fmt((s.frozen||[]).reduce((a,r)=>a+r.amount,0))),link('查看明细',onFrozen)))));
}
const isManual=r=>r.biz==='人工充值'||r.biz==='人工扣减';
const visibleTx=r=>!isManual(r)&&Object.prototype.hasOwnProperty.call(statuses,r.status);
function txAmount(r){return money(Math.abs(r.amount))}
function businessNumber(ref,onBusiness){
 if(!ref)return '—';
 const kind=ref.startsWith('TB')&&D.findOrder?.(ref)?'order':ref.startsWith('BG')&&D.findEndorsement?.(ref)?'endorsement':null;
 return h(D.CopyNumber,{value:ref,label:'关联业务单号',onOpen:kind&&onBusiness?()=>onBusiness(ref,kind):undefined});
}
function refNode(r,onBusiness){return noBusinessRef(r)?'—':businessNumber(r.ref,onBusiness)}
function fundNumber(ref,record,onRelation,label='交易单号'){return h(D.CopyNumber,{value:ref,label,onOpen:record&&onRelation?()=>onRelation(record):undefined})}
function BusinessDetail({business,onClose}){
 if(!business)return null;
 return business.kind==='order'?h(D.OrderDetail,{params:{no:business.ref},onClose}):h(D.EndorsementDetail,{no:business.ref,onClose});
}
function Detail({record,onClose,s,onRelation,onBusiness}){
 if(!record)return null;const r=record,ledger=r.delta!==undefined,manual=isManual(r),related=ledger?(manual?null:s.tx.find(t=>t.no===r.tx)):s.ledger.find(t=>t.no===r.ledgerNo),orig=!ledger&&r.kind==='退款'?s.tx.find(t=>t.no===r.sourceTx):null;
 const fields=ledger?[
 ['明细单号',h(D.CopyNumber,{value:r.no,label:ledger?'明细单号':'交易单号'})],['变动类型',r.biz],['关联业务单号',refNode(r,onBusiness)],...(!manual?[['关联交易单号',fundNumber(r.tx,related,onRelation)]]:[]),['操作用户',r.operator||'—'],['操作时间',r.time],['备注',r.remark||'—',2]]:
 [['交易单号',h(D.CopyNumber,{value:r.no,label:ledger?'明细单号':'交易单号'})],['交易类型',r.biz],['交易方式',r.channel||'—'],['关联业务单号',refNode(r,onBusiness)],...(r.kind==='退款'?[['原支付交易单号',fundNumber(r.sourceTx,orig,onRelation,'原支付交易单号')]]:[]),...(r.channel==='账户余额'&&r.status==='success'||r.biz==='在线充值'&&r.status==='success'?[['账户变动明细',fundNumber(r.ledgerNo,related,onRelation,'明细单号')]]:[]),['操作用户',r.operator||'—'],['创建时间',r.created],['完成时间',r.completed||'—'],...(r.remark?[['备注',r.remark,2]]:[])];
 const title=ledger?'账户变动详情':'资金交易详情';
 const metric=(label,value,primary=false)=>h('div',{className:'fund-summary-cell'+(primary?' primary':'')},h('span',{className:'fund-detail-caption'},label),h('strong',{className:'fund-detail-amount'},value));
 const refundFailure=!ledger&&r.status==='failed'&&r.kind==='退款';
 const reasonLabel=r.status==='failed'?(refundFailure?'退款失败原因':'失败原因'):'处理说明';
 const reasonText=r.reason|| (refundFailure?'退款未到账，请联系平台客服。':'');
 const help=refundFailure&&!/联系.{0,4}客服|客服处理/.test(reasonText)?'如需协助，请联系平台客服。':'';
 return h(Modal,{title,open:true,width:680,onCancel:onClose,centered:true,className:'fund-detail-modal',footer:null},
 h('div',{className:'fund-detail-head'},ledger?h('div',{className:'fund-detail-summary ledger-summary'},metric('变动前余额（元）',money(r.before)),metric('变动金额（元）',money(r.delta,true),true),metric('变动后余额（元）',money(r.after))):h('div',{className:'fund-detail-summary tx-summary'},metric('交易金额（元）',txAmount(r),true),h('div',{className:'fund-summary-state'},h('span',{className:'fund-detail-caption'},'交易状态'),statusTag(r))),
 !ledger&&reasonText&&h('div',{className:'fund-detail-reason'},h('span',{className:'fund-detail-reason-label'},reasonLabel),h('div',{className:'fund-detail-reason-text'},reasonText,help&&h('span',{className:'fund-detail-support'},help)))),
 h(Descriptions,{column:2,bordered:false,size:'small',items:fields.map(([label,children,span],i)=>({key:i,label,children,span:span||1}))}));
}
function FundRecordDialog({no,onClose,onBusiness}){
 const s=useFinance(),[trail,setTrail]=useState([no]),[business,setBusiness]=useState(null),current=trail[trail.length-1],record=s.tx.find(r=>r.no===current&&visibleTx(r))||s.ledger.find(r=>r.no===current);
 const close=()=>trail.length>1?setTrail(t=>t.slice(0,-1)):onClose();
 const openBusiness=(ref,kind)=>{if(onBusiness?.(ref,kind)===true)return;setBusiness({ref,kind})};
 return h(React.Fragment,null,record?h(Detail,{record,onClose:close,s,onRelation:r=>setTrail(t=>t.includes(r.no)?t.slice(0,t.indexOf(r.no)+1):[...t,r.no]),onBusiness:openBusiness}):h(Modal,{title:'资金交易详情',open:true,centered:true,footer:null,onCancel:onClose},h(Result,{status:'warning',title:'交易记录不存在'})),
 h(BusinessDetail,{business,onClose:()=>setBusiness(null)}));
}
function Filters({type,value,setValue,setApplied,onReset}){
 const select=(key,placeholder,opts,width)=>h(Select,{mode:'multiple',showSearch:true,allowClear:true,maxTagCount:'responsive',placeholder,value:value[key]||[],style:{width},options:opts.map(v=>typeof v==='string'?{value:v,label:v}:v),onChange:v=>setValue(o=>({...o,[key]:v}))});
 return h('div',{className:'finance-filters'},
 h(Input,{allowClear:true,placeholder:type==='ledger'?'明细单号/关联业务单号':'交易单号/关联业务单号',value:value.q||'',onChange:e=>setValue(o=>({...o,q:e.target.value})),onPressEnter:()=>setApplied({...value}),style:{width:240}}),
 select('biz',type==='ledger'?'变动类型':'交易类型',type==='ledger'?category:category.filter(x=>!['人工充值','人工扣减'].includes(x)),145),
 type==='tx'&&select('channel','交易方式',paymentChannels,124),
 type==='tx'&&select('status','交易状态',Object.entries(statuses).map(([value,label])=>({value,label})),122),
 select('operator','操作用户',D.accountNames,132),
 h(DatePicker.RangePicker,{placeholder:type==='ledger'?['操作日期','操作日期']:['创建日期','创建日期'],format:'YYYY-MM-DD',value:value.date||null,onChange:v=>setValue(o=>({...o,date:v})),style:{width:252}}),
 h(Button,{type:'primary',onClick:()=>setApplied({...value})},'查询'),h(Button,{onClick:onReset},'重置'))
}
function RecordTable({type,s,onDetail,onBusiness,initialStatus}){
 const filters=()=>type==='tx'&&Object.prototype.hasOwnProperty.call(statuses,initialStatus)?{status:[initialStatus]}:{};const [draft,setDraft]=useState(filters),[applied,setApplied]=useState(filters),[page,setPage]=useState(1),[size,setSize]=useState(20);
 const rows=useMemo(()=>{
  const src=type==='ledger'?s.ledger:s.tx.filter(visibleTx),q=(applied.q||'').trim().toLowerCase(),match=(a,v)=>!a?.length||a.includes(v);
  const filtered=src.filter(r=>(!q||[r.no,r.ref].some(v=>String(v||'').toLowerCase().includes(q)))&&match(applied.operator,r.operator)&&match(applied.biz,r.biz)&&match(applied.channel,r.channel)&&match(applied.status,r.status)&&withinDateRange(type==='ledger'?r.time:r.created,applied.date));
  if(type==='ledger')return filtered.sort((a,b)=>b.time.localeCompare(a.time)||b.no.localeCompare(a.no));
  // The opening fixtures form a compact demonstration set; newly generated transactions go first.
  const sampleRank=r=>{if(Number(r.no.slice(-4))>55)return -1;if(r.no==='JY202612220003')return 1;if(r.no==='JY202612280007')return 2;if(r.no==='JY202612240005')return 3;if(r.no==='JY202612270026')return 4;if(r.no==='JY202612260025')return 5;if(r.no==='JY202612280028')return 6;if(r.status==='failed')return 8;return 10};
  return filtered.sort((a,b)=>sampleRank(a)-sampleRank(b)||b.created.localeCompare(a.created)||b.no.localeCompare(a.no))
 },[s,applied,type]);
 useEffect(()=>setPage(1),[applied]);
 const col=(title,dataIndex,width,extra={})=>({title,dataIndex,width,...extra});
 const columns=type==='ledger'?[col('明细单号','no',172,{render:(v,r)=>fundNumber(v,r,onDetail,'明细单号')}),col('变动类型','biz',104),col('变动金额（元）','delta',116,{render:v=>money(v,true)}),col('变动前余额（元）','before',128,{render:v=>money(v)}),col('变动后余额（元）','after',128,{render:v=>money(v)}),col('关联业务单号','ref',172,{render:(v,r)=>refNode(r,onBusiness)}),col('操作用户','operator',90,{render:v=>v||'—'}),col('操作时间','time',145,{render:v=>h('span',{className:'finance-code'},v)}),col('备注','remark',132,{render:v=>v?h(Tooltip,{title:v},h('span',{className:'finance-ellipsis'},v)):'—'})]:[
 col('交易单号','no',172,{render:(v,r)=>fundNumber(v,r,onDetail)}),
 col('交易类型','biz',112),
 col('交易金额（元）','amount',126,{render:(_,r)=>txAmount(r)}),
 col('交易方式','channel',100,{render:v=>v||'—'}),
 col('关联业务单号','ref',172,{render:(v,r)=>refNode(r,onBusiness)}),
 col('交易状态','status',96,{render:(_,r)=>statusTag(r)}),
 col('操作用户','operator',84,{render:v=>v||'—'}),
 col('创建时间','created',110,{render:datetime}),
 col('完成时间','completed',110,{render:datetime})];
 return h(React.Fragment,null,h(Filters,{type,value:draft,setValue:setDraft,setApplied,onReset:()=>{setDraft({});setApplied({})}}),h(Table,{rowKey:'no',className:'finance-table',size:'small',columns,dataSource:rows,scroll:{x:type==='ledger'?1158:1082},pagination:{current:page,pageSize:size,total:rows.length,showSizeChanger:true,locale:{items_per_page:'条/页',jump_to:'跳至',page:'页',prev_page:'上一页',next_page:'下一页'},pageSizeOptions:[10,20,50,100],showTotal:t=>'共 '+t+' 条',onChange:(p,n)=>{setPage(p);setSize(n)}},locale:{emptyText:h(Empty,{image:Empty.PRESENTED_IMAGE_SIMPLE,description:'暂无记录'})}}));
}
function Finance({params={}}){const s=useFinance(),[tab,setTab]=useState(params.tab==='tx'?'tx':'ledger'),[recharge,setRecharge]=useState(false),[frozen,setFrozen]=useState(false),[detail,setDetail]=useState(()=>params.no?s.tx.find(r=>r.no===params.no&&visibleTx(r))||s.ledger.find(r=>r.no===params.no)||null:null);
 useEffect(()=>{setTab(params.tab==='tx'?'tx':'ledger');setDetail(params.no?state.tx.find(r=>r.no===params.no&&visibleTx(r))||state.ledger.find(r=>r.no===params.no)||null:null)},[params.tab,params.no]);
 useEffect(()=>{expireTx();const id=setInterval(expireTx,1000);return()=>clearInterval(id)},[]);
 const [business,setBusiness]=useState(null);const openBusiness=(ref,kind)=>setBusiness({ref,kind});
 return h('main',{className:'finance-page'},h('h1',{className:'finance-title'},'财务中心'),h(Summary,{s,onRecharge:()=>setRecharge(true),onFrozen:()=>setFrozen(true)}),h('section',{className:'finance-records'},h(Tabs,{activeKey:tab,onChange:k=>{setTab(k);D.navigate('finance',k==='tx'?{tab:'tx'}:{})},items:[{key:'ledger',label:'账户变动明细'},{key:'tx',label:'资金交易记录'}]}),h(RecordTable,{key:tab+'-'+(params.status||''),type:tab,s,onDetail:setDetail,onBusiness:openBusiness,initialStatus:params.status})),h(Recharge,{open:recharge,onClose:()=>setRecharge(false),s}),h(FreezeModal,{open:frozen,onClose:()=>setFrozen(false),s,onBusiness:openBusiness}),detail&&h(FundRecordDialog,{key:detail.no,no:detail.no,onClose:()=>{setDetail(null);if(params.no)D.navigate('finance',tab==='tx'?{tab:'tx'}:{})}}),h(BusinessDetail,{business,onClose:()=>setBusiness(null)}));
}
function Payment({params}){const s=useFinance(),r=s.tx.find(x=>x.no===params.no),[tick,setTick]=useState(now()),[checking,setChecking]=useState(false);useEffect(()=>{expireTx();const id=setInterval(()=>{setTick(now());expireTx()},1000);return()=>clearInterval(id)},[params.no]);
 const back=()=>D.navigate('finance',{tab:'tx'});
 if(!r||r.biz!=='在线充值')return h('main',{className:'finance-page'},h('section',{className:'finance-pay-card'},h(Result,{status:'warning',title:'交易不存在',extra:h(Button,{type:'primary',onClick:back},'返回财务中心')})));
 const remaining=Math.max(0,Math.ceil(((r.expires||tick)-tick)/1000)),count=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
 function simulate(){if(checking||r.status!=='pending')return;setChecking(true);setTimeout(()=>{completeRecharge(r.no);setChecking(false)},950)}
 const summary=h(Descriptions,{column:2,size:'small',items:[{key:'1',label:'交易单号',children:h(D.CopyNumber,{value:r.no,label:'交易单号'})},{key:'2',label:'支付方式',children:r.channel},{key:'3',label:'创建时间',children:r.created}]});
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
// Retire only isolated, external-payment prototype data, never balance or linked user transactions.
function removeEndorsementDemoPayment(orderNo,recordNos){
 const refs=new Set([orderNo,...[].concat(recordNos)]),rows=state.tx.filter(t=>refs.has(t.ref)),ids=new Set(rows.map(t=>t.no));
 if((state.frozen||[]).some(x=>refs.has(x.no))||rows.some(t=>!['投保支付','批改补费','批改退费','注销退款','退保退款'].includes(t.biz)||!['支付宝','微信支付'].includes(t.channel)||t.ledgerNo||t.sourceTx&&!ids.has(t.sourceTx))||state.tx.some(t=>!ids.has(t.no)&&ids.has(t.sourceTx))||state.ledger.some(x=>ids.has(x.tx)||refs.has(x.ref)))return false;
 if(rows.length)save({...state,tx:state.tx.filter(t=>!ids.has(t.no))});return true;
}
// Align the two closure illustrations with the same payment-attempt prerequisite.
function ensureDemoClosedBatch(r){
 if(!r.seed||r.no!=='BG202612289001'||r.status!=='cancelled'||!r.reason?.includes('超时')||state.tx.some(t=>t.ref===r.no))return;
 const seq=state.seq+1,t={no:newNo('JY',seq),ref:r.no,biz:'批改补费',kind:'支付',channel:'支付宝',amount:r.delta,status:'closed',created:r.created,completed:r.completed,operator:r.operator,reason:r.reason};
 save({...state,seq,tx:[t,...state.tx]});
}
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
Object.assign(D,{txAmount,visibleFundTransaction:visibleTx,transactionStatusTag:statusTag,timestampRangeProps,withinTimestampRange,Finance,FundRecordDialog,FinancePayment:Payment,useFinance,available,financeState:()=>state,financeTime:time,orderAttempt,closeOrderFunds,completeOrderFunds,ensureOrderFunds,removeEndorsementDemoPayment,ensureDemoClosedBatch,copyText:copy,batchAttempt,closeBatchFunds,completeBatchFunds,initialPayment,refundableCents,postRefunds,completeRefund,reportRefundFailure,seedRefundFailure,resolveRefund:no=>completeRefund(no,undefined,true)});
})();
