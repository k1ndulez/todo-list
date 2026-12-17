import { MilestoneCountdown, Task, ThemeMode } from '../types/task';

/**
 * Generates a fully self-contained, zero-dependency single-file HTML version
 * of the campus DDL & competition focus board that runs offline on double-click,
 * pre-seeded with the user's current tasks, subtasks, and milestone countdown.
 */
export function buildStandaloneHtml(
  tasks: Task[],
  theme: ThemeMode,
  milestone: MilestoneCountdown,
): string {
  const safeTasksJson = JSON.stringify(tasks)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const safeMilestoneJson = JSON.stringify(milestone)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  return `<!doctype html>
<html lang="zh-CN" class="${theme === 'dark' ? 'dark' : ''}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>我的备赛与 DDL 看板 · 今天搞定这一件</title>
<style>
:root{--bg:#F7F8FA;--card:#FFFFFF;--sub:#F3F5F8;--border:#E6EAF0;--text:#1C2331;--muted:#5C6678;--subtle:#8B95A6;--sage:#5A8F7B;--sage-hover:#4B7C69;--blue:#5B7C99;--blue-soft:#EEF3F8;--coral:#C9685D;--coral-soft:rgba(201,104,93,.1);--ochre:#9A723A;--shadow:0 1px 2px rgba(15,23,42,.03),0 10px 28px -16px rgba(15,23,42,.08)}
.dark{--bg:#12161F;--card:#191F2C;--sub:#202736;--border:#242D3F;--text:#E6EAF2;--muted:#9BA6B8;--subtle:#6E7B8F;--sage:#6FA992;--sage-hover:#5C9780;--blue:#7BA0C0;--blue-soft:#212B3D;--coral:#DF8075;--coral-soft:rgba(223,128,117,.14);--ochre:#D2A76A;--shadow:0 1px 2px rgba(0,0,0,.2),0 12px 28px -16px rgba(0,0,0,.45)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:"PingFang SC","Noto Sans SC","Microsoft YaHei",-apple-system,sans-serif;line-height:1.5}
.wrap{max-width:960px;margin:0 auto;padding:24px 20px 64px}.header{position:sticky;top:0;backdrop-filter:blur(10px);background:color-mix(in srgb,var(--bg) 88%,transparent);border-bottom:1px solid var(--border);z-index:20}
.header-in{max-width:960px;margin:0 auto;padding:0 20px;height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{font-weight:600;font-size:16px}.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow);padding:24px;margin-bottom:24px}
button,input,select{font:inherit;color:inherit}
.btn{border:1px solid var(--border);background:var(--card);border-radius:12px;padding:8px 14px;cursor:pointer;font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .15s}
.btn:hover{background:var(--sub)}.btn-sage{background:var(--sage);border-color:transparent;color:#fff}.btn-sage:hover{background:var(--sage-hover)}
.btn-blue-soft{background:var(--blue-soft);border-color:transparent;color:var(--blue)}
.btn-blue{background:var(--blue);border-color:transparent;color:#fff}
.btn:disabled{opacity:.45;cursor:not-allowed}
.focus-title{font-size:26px;font-weight:600;margin:12px 0 8px;line-height:1.35}
.meta{font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.p0,.ddl-hot{color:var(--coral);font-weight:600}.p1,.ddl-soon{color:var(--ochre);font-weight:500}.ddl-calm{color:var(--blue)}
.note-box,.sub-box{margin-top:12px;background:var(--sub);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--muted)}
.sub-item{display:flex;align-items:center;gap:8px;padding:4px 0}
.actions{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:20px}
.timer-box{margin-top:18px;padding:16px;border-radius:12px;background:var(--blue-soft);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.timer-num{font-family:ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums;font-size:32px;font-weight:600}
.input{height:40px;border-radius:11px;border:1px solid var(--border);background:var(--sub);padding:0 12px;font-size:14px}
.grid-form{display:grid;grid-template-columns:1fr auto auto;gap:10px}.grid-sub{display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px;margin-top:10px}
.pill{padding:5px 12px;border-radius:999px;font-size:12px;background:var(--sub);color:var(--muted);font-variant-numeric:tabular-nums}
.pill-coral{background:var(--coral-soft);color:var(--coral)}.pill-sage{background:color-mix(in srgb,var(--sage) 14%,transparent);color:var(--sage)}
.pill-blue{background:var(--blue-soft);color:var(--blue);border:none;cursor:pointer}
.bar{height:8px;background:var(--sub);border-radius:999px;overflow:hidden;flex:1}.bar-fill{height:100%;background:var(--sage);transition:width .25s}
.group{background:var(--card);border:1px solid var(--border);border-radius:16px;overflow:hidden;margin-bottom:16px}
.group-hd{padding:12px 18px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:baseline;font-size:14px;font-weight:600}
.task-row{display:flex;align-items:flex-start;gap:12px;padding:14px 18px;border-bottom:1px solid var(--border)}.task-row:last-child{border-bottom:none}
.chk{width:20px;height:20px;border-radius:999px;border:1.5px solid var(--subtle);background:transparent;cursor:pointer;margin-top:2px;flex-shrink:0}
.chk.done{background:var(--sage);border-color:var(--sage);color:#fff}
.strike{text-decoration:line-through;color:var(--subtle)}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#1E2534;color:#F1F4F8;padding:10px 16px;border-radius:14px;font-size:13px;display:none;z-index:50}
@media(max-width:680px){.actions,.grid-form,.grid-sub{grid-template-columns:1fr}}
</style>
</head>
<body>
<header class="header"><div class="header-in"><div class="brand">我的备赛与 DDL 看板</div><div class="row"><button class="btn" id="btnExport">导出 JSON</button><button class="btn" id="btnImport">导入 JSON</button><input type="file" id="fileInput" accept=".json,application/json" hidden /><button class="btn" id="btnTheme">深浅切换</button></div></div></header>
<main class="wrap" id="app"></main>
<div class="toast" id="toast"></div>
<script>
const KEY='campus-ddl-board-standalone:v2';
const SEED=${safeTasksJson};
const SEED_MS=${safeMilestoneJson};
let state=(()=>{try{const r=localStorage.getItem(KEY);if(r)return JSON.parse(r)}catch{}return{tasks:SEED,milestone:SEED_MS,deferredIds:[],groupMode:'horizon',theme:document.documentElement.classList.contains('dark')?'dark':'light'}})();
let query='',timerOn=false,timerRun=false,secs=1500,tInt=null,msEdit=false;
const save=()=>localStorage.setItem(KEY,JSON.stringify(state));
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayDiff=(a,b)=>{if(!a||!b)return null;const p=s=>{const m=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(s);return m?Math.floor(Date.UTC(+m[1],+m[2]-1,+m[3])/864e5):null};const da=p(a),db=p(b);return da!==null&&db!==null?da-db:null};
const ddlLabel=(due,today)=>{const d=dayDiff(due,today);if(d===null)return null;if(d<0)return{text:'已逾期 '+Math.abs(d)+' 天',cls:'ddl-hot'};if(d===0)return{text:'今晚截止',cls:'ddl-hot'};if(d===1)return{text:'明天截止',cls:'ddl-soon'};return{text:'还剩 '+d+' 天',cls:d<=3?'ddl-soon':'ddl-calm'}};
const fmt=(s)=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const rank={P0:0,P1:1,P2:2};
const cmp=(a,b)=>{const ap=a.priority==='P0'?0:1,bp=b.priority==='P0'?0:1;if(ap!==bp)return ap-bp;if(a.dueDate&&b.dueDate&&a.dueDate!==b.dueDate)return a.dueDate.localeCompare(b.dueDate);if(!!a.dueDate!==!!b.dueDate)return a.dueDate?-1:1;return rank[a.priority]-rank[b.priority]||a.createdAt-b.createdAt};
const pickFocus=()=>{const act=state.tasks.filter(t=>!t.completed);if(!act.length)return null;const map=new Map(state.deferredIds.map((id,i)=>[id,i]));return [...act].sort((a,b)=>{const ad=map.get(a.id),bd=map.get(b.id);if((ad!==undefined)!==(bd!==undefined))return ad!==undefined?1:-1;if(ad!==undefined&&bd!==undefined&&ad!==bd)return ad-bd;return cmp(a,b)})[0]};
const toast=(m)=>{const el=document.getElementById('toast');el.textContent=m;el.style.display='block';clearTimeout(el._t);el._t=setTimeout(()=>el.style.display='none',3000)};
const esc=(s)=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render(){
  document.documentElement.classList.toggle('dark',state.theme==='dark');
  const today=todayStr(),focus=pickFocus(),active=state.tasks.filter(t=>!t.completed),done=state.tasks.filter(t=>t.completed);
  const urgent=active.filter(t=>t.priority==='P0'||(t.dueDate&&t.dueDate<=today)).length;
  const pct=state.tasks.length?Math.round(done.length/state.tasks.length*100):0;
  const ms=state.milestone||SEED_MS,msDiff=dayDiff(ms.targetDate,today);
  const msText=msDiff===null?ms.title:(msDiff>0?'距离 '+ms.title+' 还有 '+msDiff+' 天':msDiff===0?ms.title+' 就在今天':ms.title+' 已过去 '+Math.abs(msDiff)+' 天');
  const filtered=active.filter(t=>!query||(t.title+t.category+t.note+(t.subtasks||[]).map(x=>x.title).join('')).toLowerCase().includes(query.toLowerCase())).sort(cmp);
  const fDue=focus?ddlLabel(focus.dueDate,today):null;
  const app=document.getElementById('app');
  app.innerHTML=\`
  <section class="card">
    <div class="meta" style="justify-content:space-between"><span>今天搞定这一件 · 按紧急度与最近 DDL 自动精选</span><span>待办队列 \${active.length?1:0} / \${active.length}</span></div>
    \${focus?\`<h1 class="focus-title">\${esc(focus.title)}</h1>
      <div class="meta"><span class="\${focus.priority.toLowerCase()}">\${focus.priority}</span><span>·</span><span>\${esc(focus.category)}</span>\${fDue?\`<span>·</span><span class="\${fDue.cls}">\${esc(fDue.text)}</span>\`:''}</div>
      \${focus.note?\`<div class="note-box">\${esc(focus.note)}</div>\`:''}
      <div class="sub-box">
        <div class="row" style="justify-content:space-between;margin-bottom:6px"><strong>小步骤拆解（\${(focus.subtasks||[]).filter(x=>x.done).length}/\${(focus.subtasks||[]).length}）</strong></div>
        \${(focus.subtasks||[]).map(st=>\`<div class="sub-item"><input type="checkbox" data-sub="\${focus.id}::\${st.id}" \${st.done?'checked':''} /><span class="\${st.done?'strike':''}">\${esc(st.title)}</span></div>\`).join('')}
        <form id="fAddSub" class="row" style="margin-top:8px"><input class="input" id="fSubInput" style="height:32px;flex:1" placeholder="拆一个小步骤，回车添加..." /><button class="btn" type="submit">+ 加一步</button></form>
      </div>
      \${timerOn?\`<div class="timer-box"><div><div style="font-size:12px;color:var(--blue)">\${timerRun?'专注进行中':'已暂停'}</div><div class="timer-num">\${fmt(secs)}</div></div><div class="row"><button class="btn" id="tReset">重置</button><button class="btn" id="tStop">结束</button></div></div>\`:''}
      <div class="actions">
        <button class="btn btn-sage" id="fDone">✓ 完成此项</button>
        <button class="btn btn-blue-soft" id="fTimer">⏱ \${timerOn?(timerRun?'暂停专注 ('+fmt(secs)+')':'继续专注 ('+fmt(secs)+')'):'专注 25 分钟'}</button>
        <button class="btn" id="fDefer" \${active.length<=1?'disabled':''}>⏭ 暂缓 / 换下一项</button>
      </div>\`:'<h1 class="focus-title">手头 DDL 全清零啦，安心喘口气吧</h1>'}
  </section>
  <form class="card" id="addForm">
    <div class="grid-form"><input class="input" id="nTitle" placeholder="记一件待办或 DDL，例如：高数第 5 章作业、排查云台 CAN 线..." required /><select class="input" id="nPri"><option value="P0">P0 紧急</option><option value="P1" selected>P1 重要</option><option value="P2">P2 常规</option></select><button class="btn btn-blue" type="submit">+ 添加任务</button></div>
    <div class="grid-sub"><input class="input" id="nCat" list="cats" value="课程作业 / DDL" placeholder="分类" /><datalist id="cats"><option value="课程作业 / DDL"></option><option value="竞赛备赛"></option><option value="硬件调试"></option><option value="社团 / 实验室"></option><option value="考试复习"></option><option value="日常琐事"></option></datalist><input class="input" id="nDue" type="date" /><input class="input" id="nNote" placeholder="备注 / 工程路径 / 提交链接（选填）" /></div>
  </form>
  <section class="card">
    <div class="row" style="justify-content:space-between;margin-bottom:14px"><strong>剩余任务全景</strong><button class="pill pill-blue" id="btnMs" type="button">\${esc(msText)} ✎</button></div>
    \${msEdit?\`<form id="msForm" class="row" style="margin-bottom:14px"><input class="input" id="msName" value="\${esc(ms.title)}" placeholder="节点名称" style="height:34px;flex:1" /><input class="input" id="msDate" type="date" value="\${esc(ms.targetDate)}" style="height:34px" /><button class="btn btn-sage" type="submit">保存</button></form>\`:''}
    <div class="row" style="justify-content:space-between;margin-bottom:14px"><div class="row"><span class="pill">总剩余 \${active.length}</span><span class="pill \${urgent?'pill-coral':''}">今晚/紧急 \${urgent}</span><span class="pill pill-sage">已搞定 \${done.length}</span></div><div class="row" style="flex:1;max-width:240px"><div class="bar"><div class="bar-fill" style="width:\${pct}%"></div></div><span style="font-size:12px;color:var(--muted)">\${pct}%</span></div></div>
    <div class="row" style="justify-content:space-between"><input class="input" id="qSearch" style="flex:1;min-width:200px" value="\${esc(query)}" placeholder="搜课程、竞赛、硬件模块或备注..." /><button class="btn" id="btnMode">\${state.groupMode==='horizon'?'切换：按分类分组':'切换：按紧迫度分组'}</button></div>
  </section>
  <div id="groups"></div>
  \${done.length?\`<details class="group"><summary class="group-hd" style="cursor:pointer"><span>已完成（\${done.length} 项）</span></summary>\${done.map(t=>\`<div class="task-row"><button class="chk done" data-toggle="\${t.id}">✓</button><div style="flex:1"><div class="strike">\${esc(t.title)}</div><div class="meta">\${esc(t.category)}</div></div><button class="btn" data-del="\${t.id}">删除</button></div>\`).join('')}</details>\`:''}
  \`;
  const groupsEl=document.getElementById('groups');
  const map=new Map();
  filtered.forEach(t=>{
    const diff=dayDiff(t.dueDate,today);
    const key=state.groupMode==='category'?(t.category||'日常琐事'):(t.priority==='P0'||(diff!==null&&diff<=1)?'马上处理':t.priority==='P1'||(diff!==null&&diff<=7)?'近期推进':'顺手收尾');
    if(!map.has(key))map.set(key,[]);map.get(key).push(t);
  });
  for(const [label,list] of map){
    groupsEl.innerHTML+=\`<div class="group"><div class="group-hd"><span>\${esc(label)}</span><span style="color:var(--subtle)">\${list.length}</span></div>\${list.map(t=>{const d=ddlLabel(t.dueDate,today);const subs=t.subtasks||[];return \`<div class="task-row"><button class="chk" data-toggle="\${t.id}" aria-label="完成"></button><div style="flex:1"><div style="font-weight:500">\${esc(t.title)}</div><div class="meta"><span class="\${t.priority.toLowerCase()}">\${t.priority}</span><span>·</span><span>\${esc(t.category)}</span>\${d?'<span>·</span><span class="'+d.cls+'">'+esc(d.text)+'</span>':''}\${subs.length?'<span>·</span><span>步骤 '+subs.filter(x=>x.done).length+'/'+subs.length+'</span>':''}\${t.note?'<span>·</span><span>'+esc(t.note)+'</span>':''}</div></div><button class="btn" data-del="\${t.id}">删除</button></div>\`}).join('')}</div>\`;
  }
  if(focus){
    document.getElementById('fDone').onclick=()=>{focus.completed=true;focus.completedAt=Date.now();stopT();save();render();toast('搞定「'+focus.title+'」啦！')};
    document.getElementById('fDefer').onclick=()=>{state.deferredIds=state.deferredIds.filter(i=>i!==focus.id).concat(focus.id);stopT();save();render();toast('先放一放，换下一件')};
    document.getElementById('fTimer').onclick=()=>{if(!timerOn){timerOn=true;timerRun=true;secs=1500;startTick()}else{timerRun=!timerRun;timerRun?startTick():clearInterval(tInt)}render()};
    document.getElementById('fAddSub').onsubmit=(e)=>{e.preventDefault();const v=document.getElementById('fSubInput').value.trim();if(!v)return;focus.subtasks=focus.subtasks||[];focus.subtasks.push({id:'s-'+Date.now(),title:v,done:false});save();render()};
    const r=document.getElementById('tReset'),s=document.getElementById('tStop');
    if(r)r.onclick=()=>{clearInterval(tInt);timerRun=false;secs=1500;render()};
    if(s)s.onclick=()=>{stopT();render()};
  }
  document.getElementById('btnMs').onclick=()=>{msEdit=!msEdit;render()};
  const msForm=document.getElementById('msForm');
  if(msForm)msForm.onsubmit=(e)=>{e.preventDefault();const n=document.getElementById('msName').value.trim(),dt=document.getElementById('msDate').value;if(n&&dt){state.milestone={title:n,targetDate:dt};msEdit=false;save();render();toast('重要节点已更新')}};
  document.getElementById('addForm').onsubmit=(e)=>{e.preventDefault();const title=document.getElementById('nTitle').value.trim();if(!title)return;state.tasks.unshift({id:'t-'+Date.now(),title,priority:document.getElementById('nPri').value,category:document.getElementById('nCat').value.trim()||'日常琐事',dueDate:document.getElementById('nDue').value,note:document.getElementById('nNote').value.trim(),subtasks:[],completed:false,completedAt:null,createdAt:Date.now(),focusSessions:0});save();render();toast('已记下新待办')};
  const q=document.getElementById('qSearch');q.oninput=(e)=>{query=e.target.value;render();const n=document.getElementById('qSearch');n.focus();n.setSelectionRange(query.length,query.length)};
  document.getElementById('btnMode').onclick=()=>{state.groupMode=state.groupMode==='horizon'?'category':'horizon';save();render()};
  app.querySelectorAll('[data-sub]').forEach(cb=>cb.onchange=()=>{const [tid,sid]=cb.dataset.sub.split('::');const t=state.tasks.find(x=>x.id===tid);const s=t&&(t.subtasks||[]).find(x=>x.id===sid);if(s){s.done=!s.done;save();render()}});
  app.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const t=state.tasks.find(x=>x.id===b.dataset.toggle);if(t){t.completed=!t.completed;t.completedAt=t.completed?Date.now():null;save();render()}});
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{state.tasks=state.tasks.filter(x=>x.id!==b.dataset.del);save();render();toast('已删除任务')});
}
function startTick(){clearInterval(tInt);tInt=setInterval(()=>{secs--;if(secs<=0){stopT();toast('25 分钟专注完成！喝口水休息一下')}render()},1000)}
function stopT(){clearInterval(tInt);timerOn=false;timerRun=false;secs=1500}
document.getElementById('btnTheme').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';save();render()};
document.getElementById('btnExport').onclick=()=>{const b=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),milestone:state.milestone,tasks:state.tasks},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='campus-ddl-backup-'+todayStr()+'.json';a.click();toast('已导出 JSON 备份')};
document.getElementById('btnImport').onclick=()=>document.getElementById('fileInput').click();
document.getElementById('fileInput').onchange=(e)=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);const arr=Array.isArray(d)?d:d.tasks;if(!Array.isArray(arr))throw 0;state.tasks=arr;if(d.milestone)state.milestone=d.milestone;save();render();toast('已导入 '+arr.length+' 条任务')}catch{toast('JSON 备份格式无效')}};r.readAsText(f);e.target.value=''};
render();
</script>
</body>
</html>`;
}
