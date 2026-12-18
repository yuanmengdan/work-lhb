(function(){
'use strict';
const R=window.React,A=window.antd,h=R.createElement;
const EMPTY=()=>({name:'',status:undefined,recharge:null,change:null});
// Prototype-only balance examples, in integer cents. Enterprises come from the shared enterprise list.
const samples={
  1:{balance:2856000,frozen:120000,threshold:200000,recharge:'2026-12-16 09:30:21',change:'2026-12-18 10:21:35'},
  2:{balance:50000,frozen:0,threshold:100000,recharge:'2026-12-15 14:25:10',change:'2026-12-17 16:30:12'},
  3:{balance:679000,frozen:29000,threshold:100000,recharge:'2026-12-16 11:08:32',change:'2026-12-18 09:05:18'},
  4:{balance:50000,frozen:10000,threshold:50000,recharge:'2026-12-14 10:45:06',change:'2026-12-18 10:48:29'},
  5:{balance:0,frozen:0,threshold:null,recharge:'',change:''},
  6:{balance:750000,frozen:0,threshold:100000,recharge:'2026-12-17 15:22:10',change:'2026-12-18 11:10:42'},
  7:{balance:126000,frozen:30000,threshold:100000,recharge:'2026-12-13 16:09:51',change:'2026-12-18 08:50:23'},
  8:{balance:120000,frozen:20000,threshold:100000,recharge:'2026-12-17 09:18:43',change:'2026-12-18 11:05:26'}
};
const money=cents=>new Intl.NumberFormat('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(cents/100);
function accounts(enterprises){
 return [...enterprises].sort((a,b)=>Number(a.id)-Number(b.id)).map(e=>{
  const a=samples[e.id]||{balance:0,frozen:0,threshold:null,recharge:'',change:''};
  const available=a.balance-a.frozen;
  return {...a,id:e.id,name:e.name,available,warning:a.threshold!==null&&available<=a.threshold};
 });
}
function inRange(value,range){
 if(!range||!range[0]||!range[1])return true;
 if(!value)return false;
 const date=value.slice(0,10);
 return date>=range[0].format('YYYY-MM-DD')&&date<=range[1].format('YYYY-MM-DD');
}
function matches(row,f){
 const q=f.name.trim().toLowerCase();
 return (!q||row.name.toLowerCase().includes(q))&&
  (!f.status||(f.status==='warning'?row.warning:!row.warning))&&
  inRange(row.recharge,f.recharge)&&inRange(row.change,f.change);
}
function WarningIcon(){
 return h('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round','aria-hidden':true},
  h('circle',{cx:12,cy:12,r:9}),h('path',{d:'M12 7.5v5.5M12 16.5h.01'}));
}
function Balance({row}){
 const composition=h('div',{className:'account-balance-tooltip'},
  ...[['账户余额',row.balance],['冻结金额',row.frozen],['可用余额',row.available]].map(([label,cents])=>h('div',{className:'account-tooltip-line',key:label},h('span',null,label),h('span',null,money(cents)+' 元'))));
 return h('div',{className:'account-balance'},
  h('span',{className:'account-warning-slot'},row.warning?h(A.Tooltip,{title:'企业账户可用余额不足',trigger:['hover','focus']},
   h('span',{className:'account-warning-icon',tabIndex:0,'aria-label':'企业账户可用余额不足'},h(WarningIcon))):null),
  h(A.Tooltip,{title:composition,trigger:['hover','focus'],placement:'top'},
   h('div',{className:'account-balance-values',tabIndex:0,'aria-label':'账户余额 '+money(row.balance)+' 元'},
    h('div',{className:'account-balance-number'},money(row.balance)),
    row.frozen>0?h('div',{className:'account-frozen'},'含冻结金额 '+money(row.frozen)+' 元'):null)));
}
function AccountManager({enterprises}){
 const [draft,setDraft]=R.useState(EMPTY),[filters,setFilters]=R.useState(EMPTY),[page,setPage]=R.useState(1);
 const change=(key,value)=>setDraft(s=>({...s,[key]:value}));
 const search=()=>{setFilters({...draft});setPage(1)};
 const reset=()=>{setDraft(EMPTY());setFilters(EMPTY());setPage(1)};
 const filtered=accounts(enterprises).filter(row=>matches(row,filters));
 const pageSize=10,current=Math.min(page,Math.max(1,Math.ceil(filtered.length/pageSize)));
 const rows=filtered.slice((current-1)*pageSize,current*pageSize);
 const range=(key,label)=>h(A.DatePicker.RangePicker,{value:draft[key],onChange:v=>change(key,v),placeholder:[label,label],format:'YYYY-MM-DD',allowClear:true,style:{width:'100%'},'aria-label':label});
 const action=label=>h(A.Button,{key:label,type:'link',className:'account-action',style:{paddingInline:0}},label);
 const columns=[
  {title:'企业名称',dataIndex:'name',key:'name',width:205,ellipsis:true},
  {title:'账户余额（元）',key:'balance',width:190,render:(_,row)=>h(Balance,{row})},
  {title:'最后充值时间',dataIndex:'recharge',width:174,render:v=>v||'—'},
  {title:'最后变动时间',dataIndex:'change',width:174,render:v=>v||'—'},
  {title:'操作',key:'actions',width:278,render:(_,row)=>h(A.Space,{size:12},...['余额充值','变动明细','预警设置',...(row.warning?['发送提醒']:[])].map(action))}
 ];
 return h(A.Card,{className:'main-panel enterprise-account-panel',styles:{body:{padding:20}}},
  h('div',{className:'filters account-filters'},
   h('div',{className:'account-name-filter'},h(A.Input,{value:draft.name,onChange:e=>change('name',e.target.value),onPressEnter:search,allowClear:true,placeholder:'企业名称'})),
   h('div',{className:'account-status-filter'},h(A.Select,{value:draft.status,onChange:v=>change('status',v),allowClear:true,placeholder:'余额状态',style:{width:'100%'},options:[{label:'正常',value:'normal'},{label:'预警',value:'warning'}]})),
   h('div',{className:'account-date-filter'},range('recharge','最后充值时间')),
   h('div',{className:'account-date-filter'},range('change','最后变动时间')),
   h(A.Space,{size:8},h(A.Button,{type:'primary',onClick:search},'查询'),h(A.Button,{onClick:reset},'重置'))),
  h(A.Table,{rowKey:'id',columns,dataSource:rows,pagination:false,scroll:{x:1021},locale:{emptyText:'暂无数据'}}),
  h('div',{className:'pagination'},h(A.Pagination,{current,total:filtered.length,pageSize,showSizeChanger:false,showTotal:n=>'共 '+n+' 条',onChange:setPage})));
}
window.LhbEnterpriseAccounts=AccountManager;
})();
