(()=>{
const D=LHB,h=React.createElement,{useState,useMemo}=React,{Button,Input,Select,DatePicker,Table,Tag,Space,Tooltip,Modal,Dropdown,Result}=antd;
const STATUS=['待生效','保障中','已到期','已注销','已退保'];
const COLORS={'待生效':'processing','保障中':'success','已到期':'default','已注销':'gold','已退保':'volcano'};
const money=v=>Number(v||0).toFixed(2),dash=v=>v===undefined||v===null||v===''?'—':v,link=(label,fn)=>h(Button,{type:'link',className:'finance-link',onClick:fn},label);
const section=D.OrderSection,desc=D.orderDesc, today=()=>D.financeTime().slice(0,10);
const product=o=>D.products.find(p=>String(p.id)===String(o.product));
const pname=o=>o.productName||product(o)?.name||'—', plan=o=>o.planName||product(o)?.plans[o.plan]?.name||'—';
function policyStatus(p,o){
 if(['已注销','已退保'].includes(p.status))return p.status;
 const d=today();return o.start>d?'待生效':o.end<d?'已到期':'保障中';
}
function policyRows(orders){
 return orders.flatMap(o=>(o.policies||[]).map((p,i)=>{
  const individual=o.insured?.mode==='one',persons=(Array.isArray(p.insuredRows)?p.insuredRows:(o.insured?.rows||[])).map(person=>individual?{...person,personalPolicyNo:p.personalNos?.[person.id]||'—'}:person);
  return {...p,order:o,orderNo:o.no,status:policyStatus(p,o),persons,count:persons.length,premium:p.premium??o.amount,operator:o.operator,individual};
 }))
}
function usePolicies(){const {rows}=D.useOrders();return useMemo(()=>policyRows(rows),[rows])}
const tag=r=>h(Tag,{color:COLORS[r.status],className:'order-status policy-status-tag'},r.status);
const dateTime=v=>v?h('span',{className:'finance-datetime'},v.slice(0,10),h('br'),v.slice(11)):'—';
const duration=o=>h('div',{className:'order-duration'},h('div',null,o.start),h('div',null,'至 '+o.end));
const openDetail=no=>D.navigate('policy-detail',{no});
const closeDetail=()=>D.navigate('policies');
const active=r=>['待生效','保障中'].includes(r.status);
const locked=r=>!!r.change&&!['批改成功','已取消','已关闭','已注销','已退保','退保失败','申请未通过'].includes(r.change.status);
const typeOptions=['批增','批减','更换被保人'];
// Stage 3 shows the business entry points; the subsequent stages implement their submit/quote/payment flows.
function startChange(r,type,detail=false){if(typeOptions.includes(type)){D.navigate('endorsement-apply',{no:r.no,type});return}D.navigate('policy-exit',{no:r.no,type,from:detail?'detail':'list'});}
function lockLabel(r){return r.change?.status==='待支付'?'批改待支付':r.change?.type==='注销'?'注销处理中':r.change?.type==='退保'?'退保待处理':'变更处理中'}
function disabledReason(r){return lockLabel(r)+'，请在该业务完成后再操作。'}
function ChangeButton({r,detail=false}){
 const disabled=locked(r),btn=h(Button,{type:detail?'primary':'link',className:detail?'':'finance-link policy-action-link',disabled,icon:D.icon('down',12),iconPlacement:'end'},'批改');
 const group=h(Dropdown,{trigger:['click'],menu:{items:typeOptions.map(type=>({key:type,label:type})),onClick:({key})=>startChange(r,key)},disabled},btn);
 return disabled?h(Tooltip,{title:disabledReason(r)},h('span',{className:'policy-disabled-wrapper'},group)):group;
}
function CancelOrRefund({r,detail=false}){
 const disabled=locked(r),label=r.status==='待生效'?'注销':'申请退保',btn=h(Button,{type:detail?'default':'link',className:detail?'':'finance-link policy-action-link',disabled,onClick:()=>startChange(r,label,detail)},label);
 return disabled?h(Tooltip,{title:disabledReason(r)},h('span',{className:'policy-disabled-wrapper'},btn)):btn;
}
function Actions({r}){
 const pending=locked(r)&&r.change.status==='待支付',processing=locked(r)&&!pending;
 return h('div',{className:'policy-table-actions'},link('查看详情',()=>openDetail(r.no)),link('下载保单',()=>downloadPolicy(r)),
 pending?link('继续支付',()=>D.navigate('endorsement-payment',{no:r.change.no})):active(r)&&h(ChangeButton,{r}),
 pending?link('查看批改',()=>D.navigate('endorsement-detail',{no:r.change.no})):active(r)&&h(CancelOrRefund,{r}));
}
// Generate downloadable, clearly labelled demo PDF bytes, using canvas to support Chinese glyphs without external services.
function policyPdf(r){
 const pages=[],enc=new TextEncoder(),bytes=s=>enc.encode(s);
 const title='电子保单（演示文件）';
 const createPage=(p,total)=>{
  const c=document.createElement('canvas');c.width=1190;c.height=1684;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#273750';x.font='bold 42px "Microsoft YaHei", "PingFang SC", sans-serif';x.textAlign='left';x.fillText(title,72,100);
  x.font='25px sans-serif';x.fillStyle='#666';x.fillText('仅供原型演示，不具备保险凭证效力',72,150);
  const fields=[['保单号',r.no],['关联订单编号',r.orderNo],['保险产品',pname(r.order)],['保障方案',plan(r.order)],['承保公司',r.order.companyName||product(r.order)?.company||'—'],['保障期限',r.order.start+' 至 '+r.order.end],['保单状态',r.status],['投保人',r.order.applicant?.value?.name||'—'],['被保人数',String(r.count)],['保费（元）',money(r.premium)]];
  let y=215;for(const [label,value] of fields){x.fillStyle='#667085';x.font='24px sans-serif';x.fillText(label,72,y);x.fillStyle='#202a3c';x.fillText(String(value),345,y);y+=44}
  x.fillStyle='#273750';x.font='bold 28px sans-serif';x.fillText('被保险人名单',72,y+12);y+=50;
  const head=r.individual?['姓名','个人保单号','证件类型','证件号码','性别','出生日期']:['姓名','证件类型','证件号码','性别','出生日期'],xs=r.individual?[83,210,455,585,870,950]:[83,280,470,840,950];x.fillStyle='#eff2f8';x.fillRect(72,y-28,1046,45);x.fillStyle='#273750';x.font=r.individual?'18px sans-serif':'21px sans-serif';head.forEach((t,i)=>x.fillText(t,xs[i],y));y+=45;
  r.persons.slice(p*18,p*18+18).forEach(person=>{x.fillStyle='#333';x.font=r.individual?'17px sans-serif':'20px sans-serif';(r.individual?[person.name,person.personalPolicyNo,person.type,person.number,person.sex,person.birth]:[person.name,person.type,person.number,person.sex,person.birth]).forEach((v,i)=>x.fillText(String(v||'—'),xs[i],y));x.strokeStyle='#e9e9e9';x.beginPath();x.moveTo(72,y+12);x.lineTo(1118,y+12);x.stroke();y+=38});
  x.fillStyle='#888';x.font='23px sans-serif';x.textAlign='right';x.fillText((p+1)+' / '+total,1117,1620);return Uint8Array.from(atob(c.toDataURL('image/jpeg',.87).split(',')[1]),c=>c.charCodeAt(0));
 };
 const total=Math.max(1,Math.ceil(r.persons.length/18));for(let p=0;p<total;p++)pages.push(createPage(p,total));
 let objects=[null],pageIds=[];objects.push(null,null);
 for(let i=0;i<pages.length;i++){let pageId=objects.length,imgId=pageId+1,contentId=pageId+2;pageIds.push(pageId);objects.push([bytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+imgId+' 0 R >> >> /Contents '+contentId+' 0 R >>')]);objects.push([bytes('<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pages[i].length+' >>\nstream\n'),pages[i],bytes('\nendstream')]);const stream=bytes('q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ');objects.push([bytes('<< /Length '+stream.length+' >>\nstream\n'),stream,bytes('\nendstream')])}
 objects[1]=[bytes('<< /Type /Catalog /Pages 2 0 R >>')];objects[2]=[bytes('<< /Type /Pages /Count '+total+' /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] >>')];
 const chunks=[bytes('%PDF-1.4\n')],offsets=[0];let pos=chunks[0].length;for(let id=1;id<objects.length;id++){offsets.push(pos);const arr=[bytes(id+' 0 obj\n'),...objects[id],bytes('\nendobj\n')];chunks.push(...arr);pos+=arr.reduce((n,a)=>n+a.length,0)}
 chunks.push(bytes('xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Root 1 0 R /Size '+objects.length+' >>\nstartxref\n'+pos+'\n%%EOF\n'));
 return new Blob(chunks,{type:'application/pdf'});
}
function downloadPolicy(r){try{D.rosterDownload(policyPdf(r),'电子保单_'+r.no+'.pdf');antd.message.success('保单下载已发起')}catch(e){antd.message.error('暂时无法下载保单，请稍后重试')}}
function Policies({route,params={}}){
 const rows=usePolicies(),initial=params.order?{q:params.order}:{},[draft,setDraft]=useState(initial),[applied,setApplied]=useState(initial),[page,setPage]=useState(1),[size,setSize]=useState(20);
 React.useEffect(()=>{if(route==='policies'&&params.order){setDraft({q:params.order});setApplied({q:params.order});setPage(1)}},[params.order,route]);
 const set=(k,v)=>setDraft(old=>({...old,[k]:v})),query=()=>{setApplied({...draft});setPage(1)},clear=()=>{setDraft({});setApplied({});setPage(1)};
 const counts=Object.fromEntries(STATUS.map(k=>[k,rows.filter(r=>r.status===k).length]));
 const filtered=useMemo(()=>rows.filter(r=>{
  let q=(applied.q||'').trim().toLowerCase();const o=r.order;
  return (!q||[r.no,r.orderNo,pname(o),...r.persons.flatMap(p=>[p.name,p.number])].some(v=>String(v||'').toLowerCase().includes(q)))&&(!applied.status||r.status===applied.status)&&(!applied.operator?.length||applied.operator.includes(r.operator))&&(!applied.issued?.[0]||!dayjs(r.issued).isBefore(applied.issued[0],'day'))&&(!applied.issued?.[1]||!dayjs(r.issued).isAfter(applied.issued[1],'day'))&&(!applied.start?.[0]||!dayjs(o.start).isBefore(applied.start[0],'day'))&&(!applied.start?.[1]||!dayjs(o.start).isAfter(applied.start[1],'day'))
 }).sort((a,b)=>{
  const sample={'P202612230011':0,'P202612220021':1,'P202612220018':2,'P202612270008':3,'P202612210009':4,'P202612280022':5,'P202612280024':6,'P202612280025':7,'P202612280026':8,'P202612280027':9,'P202612280028':10,'P202612280029':11,'P202612280030':12,'P202612280023':13};
  // New policies appear before the deliberately ordered representative records.
  return (sample[a.no]??-1)-(sample[b.no]??-1)||b.issued.localeCompare(a.issued)
 }),[rows,applied]);
 const cols=[
  {title:'保单号',dataIndex:'no',width:179,render:v=>h(D.CopyNumber,{value:v,label:'保单号',onOpen:()=>openDetail(v)})},
  {title:'保险产品/方案',key:'plan',width:205,render:(_,r)=>h('div',{className:'order-product-cell'},h('div',{className:'order-product-name'},pname(r.order)),h('div',{className:'order-secondary'},plan(r.order)+((r.order.companyName||product(r.order)?.company)?' · '+(r.order.companyName||product(r.order).company):'')))},
  {title:'保障期限',key:'term',width:113,render:(_,r)=>duration(r.order)},
  {title:'被保人数',dataIndex:'count',width:72,render:n=>n+' 人'},
  {title:'保费（元）',dataIndex:'premium',width:90,render:v=>h('span',{className:'finance-amount'},money(v))},
  {title:'保单状态',dataIndex:'status',width:100,render:(_,r)=>h('div',{className:'policy-table-status'},tag(r),locked(r)&&h(Tooltip,{title:r.change.no+' · '+r.change.type+(r.change.status==='待支付'?'待支付':'处理中')},link(lockLabel(r),()=>D.navigate('endorsement-detail',{no:r.change.no}))))},
  {title:'出单时间',dataIndex:'issued',width:101,render:dateTime},
  {title:'操作用户',dataIndex:'operator',width:78,render:dash},
  {title:'操作',key:'actions',width:190,render:(_,r)=>h(Actions,{r})}
 ];
 return h('main',{className:'finance-page order-page shop-orders policy-page'},h('h1',{className:'finance-title'},'保单管理'),
 h('section',{className:'order-filter-panel'},h('div',{className:'order-status-filters shop-status-filters'},[['','全部',rows.length],...STATUS.map(k=>[k,k,counts[k]||0])].map(([key,label,count])=>h(Button,{key,type:'text',className:(applied.status||'')===key?'active':'',onClick:()=>{setDraft(d=>({...d,status:key||undefined}));setApplied(d=>({...d,status:key||undefined}));setPage(1)}},label,h('span',{className:'order-status-count'},count)))),
 h('div',{className:'finance-filters order-filters policy-filters'},h(Input,{allowClear:true,value:draft.q||'',placeholder:'保单号/订单编号/产品名称/姓名/证件号',style:{width:310},onChange:e=>set('q',e.target.value),onPressEnter:query}),
 h(Select,{mode:'multiple',showSearch:true,allowClear:true,maxTagCount:'responsive',placeholder:'操作用户',style:{width:134},value:draft.operator||[],options:D.accountNames.map(v=>({value:v,label:v})),onChange:v=>set('operator',v)}),
 h(DatePicker.RangePicker,{placeholder:['出单开始日期','出单结束日期'],value:draft.issued||null,onChange:v=>set('issued',v),style:{width:227}}),
 h(DatePicker.RangePicker,{placeholder:['起保开始日期','起保结束日期'],value:draft.start||null,onChange:v=>set('start',v),style:{width:227}}),h(Button,{type:'primary',onClick:query},'查询'),h(Button,{onClick:clear},'重置'))),
 h('section',{className:'finance-records order-records'},h(Table,{rowKey:'no',className:'finance-table order-table policy-table',size:'small',columns:cols,dataSource:filtered,scroll:{x:1128},locale:{emptyText:'暂无符合条件的保单'},pagination:{current:page,pageSize:size,total:filtered.length,showSizeChanger:true,pageSizeOptions:[10,20,50],showTotal:t=>'共 '+t+' 条',locale:{items_per_page:'条/页',prev_page:'上一页',next_page:'下一页'},onChange:(p,n)=>{setPage(p);setSize(n)}}})),
 route==='policy-detail'&&h(PolicyDetail,{no:params.no,onClose:closeDetail}),route==='policy-exit'&&h(D.PolicyExitModal,{no:params.no,type:params.type,onClose:()=>params.from==='detail'?openDetail(params.no):closeDetail()}))
}
function PolicyDetail({no,onClose=closeDetail,onOrder}){
 const rows=usePolicies(),r=rows.find(x=>x.no===no),[orderOpen,setOrderOpen]=useState(false);
 if(!r)return h(Modal,{title:'保单详情',open:true,onCancel:onClose,centered:true,footer:null},h(Result,{status:'warning',title:'保单不存在'}));
 const o=r.order,personCols=[{title:'序号',width:54,render:(_,p,i)=>i+1},{title:'姓名',dataIndex:'name',width:110},{title:'证件类型',dataIndex:'type',width:105},{title:'证件号码',dataIndex:'number',width:195},{title:'性别',dataIndex:'sex',width:70,render:dash},{title:'出生日期',dataIndex:'birth',width:115,render:dash},{title:'手机号码',dataIndex:'phone',width:145,render:dash}];
 if(r.individual)personCols.splice(2,0,{title:'个人保单号',dataIndex:'personalPolicyNo',width:175,render:dash});
 const summary=h('div',{className:'order-modal-summary'},h('div',{className:'order-modal-state'},tag(r),locked(r)&&h('span',{className:'policy-lock-state'},lockLabel(r))),h('div',{className:'order-modal-amount'},h('span',null,'保费（元）'),h('strong',null,money(r.premium))));
 const basic=h(section,{title:'保单信息'},desc([['保单号',h(D.CopyNumber,{value:r.no,label:'保单号'})],['关联订单',h(D.CopyNumber,{value:r.orderNo,label:'订单编号',onOpen:()=>onOrder?onOrder(r.orderNo):setOrderOpen(true)})],['出单时间',r.issued],['操作用户',r.operator],['保单文件',link('电子保单.pdf',()=>downloadPolicy(r)),2],...(locked(r)?[['办理中业务',h(Space,{size:6},r.change.type,link(r.change.no,()=>D.navigate('endorsement-detail',{no:r.change.no}))),3]]:[]),...(r.status==='已注销'||r.status==='已退保'?[['注销/退保时间',r.returned||o.returned,3]]:[])]));
 const coverage=h(section,{title:'投保信息'},desc([['保险产品',pname(o),2],['保障方案',plan(o)],['承保公司',o.companyName||product(o)?.company],['被保人数',r.count+' 人'],['投保份数',o.copies+' 份'],['保障期限',o.start+' 00:00:00 至 '+o.end+' 23:59:59（'+(o.days||dayjs(o.end).diff(dayjs(o.start),'day')+1)+' 天）',3],['出发地',o.departure],['目的地',o.destination],['保单形式',r.individual?'个单':'团单'],['团号/备注',o.note,3]]));
 const people=h(section,{title:'被保险人信息',extra:h('span',{className:'order-secondary'},'共 '+r.count+' 人')},h(Table,{rowKey:'id',size:'small',className:'finance-table order-person-table',columns:personCols,dataSource:r.persons,scroll:{x:r.individual?955:780},locale:{emptyText:'暂无被保险人信息'},pagination:r.count>5?{defaultPageSize:5,showSizeChanger:true,pageSizeOptions:[5,10,20,50],showTotal:n=>'共 '+n+' 人',locale:{items_per_page:'条/页',prev_page:'上一页',next_page:'下一页'}}:false}));
 const pending=locked(r)&&r.change.status==='待支付';
 const footer=h(Space,null,h(Button,{icon:D.icon('download',14),onClick:()=>downloadPolicy(r)},'下载保单'),pending?h(Button,{onClick:()=>D.navigate('endorsement-detail',{no:r.change.no})},'查看批改'):active(r)&&h(ChangeButton,{r,detail:true}),pending?h(Button,{type:'primary',onClick:()=>D.navigate('endorsement-payment',{no:r.change.no})},'继续支付'):active(r)&&h(CancelOrRefund,{r,detail:true}));
 return h(React.Fragment,null,h(Modal,{title:'保单详情',open:true,onCancel:onClose,centered:true,width:1040,footer,className:'order-detail-modal policy-detail-modal',styles:{body:{maxHeight:'calc(100vh - 212px)',overflowY:'auto',paddingInlineEnd:6}}},summary,basic,coverage,h(D.ApplicantSection,{order:o}),people,D.EndorsementHistory&&h(D.EndorsementHistory,{policyNo:r.no})),
 orderOpen&&h(D.OrderDetail,{params:{no:r.orderNo},onClose:()=>setOrderOpen(false),onPolicy:policyNo=>{if(policyNo===r.no)setOrderOpen(false);else D.navigate('policy-detail',{no:policyNo})}}))
}
Object.assign(D,{Policies,PolicyDetail,policyRows,policyStatus,downloadPolicy});
})();
