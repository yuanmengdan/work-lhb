(()=>{
const D=LHB,h=React.createElement,{useState,useEffect,useMemo}=React,{Button,Input,Select,DatePicker,Table,Tag,Space,Tooltip,Descriptions,Result,Radio,Modal,Popconfirm,QRCode,Alert,Empty,Breadcrumb}=antd;
const STORE='lhb-enterprise-orders-order-review-v2',CHANNELS=['账户余额','微信支付','支付宝'],LABEL={pending:'待支付',complete:'交易完成',closed:'交易关闭',returned:'已批退'},COLORS={pending:'warning',complete:'success',closed:'default',returned:'volcano'};
const now=()=>Date.now(),stamp=D.financeTime,money=v=>Number(v||0).toFixed(2),dash=v=>v===null||v===undefined||v===''?'—':v;
const day=n=>dayjs(stamp().slice(0,10)).add(n,'day').format('YYYY-MM-DD'),product=o=>D.products.find(p=>String(p.id)===String(o.product)),productName=o=>o.productName||product(o)?.name||'—',planName=o=>o.planName||product(o)?.plans[o.plan]?.name||'—';
const samplePeople=(n,seed)=>Array.from({length:n},(_,i)=>{
 const names=['陈晓','王宇','李佳','赵敏','周文','刘洋','杨静','孙航','徐宁','何悦','黄珊','吴晨','胡明','朱琳','高翔','林雨','郑毅','谢妍','许诚','宋颖'];
 const birth=(1980+(i+seed)%24)+'-06-'+String(i%27+1).padStart(2,'0'),sex=i%2?'女':'男';
 return {id:'p'+seed+'-'+i,name:names[i%names.length]+(i>=names.length?String(Math.floor(i/names.length)+1):''),type:'身份证',number:D.rosterPeople.makeID(birth,(seed+i)%500+1,sex),sex,birth,phone:i%4===0?'1380000'+String(i+seed).padStart(4,'0'):''};
});
const seedApplicant=()=>({type:'company',value:{name:'成都远行旅行社有限公司',code:'91510100MA61A1234X',phone:'13800001234',email:'travel@example.com'},valid:true});
function seed(){
 const make=(no,productId,plan,count,amount,created,start,end,status,channel,more={})=>({no,product:productId,plan,productName:D.products.find(p=>p.id===productId)?.name,planName:D.products.find(p=>p.id===productId)?.plans[plan]?.name,count,amount,created,start,end,days:dayjs(end).diff(dayjs(start),'day')+1,period:(dayjs(end).diff(dayjs(start),'day')+1)+' 天',copies:1,departure:'成都',destination:productId===3?'香港、澳门':productId===7?'日本':'四川',note:'',status,channel:['complete','returned'].includes(status)?channel:null,attemptChannel:['pending','closed'].includes(status)?channel:null,companyName:D.products.find(p=>p.id===productId)?.company,operator:'管理员',applicant:seedApplicant(),insured:{mode:no==='TB202612280012'?'one':'many',rows:samplePeople(count,Number(no.slice(-4))).map((p,i)=>i===1?{...p,type:'护照',number:'G'+no.slice(-7)}:i===2?{...p,type:'其他',number:'OT'+no.slice(-7)}:p)},...more});
 const live=()=>now()+15*60*1000,created=stamp();
 return [
 make('TB202612280018',1,2,200,1600,created,day(1),day(3),'pending','微信支付',{expires:live(),note:'团号：20261229-01'}),
 make('TB202612220018',1,2,80,640,'2026-12-22 09:54:18','2026-12-23','2026-12-27','complete','账户余额',{paid:'2026-12-22 10:05:48',policies:[{no:'P202612220018',issued:'2026-12-22 10:05:50',status:'已到期'}],note:'九寨沟团队'}),
 make('TB202612280015',2,0,12,18,'2026-12-28 09:12:00','2026-12-29','2026-12-30','closed','支付宝',{closed:'2026-12-28 09:27:00',reason:'支付超时，交易已关闭。'}),
 make('TB202612210009',3,0,100,500,'2026-12-21 10:16:03','2026-12-22','2026-12-28','returned','支付宝',{paid:'2026-12-21 10:20:11',policies:[{no:'P202612210009',issued:'2026-12-21 10:20:13',status:'已退保'}],returned:'2026-12-26 13:30:03',returnReason:'整单退保'}),
 make('TB202612280020',4,2,50,26800,created,day(3),day(3+364),'pending',null,{expires:live(),operator:'张敏'}),
 make('TB202612280016',1,1,20,100,'2026-12-28 09:32:00','2026-12-30','2026-12-31','complete','支付宝',{paid:'2026-12-28 09:32:14',policies:[],operator:'李娜'}),
 make('TB202612280012',6,0,15,42,'2026-12-28 08:21:00','2026-12-29','2026-12-31','closed',null,{closed:'2026-12-28 08:24:08',reason:'用户主动取消订单。',applicant:{type:'person',value:{name:'张明',type:'护照',number:'G90001234',sex:'男',birth:'1990-06-18',phone:'13800003210',email:''},valid:true}}),
 make('TB202612270008',3,0,30,150,'2026-12-27 15:03:00','2026-12-29','2026-12-29','returned','支付宝',{paid:'2026-12-27 15:04:31',policies:[{no:'P202612270008',issued:'2026-12-27 15:04:34',status:'已注销'}],returned:'2026-12-28 09:00:00',returnReason:'整单注销'}),
 make('TB202612230011',5,0,100,380,'2026-12-23 12:48:56',day(1),day(2),'complete','微信支付',{paid:'2026-12-23 12:50:13',policies:[{no:'P202612230011',issued:'2026-12-23 12:50:16',status:'待生效'}]}),
 make('TB202612220021',7,0,50,600,'2026-12-22 13:08:22',day(-1),day(2),'complete','微信支付',{paid:'2026-12-22 13:12:32',policies:[{no:'P202612220021',issued:'2026-12-22 13:12:38',status:'保障中',attachmentAvailable:false}]}),
 make('TB202612280022',1,2,36,288,'2026-12-28 10:12:16',day(1),day(3),'complete','支付宝',{paid:'2026-12-28 10:13:01',operator:'张敏',policies:[{no:'P202612280022',issued:'2026-12-28 10:13:03',status:'待生效',change:{no:'BG202612280005',type:'批增',status:'处理中'}}]}),
 make('TB202612280023',2,0,2,6,'2026-12-28 10:35:18',day(1),day(2),'complete','微信支付',{paid:'2026-12-28 10:35:25',operator:'李娜',insured:{mode:'one',rows:samplePeople(2,23)},policies:[{no:'P202612280023',issued:'2026-12-28 10:35:27',status:'待生效',personalNos:{'p23-0':'P202612280023-001','p23-1':'P202612280023-002'},personalSeq:2}]}),
 make('TB202612280024',1,2,8,64,'2026-12-28 11:12:03',day(1),day(3),'complete','微信支付',{paid:'2026-12-28 11:12:12',operator:'张敏',policies:[{no:'P202612280024',issued:'2026-12-28 11:12:15',status:'待生效'}]}),
 make('TB202612280025',3,0,12,60,'2026-12-28 13:36:20',day(1),day(3),'complete','支付宝',{paid:'2026-12-28 13:36:31',operator:'李娜',policies:[{no:'P202612280025',issued:'2026-12-28 13:36:34',status:'待生效'}]}),
 make('TB202612280026',3,0,20,100,'2026-12-28 14:02:18',day(2),day(3),'complete','支付宝',{paid:'2026-12-28 14:02:42',operator:'张敏',policies:[{no:'P202612280026',issued:'2026-12-28 14:02:44',status:'待生效'}]}),
 make('TB202612280027',5,0,24,91.2,'2026-12-28 08:30:18',day(-1),day(3),'complete','微信支付',{paid:'2026-12-28 08:30:42',operator:'李娜',policies:[{no:'P202612280027',issued:'2026-12-28 08:30:44',status:'保障中'}]}),
 make('TB202612280028',7,0,16,192,'2026-12-28 08:35:18',day(-1),day(3),'complete','支付宝',{paid:'2026-12-28 08:35:42',operator:'张敏',policies:[{no:'P202612280028',issued:'2026-12-28 08:35:44',status:'保障中'}]}),
 make('TB202612280029',3,0,10,50,'2026-12-28 08:40:18',day(-1),day(3),'returned','微信支付',{paid:'2026-12-28 08:40:42',operator:'管理员',returned:'2026-12-29 10:18:44',returnReason:'整单退保',policies:[{no:'P202612280029',issued:'2026-12-28 08:40:44',status:'已退保'}]}),
 make('TB202612280030',3,0,20,100,'2026-12-28 08:45:18',day(-1),day(3),'returned','账户余额',{paid:'2026-12-28 08:45:42',operator:'管理员',returned:'2026-12-29 10:25:44',returnReason:'整单退保',policies:[{no:'P202612280030',issued:'2026-12-28 08:45:44',status:'已退保'}]})
 ];
}
let state;try{state=JSON.parse(sessionStorage.getItem(STORE)||'null');if(!Array.isArray(state?.rows))state={rows:seed(),seq:100}}catch{state={rows:seed(),seq:100}}
const listeners=new Set();function save(s){state=s;try{sessionStorage.setItem(STORE,JSON.stringify(s))}catch{}listeners.forEach(f=>f(s))}
const findOrder=no=>state.rows.find(o=>o.no===no);
function useOrders(){const [s,setS]=useState(state);useEffect(()=>{setS(state);listeners.add(setS);return()=>listeners.delete(setS)},[]);return s}
function update(no,patch){save({...state,rows:state.rows.map(o=>o.no===no?{...o,...patch}:o)})}
function createOrder(data){const seq=state.seq+1,p=D.products.find(p=>String(p.id)===String(data.product));const row={...data,no:'TB'+stamp().slice(0,10).replaceAll('-','')+String(seq).padStart(4,'0'),productName:p?.name,planName:p?.plans[data.plan]?.name,companyName:p?.company,count:data.insured.rows.length,created:stamp(),status:'pending',channel:null,operator:'管理员',expires:now()+15*60*1000};save({rows:[row,...state.rows],seq});return row}
// Additional linked orders used only to demonstrate endorsement states. Existing order rows are not replaced.
function appendEndorsementDemoOrder(o){if(findOrder(o.no))return findOrder(o.no);save({...state,rows:[...state.rows,o]});D.ensureOrderFunds([o]);return o}
function removeRetiredEndorsementDemoOrder(no,policyNo,recordNo){
 const o=findOrder(no);if(!o)return true;
 if(!o.endorsementDemo||o.policies?.length!==1||o.policies[0].no!==policyNo||![].concat(recordNo).includes(o.policies[0].change?.no))return false;
 if(!D.removeEndorsementDemoPayment(no,recordNo))return false;
 save({...state,rows:state.rows.filter(x=>x.no!==no)});return true;
}
function cancelOrder(no,reason='用户主动取消订单。'){const o=findOrder(no);if(!o||o.status!=='pending')return false;D.closeOrderFunds(no,reason);update(no,{status:'closed',channel:null,closed:stamp(),reason});return true}
function expireOrders(){state.rows.filter(o=>o.status==='pending'&&o.expires<=now()).forEach(o=>cancelOrder(o.no,'支付超时，交易已关闭。'))}
function rememberApplicant(a){if(!a?.remember||!a.valid)return;try{const data=D.applicantRules.load(),key=a.type,rows=data[key],v=a.value,identity=key==='company'?'code':'number';const existing=rows.find(r=>r[identity]===v[identity]);data[key]=existing?rows.map(r=>r.id===existing.id?{...v,id:r.id}:r):[{...v,id:'a'+now()},...rows];localStorage.setItem('lhb.enterprise.common-applicants.v1',JSON.stringify(data))}catch{}}
function issuePolicy(no){const o=findOrder(no);if(!o||o.status!=='complete'||o.policies?.length)return;const status=o.start>day(0)?'待生效':o.end<day(0)?'已到期':'保障中',base='P'+no.slice(2),individual=o.insured?.mode==='one',personalNos=individual?Object.fromEntries(o.insured.rows.map((p,i)=>[p.id,base+'-'+String(i+1).padStart(3,'0')])):undefined;update(no,{policies:[{no:base,issued:stamp(),status,personalNos,personalSeq:individual?o.count:0,attachmentAvailable:true}]})}
function payOrder(no,txNo){const o=findOrder(no);if(!o||o.status!=='pending')return false;const t=D.completeOrderFunds(o,txNo);if(!t){expireOrders();return false}update(no,{status:'complete',paid:t.completed,channel:t.channel,policies:[]});rememberApplicant(o.applicant);setTimeout(()=>issuePolicy(no),1800);return true}
function chooseChannel(no,channel){const o=findOrder(no);if(!o||o.status!=='pending')return null;return D.orderAttempt(o,channel)}
function initialFunds(){D.ensureOrderFunds(state.rows);expireOrders()}
save(state);initialFunds();state.rows.filter(o=>o.status==='complete'&&!o.policies?.length).forEach(o=>setTimeout(()=>issuePolicy(o.no),800));setInterval(expireOrders,1000);
const paidChannel=o=>['complete','returned'].includes(o.status)?o.channel:null,companyName=o=>o.companyName||product(o)?.company||'—';
const link=(label,fn)=>h(Button,{type:'link',className:'finance-link',onClick:fn},label);
const tag=o=>h(Tag,{color:COLORS[o.status],className:'order-status'},LABEL[o.status]);
const details=no=>D.navigate('order-detail',{no}),payment=no=>D.navigate('order-payment',{no}),list=()=>D.navigate('orders'),txLink=no=>D.navigate('finance',{tab:'tx',no});
function dateTime(v){if(!v)return '—';return h('span',{className:'finance-datetime'},v.slice(0,10),h('br'),v.slice(11))}
function duration(o){return h('div',{className:'order-duration'},h('div',null,o.start),h('div',null,'至 '+o.end))}
function countdown(expires,tick){const rest=Math.max(0,Math.ceil((expires-tick)/1000));return String(Math.floor(rest/60)).padStart(2,'0')+':'+String(rest%60).padStart(2,'0')}
function ConfirmCancel({o,after,small=false,asButton=false}){return h(Popconfirm,{title:'确定取消该订单？',description:'取消后订单将关闭，无法继续支付。',okText:'确定取消',cancelText:'暂不取消',onConfirm:()=>{if(cancelOrder(o.no)){antd.message.success('订单已取消');after?.()}}},h(Button,{type:small&&!asButton?'link':'default',size:asButton?'small':undefined,className:small&&!asButton?'finance-link order-cancel':asButton?'order-secondary-action':'',danger:false},'取消订单'))}
function Crumb({current}){return h(Breadcrumb,{className:'order-crumb',items:[{title:h('a',{href:'#/orders'},'投保订单')},{title:current}]})}
function CopyNumber({value,onOpen,label='编号'}){
 if(!value)return '—';
 return h('span',{className:'copy-number'},onOpen?link(value,onOpen):h('span',null,value),h(Tooltip,{title:'复制'+label},h(Button,{type:'text',className:'copy-number-button','aria-label':'复制'+label,icon:D.icon('copy',14),onClick:e=>{e.stopPropagation();D.copyText(value)}})))
}
const canRepeat=o=>o.status!=='pending';
function repeat(o){const p=product(o);if(!p||p.disabled||!p.plans[o.plan]){antd.message.warning('该产品或方案当前不可投保，请重新选择产品');return;}D.navigate('apply',{product:o.product,plan:o.plan,repeat:o.no})}
function OrderNote({o,tick}){
 if(o.status==='pending')return h('span',{className:'order-card-note'},'剩余 ',h('strong',{className:'order-countdown'},countdown(o.expires,tick)));
 return null
}
const closeReason=o=>o.reason?.includes('超时')?'支付超时':'主动取消';
function OrderState({o,tick}){
 const reason=o.status==='closed'?closeReason(o):o.status==='returned'?(o.returnReason?.includes('注销')?'已注销':'已退保'):null;
 return h('div',{className:'order-table-status'},reason?h(Tooltip,{title:reason},tag(o)):tag(o),h(OrderNote,{o,tick}));
}
function OrderActions({o}){
 return h('div',{className:'order-table-actions order-list-actions'},
  o.status==='pending'?h(React.Fragment,null,h(Button,{type:'primary',size:'small',onClick:()=>payment(o.no)},'继续支付'),h(ConfirmCancel,{o,small:true,asButton:true})):h(Button,{size:'small',className:'order-secondary-action order-repeat-action',onClick:()=>repeat(o)},'再次投保'))
}
function Orders({params={},route}){
 const {rows}=useOrders(),[draft,setDraft]=useState(()=>params.status?{status:params.status}:{}),[applied,setApplied]=useState(()=>params.status?{status:params.status}:{}),[page,setPage]=useState(1),[size,setSize]=useState(20),[tick,setTick]=useState(now());useEffect(()=>{const id=setInterval(()=>setTick(now()),1000);return()=>clearInterval(id)},[]);
 useEffect(()=>{if(route==='orders'&&params.status){setDraft({status:params.status});setApplied({status:params.status});setPage(1)}},[params.status,route]);
 const set=(k,v)=>setDraft(d=>({...d,[k]:v})),query=()=>{setApplied({...draft});setPage(1)},clear=()=>{setDraft({});setApplied({});setPage(1)};
 const filtered=useMemo(()=>rows.filter(o=>(!applied.q||[o.no,productName(o),o.note].some(v=>String(v??'').toLowerCase().includes(applied.q.trim().toLowerCase())))&&(!applied.status||o.status===applied.status)&&(!applied.channel||paidChannel(o)===applied.channel)&&(!applied.operator?.length||applied.operator.includes(o.operator))&&D.withinTimestampRange(o.created,applied.date)),[rows,applied]);
 const counts=Object.fromEntries(Object.keys(LABEL).map(k=>[k,rows.filter(x=>x.status===k).length]));
 const cols=[
 {title:'订单编号',dataIndex:'no',width:165,render:(v)=>h(CopyNumber,{value:v,label:'订单编号',onOpen:()=>details(v)})},
 {title:'保险产品/方案',key:'product',width:200,render:(_,o)=>h('div',{className:'order-product-cell'},h('div',{className:'order-product-name'},h(ClipText,{value:productName(o)})),h('div',{className:'order-secondary'},h(ClipText,{value:planName(o)+(companyName(o)!=='—'?' · '+companyName(o):'')})))},
 {title:'保障期限',key:'duration',width:112,render:(_,o)=>duration(o)},
 {title:'被保人数',dataIndex:'count',width:71,render:v=>v+' 人'},
 {title:'订单金额（元）',dataIndex:'amount',width:110,render:v=>h('span',{className:'finance-amount'},money(v))},
 {title:'支付方式',key:'channel',width:82,render:(_,o)=>dash(paidChannel(o))},
 {title:'订单状态',key:'status',width:116,render:(_,o)=>h(OrderState,{o,tick})},
 {title:'下单时间',dataIndex:'created',width:100,render:dateTime},
 {title:'操作用户',dataIndex:'operator',width:80,render:v=>h(ClipText,{value:v})},
 {title:'操作',key:'actions',width:180,render:(_,o)=>h(OrderActions,{o})}
 ];
 return h('main',{className:'finance-page order-page shop-orders initial-order-page'},h('h1',{className:'finance-title'},'投保订单'),
 h('section',{className:'order-filter-panel'},
 h('div',{className:'order-status-filters shop-status-filters'},[['','全部',rows.length],...Object.entries(LABEL).map(([k,v])=>[k,v,counts[k]||0])].map(([k,v,n])=>h(Button,{key:k,type:'text',className:(applied.status||'')===k?'active':'',onClick:()=>{setDraft(d=>({...d,status:k||undefined}));setApplied(d=>({...d,status:k||undefined}));setPage(1)}},v,h('span',{className:'order-status-count'},n)))),
 h('div',{className:'finance-filters order-filters'},h(Input,{value:draft.q||'',allowClear:true,placeholder:'订单编号/产品名称/备注',onChange:e=>set('q',e.target.value),onPressEnter:query,style:{width:260}}),h(Select,{allowClear:true,placeholder:'支付方式',value:draft.channel,style:{width:130},options:CHANNELS.map(v=>({value:v,label:v})),onChange:v=>set('channel',v)}),h(Select,{mode:'multiple',showSearch:true,allowClear:true,maxTagCount:'responsive',placeholder:'操作用户',value:draft.operator||[],style:{width:146},options:D.accountNames.map(v=>({value:v,label:v})),onChange:v=>set('operator',v)}),h(DatePicker.RangePicker,{...D.timestampRangeProps('下单日期'),value:draft.date||null,onChange:v=>set('date',v),style:{width:336}}),h(Button,{type:'primary',onClick:query},'查询'),h(Button,{onClick:clear},'重置'))),
 h('section',{className:'finance-records order-records'},h(Table,{className:'finance-table order-table',rowKey:'no',size:'small',dataSource:filtered,columns:cols,scroll:{x:1199},locale:{emptyText:'暂无符合条件的订单'},pagination:{current:page,pageSize:size,total:filtered.length,showSizeChanger:true,pageSizeOptions:[10,20,50],locale:{items_per_page:'条/页',prev_page:'上一页',next_page:'下一页'},showTotal:t=>'共 '+t+' 条',onChange:(p,n)=>{setPage(p);setSize(n)}}})),
 route==='order-detail'&&h(OrderDetail,{key:params.no,params}))

}
const Section=({title,children,extra})=>h('section',{className:'order-section'},h('div',{className:'order-section-title'},h('h2',null,title),extra),children);
const desc=(fields,column=3)=>h(antd.Row,{className:'order-descriptions-grid',gutter:[16,0]},fields.map(([label,value,span],i)=>h(antd.Col,{key:i,span:24/column*(span||1)},h(Descriptions,{className:'order-descriptions',column:1,size:'small',items:[{key:i,label,children:dash(value)}]}))));
function ApplicantSection({order:o,compact=false}){
 const a=o.applicant?.value||{},company=o.applicant?.type==='company';
 const fields=company?[['企业名称',a.name],['统一社会信用代码',a.code],['手机号码',a.phone],['电子邮箱',a.email]]:[['姓名',a.name],['证件类型',a.type],['证件号码',a.number],['性别',a.sex],['出生日期',a.birth],['手机号码',a.phone],['电子邮箱',a.email]];
 return h(Section,{title:'投保人信息'},h('div',{className:'applicant-detail-fields'},compact?h(CompactGrid,{fields}):desc(fields,company?2:3)))
}
// Dedicated order-detail layout; the shared descriptions of other modules are unchanged.
function ClipText({value}){
 const v=String(dash(value)),ref=React.useRef(null),[overflow,setOverflow]=useState(false);
 React.useLayoutEffect(()=>{const el=ref.current;if(!el)return;const measure=()=>setOverflow(el.scrollWidth>el.clientWidth+1);measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect()},[v]);
 return h(Tooltip,{title:overflow?v:null,mouseEnterDelay:.15,placement:'top'},h('span',{ref,className:'order-clip-text'},v))
}
function CompactGrid({fields,popover=false}){
 return h('div',{className:popover?'order-applicant-grid':'order-detail-grid'},...fields.map(([label,value],i)=>h('div',{className:'order-detail-field',key:i},h('span',{className:'order-field-label'},label),h('div',{className:'order-field-value'},React.isValidElement(value)?value:h(ClipText,{value})))))
}
function ApplicantPopover({o}){
 const a=o.applicant?.value||{},company=o.applicant?.type==='company';
 const fields=company?[['企业名称',a.name],['统一社会信用代码',a.code],['手机号码',a.phone],['电子邮箱',a.email]]:[['姓名',a.name],['证件类型',a.type],['证件号码',a.number],['性别',a.sex],['出生日期',a.birth],['手机号码',a.phone],['电子邮箱',a.email]];
 if(!a.name)return '—';
 return h(antd.Popover,{trigger:'click',placement:'bottomLeft',title:'投保人信息',content:h(CompactGrid,{fields,popover:true}),classNames:{root:'order-applicant-popover'},autoAdjustOverflow:true},h(Button,{type:'link',className:'finance-link order-applicant-link'},h(ClipText,{value:a.name})))
}
function OriginalRoster({o,onClose}){
 const rows=o.insured?.rows||[],[q,setQ]=useState(''),[search,setSearch]=useState(''),[page,setPage]=useState(1),[size,setSize]=useState(10);
 const filtered=rows.filter(p=>!search||[p.name,p.number].some(v=>String(v||'').toLowerCase().includes(search.toLowerCase())));
 const cols=[{title:'序号',width:54,render:(_,r,i)=>(page-1)*size+i+1},{title:'姓名',dataIndex:'name',width:110,ellipsis:{showTitle:false},render:v=>h(ClipText,{value:v})},{title:'证件类型',dataIndex:'type',width:105},{title:'证件号码',dataIndex:'number',width:185,ellipsis:{showTitle:false},render:v=>h(ClipText,{value:v})},{title:'性别',dataIndex:'sex',width:65,render:dash},{title:'出生日期',dataIndex:'birth',width:112,render:dash},{title:'手机号码',dataIndex:'phone',width:125,render:dash}];
 return h(Modal,{title:'投保名单',open:true,centered:true,width:920,onCancel:onClose,footer:null,className:'order-roster-modal',styles:{body:{maxHeight:'calc(100vh - 160px)',overflowY:'auto'}}},h('div',{className:'order-roster-toolbar'},h(Space,{size:8},h(Input,{placeholder:'姓名/证件号码',allowClear:true,value:q,onChange:e=>setQ(e.target.value),onPressEnter:()=>{setSearch(q.trim());setPage(1)},style:{width:230}}),h(Button,{type:'primary',onClick:()=>{setSearch(q.trim());setPage(1)}},'查询'),h(Button,{onClick:()=>{setQ('');setSearch('');setPage(1)}},'重置')),h('span',{className:'order-secondary'},'共 '+rows.length+' 人')),h(Table,{rowKey:'id',size:'small',dataSource:filtered,columns:cols,scroll:{x:756},pagination:{current:page,pageSize:size,total:filtered.length,showSizeChanger:true,pageSizeOptions:[5,10,20,50],showTotal:n=>'共 '+n+' 人',onChange:(p,n)=>{setPage(p);setSize(n)}},className:'finance-table order-person-table',locale:{emptyText:'暂无符合条件的人员'}}))
}
function OrderDetail({params,onClose=list,onPolicy}){
 const {rows}=useOrders(),o=rows.find(x=>x.no===params.no),s=D.useFinance(),[policyNo,setPolicyNo]=useState(null),[rosterOpen,setRosterOpen]=useState(false),[fundNo,setFundNo]=useState(null),[tick,setTick]=useState(now());useEffect(()=>{const id=setInterval(()=>setTick(now()),1000);return()=>clearInterval(id)},[]);
 if(!o)return h(Modal,{title:'订单详情',open:true,onCancel:onClose,footer:null,centered:true},h(Result,{status:'warning',title:'订单不存在'}));
 const paid=['complete','returned'].includes(o.status),paidTx=s.tx.find(t=>t.ref===o.no&&t.biz==='投保支付'&&t.status==='success');
 const stateText=o.status==='pending'?h('span',{className:'order-countdown'},'剩余 '+countdown(o.expires,tick)):o.status==='closed'?h('span',{className:'order-modal-note'},closeReason(o)):null;
 const statusBlock=h('div',{className:'order-modal-summary order-compact-summary fund-detail-head'},h('div',{className:'order-summary-field'},h('span',{className:'order-field-label'},'订单状态'),h('div',{className:'order-modal-state'},tag(o),stateText)),h('div',{className:'order-summary-field order-summary-total'},h('span',{className:'order-field-label'},'订单金额（元）'),h('strong',null,money(o.amount))));
 const openPolicy=no=>onPolicy?onPolicy(no):setPolicyNo(no);
 const p=o.policies?.[0],associated=p?h('span',{className:'order-policy-link'},h(CopyNumber,{value:p.no,label:'保单号',onOpen:()=>openPolicy(p.no)}),h('span',{className:'order-associated-status'},'（'+(D.policyStatus?.(p,o)||p.status)+'）')):'生成中';
 const basic=h(Section,{title:'订单信息'},h(CompactGrid,{fields:[['订单编号',h(CopyNumber,{value:o.no,label:'订单编号'})],['下单时间',o.created],...(paid?[['支付方式',o.channel],['支付时间',o.paid],['支付交易单号',paidTx?h(CopyNumber,{value:paidTx.no,label:'交易单号',onOpen:()=>setFundNo(paidTx.no)}):'—']]:[]),...(o.status==='closed'?[['关闭时间',o.closed]]:[]),['操作用户',o.operator]]}));
 const insurance=h(Section,{title:'投保信息'},h(CompactGrid,{fields:[['保险产品',productName(o)],['保障方案',planName(o)],['承保公司',companyName(o)],['保障期限',o.start+' 至 '+o.end],['投保份数',o.copies+' 份'],['保单形式',o.insured?.mode==='one'?'个单':'团单'],['出发地',o.departure],['目的地',o.destination],['团号/备注',o.note],['投保人',h(ApplicantPopover,{o})],['被保人数',h('span',{className:'order-roster-link'},h('span',null,o.count+' 人'),h(Button,{type:'link',className:'finance-link order-inline-link',onClick:()=>setRosterOpen(true),'aria-label':'查看投保名单'},'查看'))],...(paid?[['关联保单',associated]]:[])]}));
 const footer=o.status==='pending'?h(Space,null,h(ConfirmCancel,{o}),h(Button,{type:'primary',onClick:()=>payment(o.no)},'继续支付')):h(Button,{className:'order-repeat-action',onClick:()=>repeat(o)},'再次投保');
 return h(React.Fragment,null,h(Modal,{title:'订单详情',open:true,onCancel:onClose,centered:true,width:800,footer,className:'order-detail-modal order-compact-detail',styles:{body:{maxHeight:'calc(100vh - 212px)',overflowY:'auto'}}},statusBlock,basic,insurance),rosterOpen&&h(OriginalRoster,{o,onClose:()=>setRosterOpen(false)}),policyNo&&D.PolicyDetail&&h(D.PolicyDetail,{no:policyNo,onClose:()=>setPolicyNo(null),onOrder:()=>setPolicyNo(null)}),fundNo&&D.FundRecordDialog&&h(D.FundRecordDialog,{no:fundNo,onClose:()=>setFundNo(null),onBusiness:(ref,kind)=>{if(kind==='order'&&ref===o.no){setFundNo(null);return true}return false}}))
}

function OrderPayment({params}){
 const {rows}=useOrders(),o=rows.find(x=>x.no===params.no),s=D.useFinance(),[tick,setTick]=useState(now()),[chosen,setChosen]=useState(()=>{const requests=D.financeState().tx.filter(t=>t.ref===params.no&&t.biz==='投保支付');return requests.find(t=>t.status==='pending')?.channel||requests[0]?.channel||null}),[qr,setQR]=useState(null),[checking,setChecking]=useState(false),[error,setError]=useState(''),[fundNo,setFundNo]=useState(null);
 useEffect(()=>{const id=setInterval(()=>setTick(now()),1000);return()=>clearInterval(id)},[]);
 const back=()=>o?details(o.no):list();if(!o)return h('main',{className:'finance-page'},h(Result,{status:'warning',title:'订单不存在',extra:h(Button,{type:'primary',onClick:list},'返回投保订单')}));
 const pending=o.status==='pending',own=(s.frozen||[]).find(r=>r.no===o.no),available=D.available(s),capacity=available+(own?.amount||0),insufficient=o.amount>capacity,attempt=s.tx.find(r=>r.ref===o.no&&r.biz==='投保支付'&&r.status==='pending'),currentQR=qr||(attempt&&attempt.channel!=='账户余额'&&attempt.channel===chosen?attempt.no:null),hasQR=currentQR&&attempt?.no===currentQR&&attempt.channel===chosen&&pending,paidTx=s.tx.find(r=>r.ref===o.no&&r.biz==='投保支付'&&r.status==='success');
 function selectChannel(channel){if(checking||!pending)return;if(channel==='账户余额'&&insufficient)return;setError('');setQR(null);setChosen(channel)}
 function startPayment(){if(checking||!chosen||!pending)return;const t=chooseChannel(o.no,chosen);if(!t){setError(chosen==='账户余额'?'当前可用余额不足，请选择其他支付方式。':'订单已关闭，请返回订单列表。');return}if(chosen==='账户余额'){setChecking(true);setTimeout(()=>{if(!payOrder(o.no,t.no)){D.closeOrderFunds(o.no,'余额支付未完成');setError('支付未完成，请重新选择支付方式。')}setChecking(false)},650)}else setQR(t.no)}
 function confirmPay(no){if(checking)return;setChecking(true);setError('');setTimeout(()=>{if(!payOrder(o.no,no))setError('支付未完成，请确认订单状态后重试。');setChecking(false)},650)}
 const summary=desc([['订单编号',h(CopyNumber,{value:o.no,label:'订单编号'})],['保险产品',productName(o)],['保障方案',planName(o)],['保障期限',o.start+' 至 '+o.end],['被保人数',o.count+' 人'],['投保份数',o.copies+' 份']],2);
 return h('main',{className:'finance-page payment-page order-payment-page'},h(Crumb,{current:'订单支付'}),h('h1',{className:'finance-title'},'订单支付'),
 h('section',{className:'finance-pay-card order-payment-card'},pending?h(React.Fragment,null,h('div',{className:'pay-order-top'},h('div',null,h('div',{className:'pay-caption'},'应付金额（元）'),h('strong',{className:'pay-big'},'¥ '+money(o.amount))),h('div',{className:'pay-deadline'},'请在 ',h('strong',null,countdown(o.expires,tick)),' 内完成支付')),h('div',{className:'pay-order-info'},summary),
 h('div',{className:'order-payment-method-title'},'选择支付方式'),
 h(Radio.Group,{value:chosen,onChange:e=>selectChannel(e.target.value),className:'order-payment-methods',disabled:checking},...CHANNELS.map(c=>h(Radio,{key:c,value:c,disabled:c==='账户余额'&&insufficient,className:'order-method'},h('span',{className:'order-method-brand '+(c==='账户余额'?'balance':c==='微信支付'?'wechat':'alipay')},c==='账户余额'?'¥':c==='微信支付'?'微':'支'),h('span',{className:'order-method-content'},h('strong',null,c),c==='账户余额'&&h('span',{className:'order-method-note'},'当前可用余额 ¥ '+money(available),own&&h('span',null,'（本单已冻结 ¥ '+money(own.amount)+'）'),insufficient&&h('span',{className:'order-insufficient'},'余额不足')))))),
 error&&h(Alert,{type:'warning',showIcon:true,message:error,className:'order-payment-alert'}),
 hasQR?h('div',{className:'pay-qr-area order-qr'},h('div',{className:'pay-channel-title'},chosen==='微信支付'?'微信扫码支付':'支付宝扫码支付'),h('button',{className:'pay-qr-button',type:'button','aria-label':'扫码支付',disabled:checking,onClick:()=>confirmPay(currentQR)},h(QRCode,{value:'https://example.invalid/lhb/order/'+encodeURIComponent(currentQR),size:204,bordered:false})),h('p',null,'请使用'+(chosen==='微信支付'?'微信':'支付宝')+'扫描二维码'),h(Button,{type:'primary',loading:checking,onClick:()=>confirmPay(currentQR)},'我已支付')):h('div',{className:'order-pay-submit'},h(Button,{type:'primary',size:'large',disabled:!chosen||(chosen==='账户余额'&&insufficient),loading:checking,onClick:startPayment},'立即支付 ¥ '+money(o.amount))),
 h('div',{className:'order-pay-bottom'},link('返回订单详情',back),h(ConfirmCancel,{o,small:true})))
 :h(React.Fragment,null,h(Result,{status:o.status==='complete'?'success':o.status==='returned'?'info':'warning',title:o.status==='complete'?'支付成功':o.status==='returned'?'订单已批退':'交易已关闭',subTitle:o.status==='complete'?'已支付 ¥ '+money(o.amount):o.reason||'请查看订单详情',extra:h(Space,null,h(Button,{onClick:list},'返回订单列表'),h(Button,{type:'primary',onClick:back},'查看订单详情'),o.status==='complete'&&o.policies?.length>0&&h(Button,{onClick:()=>D.navigate('policies',{order:o.no})},'查看关联保单'))}),h('div',{className:'pay-result-info'},summary,paidTx&&desc([['支付方式',o.channel],['支付时间',o.paid],['交易单号',h(CopyNumber,{value:paidTx.no,label:'交易单号',onOpen:()=>setFundNo(paidTx.no)})]],2)))),fundNo&&h(D.FundRecordDialog,{key:fundNo,no:fundNo,onClose:()=>setFundNo(null)}))
}
Object.assign(D,{ordersState:()=>state,Orders,OrderDetail,OrderPayment,createOrder,appendEndorsementDemoOrder,removeRetiredEndorsementDemoOrder,findOrder,cancelOrder,expireOrders,useOrders,updateOrder:update,CopyNumber,ApplicantSection,OrderSection:Section,OrderCompactGrid:CompactGrid,OrderClipText:ClipText,orderDesc:desc,orderRepeat:repeat});
})();
