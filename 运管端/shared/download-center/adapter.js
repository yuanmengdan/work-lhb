/* 旅惠保运管中台：既有下载任务适配层。公共组件源码不包含业务数据。 */
(()=>{'use strict';
const A=window.antd;
let memory=null;
function readLocal(key,fallback){try{const v=localStorage.getItem(key);return v===null?(memory??fallback):JSON.parse(v)}catch(_){return memory??fallback}}
function writeLocal(key,value){memory=value;try{localStorage.setItem(key,JSON.stringify(value))}catch(_){}}
// Download center: independent export records and filters.
const EXPORT_KEY='lhb-admin-downloads-v2';
const EXPORT_OWNER='operator-demo';
const EXPORT_TTL=7*24*60*60*1000;
const XLSX_DEMO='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';
function exportBlob(format){if(format==='xlsx'){const bytes=Uint8Array.from(atob(XLSX_DEMO),c=>c.charCodeAt(0));return new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}return demoPdfBlob()}
function demoPdfBlob(){
 const stream='BT /F1 18 Tf 55 780 Td (Travel insurance - demo document) Tj ET\n';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});const start=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';return new Blob([pdf],{type:'application/pdf'})
}
// Prototype-only sample records and progress. No production export API is implied.
function exportSeed(now=Date.now()){
 // Source and count are intentional prototype examples, not actual production export statistics.
 const items=[
  ['投保订单明细','投保订单','xlsx','pending',0.02,186,62,false],
  ['企业信息列表','企业管理','xlsx','success',0.04,32,100,false],
  ['保单明细','保单管理','pdf','failed',0.08,28,0,false],
  ['产品信息列表','产品管理','xlsx','success',0.12,22,100,false],
  ['投保订单汇总','投保订单','xlsx','pending',0.18,268,35,false],
  ['保单汇总','保单管理','pdf','success',0.35,56,100,true],
  ['企业信息列表','企业管理','xlsx','failed',0.65,18,0,false],
  ['产品信息列表','产品管理','xlsx','success',1.2,16,100,true]
 ];
 return items.map(([title,source,format,status,days,count,progress,downloaded],i)=>{
  const createdAt=now-Math.round(days*86400000),generatedAt=status==='success'?createdAt+12000:null;
  return {id:'demo-drawer-v2-'+(i+1),owner:EXPORT_OWNER,name:title+'_'+window.dayjs(createdAt).format('YYYYMMDDHHmmss')+'.'+format,format,status,createdAt,generatedAt,size:status==='success'?exportBlob(format).size:null,downloaded,source,count,progress,demo:true};
 });
}
function activeExports(rows,now=Date.now()){return rows.filter(x=>x.owner===EXPORT_OWNER&&now-x.createdAt<EXPORT_TTL)}
function loadExports(){
 const saved=readLocal(EXPORT_KEY,null);
 // Replace only the old built-in sample batch. Keep other records and all subsequent download/delete state.
 const legacyDemo=x=>x.owner===EXPORT_OWNER&&/^export-(?:[1-9]|1[0-3])$/.test(String(x.id));
 const migrate=Array.isArray(saved)&&saved.some(legacyDemo);
 const source=!Array.isArray(saved)?exportSeed():migrate?[...saved.filter(x=>!legacyDemo(x)),...exportSeed()]:saved;
 const rows=activeExports(source);
 if(!Array.isArray(saved)||migrate||rows.length!==saved.length)writeLocal(EXPORT_KEY,rows);
 return rows;
}

const statuses={pending:'generating',success:'ready',failed:'failed'};
function toDrawerRows(rows,now=Date.now()){
 return activeExports(rows,now).filter(x=>statuses[x.status]).map(x=>({id:String(x.id),name:x.name,source:x.source||'',count:Number.isFinite(x.count)?x.count:undefined,created:x.createdAt,status:statuses[x.status],progress:x.status==='success'?100:Number.isFinite(x.progress)?x.progress:0,size:x.size,generated:x.generatedAt,downloaded:!!x.downloaded}));
}
function updateRows(update){const rows=activeExports(update(loadExports()));writeLocal(EXPORT_KEY,rows);return rows}
function download(row,notify){const x=loadExports().find(x=>String(x.id)===row.id);if(!x||x.status!=='success'){notify?.(loadExports());A.message.warning('文件已过期或不可下载');return false}let url,anchor;try{url=URL.createObjectURL(exportBlob(x.format));anchor=document.createElement('a');anchor.href=url;anchor.download=x.name;document.body.appendChild(anchor);anchor.click();const rows=updateRows(items=>items.map(y=>y.id===x.id?{...y,downloaded:true}:y));notify?.(rows);return true}catch(_){A.message.error('文件下载失败，请重试');return false}finally{anchor?.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),1000)}}
function remove(row,notify){const x=loadExports().find(x=>String(x.id)===row.id);if(!x||x.status==='pending')return false;const rows=updateRows(items=>items.filter(y=>y.id!==x.id));notify?.(rows);A.message.success('导出记录已删除');return true}
async function refresh(notify){notify?.(loadExports());}
window.LhbAdminDownloadStore={key:EXPORT_KEY,retentionDays:7,loadExports,activeExports,toDrawerRows,download,remove,refresh,updateRows};
})();
