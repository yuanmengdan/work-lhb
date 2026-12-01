from pathlib import Path
import json
root=Path(__file__).resolve().parent
head='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>旅惠保 · 企业端</title><style>'''
loader='''</style></head><body><div id="root"></div><script>
async function loadScript(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');let timer=setTimeout(()=>{s.remove();reject(new Error('timeout'))},9000);s.src=url;s.onload=()=>{clearTimeout(timer);resolve()};s.onerror=()=>{clearTimeout(timer);s.remove();reject(new Error('load failed'))};document.head.appendChild(s)})}
async function loadLibrary(path,test){for(const base of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/','https://registry.npmmirror.com/']){try{const url=base.includes('npmmirror')?base+path.replace(/^(.*?)(@[^/]+)\\//,'$1/$2/files/').replace('/@','/'):base+path;await loadScript(url);if(test())return}catch(e){}}throw new Error(path)}
async function start(boot){try{await loadLibrary('react@18.3.1/umd/react.production.min.js',()=>!!window.React);await loadLibrary('react-dom@18.3.1/umd/react-dom.production.min.js',()=>!!window.ReactDOM?.createRoot);await loadLibrary('dayjs@1.11.13/dayjs.min.js',()=>!!window.dayjs);await loadLibrary('antd@5.27.6/dist/antd.min.js',()=>!!window.antd?.ConfigProvider);await boot()}catch(e){document.getElementById('root').innerHTML='<div style="max-width:480px;margin:80px auto;padding:24px;background:white;border:1px solid #e8ebf0;border-radius:5px;font-size:14px;line-height:1.8"><strong>页面加载失败</strong><p>组件资源暂时无法加载，请检查网络连接后重新加载。</p><a href="" style="color:#4C68C2">重新加载</a></div>';console.error(e)}}
</script>'''
files=['data.js','layout.js','market.js','app.js']
css=(root/'src/styles.css').read_text()
(root/'index.html').write_text(head+css+loader+'<script>start(async()=>{for(const f of '+json.dumps(files)+')await loadScript("src/"+f)});</script></body></html>')
(root.parent/'旅惠保企业端-产品广场.html').write_text(head+css+loader+'<script>start(async()=>{\n'+''.join((root/'src'/f).read_text()+'\n' for f in files)+'\n});</script></body></html>')
