(()=>{
'use strict';
const $=id=>document.getElementById(id);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const YEARS=[2022,2023,2024,2025,2026];
const TRACKS=[
{id:'fusion',name:'多传感器融合/标定',rx:/融合|多传感器|fusion|inertial|imu|lio|lvi|标定|calibrat/i},
{id:'degenerate',name:'少参照与退化鲁棒性',rx:/少参照|退化|稀疏|低纹理|弱光|degener|low.texture|robust|矿山|mine|gnss.denied/i},
{id:'dynamic',name:'动态环境与语义SLAM',rx:/动态|语义|dynamic|semantic|motion.segment|moving.object/i},
{id:'neural',name:'深度学习与神经建图',rx:/深度学习|neural|learning|transformer|droid|dpvo|nerf|神经/i},
{id:'gaussian',name:'3D Gaussian建图',rx:/gaussian|splat|3dgs|高斯/i},
{id:'radar',name:'雷达/事件相机SLAM',rx:/radar|毫米波|event.camera|事件相机/i},
{id:'longterm',name:'长期定位与闭环',rx:/long.term|loop.closure|place.recogn|relocaliz|跨季节|长期|回环|地点识别/i},
{id:'multi',name:'多机器人协同',rx:/multi.robot|distributed|decentral|多机器人|协同|分布式/i}
];
const GAP_ITEMS=[
{title:'少参照场景下融合系统可观测性与退化传播机理',keywords:/退化|少参照|低纹理|degener|robust|lidar|laser|点云|矿|mine/i,
question:'露天矿开阔道路与近似平面边坡导致几何约束不足时，哪些状态变量和传感器外参失去可观测性？退化如何通过滤波/优化耦合传播？',
hypothesis:'在不同几何特征分布下，可由局部信息矩阵谱特征预判弱可观测方向；针对方向性退化调整观测权重可降低系统偏移。',
methods:'构造点线面分布与车辆运动激励的可控退化序列；推导局部可观测性与误差传播；开展退化感知的观测管理和鲁棒后端估计。',
proof:'比较ATE、RPE、漂移率、协方差一致性NEES、信息矩阵条件数；同一路段多次重测；与FAST-LIO2/LIO-SAM等基线对照。',
boundary:'需检索已有退化检测与自适应融合方法，避免将“退化感知”本身作为未经验证的首创。'},
{title:'振动与不同步条件下多源异构传感器时空标定的可观测性',keywords:/calibrat|标定|fusion|融合|imu|inertial|lidar|camera|视觉惯性/i,
question:'强振动、温漂与动态作业引起外参微扰和时延波动时，标定误差与运动状态耦合的机理及在线辨识边界是什么？',
hypothesis:'结合运动激励充分性判据与外参/时延联合估计，可区分真实外参变化与环境退化造成的估计漂移。',
methods:'建立时间偏差与SE(3)外参扰动模型，分析不同运动模式可观测性；对在线标定参数施加物理先验和变化率约束。',
proof:'可控振动台/车辆实测与离线标定真值对照；统计外参旋转/平移误差、时间偏差、轨迹精度和算力开销。',
boundary:'需证明在线估计比周期离线标定有实质收益，并避免在低激励工况下无约束估计外参。'},
{title:'动态目标与几何退化耦合下可信约束筛选机制',keywords:/动态|dynamic|semantic|语义|robust|退化|mine|矿/i,
question:'矿卡、挖掘机和运输带等大比例动态观测占据特征集时，如何区分动态伪约束与少参照导致的有效静态约束缺失？',
hypothesis:'利用语义先验与运动一致性检验的联合置信度，结合几何可观测性反馈，可降低误删静态点和错误保留动态点的双重风险。',
methods:'动态概率与几何一致性协同建模；设计置信度驱动的特征筛选、回环验证及动态占据更新。',
proof:'多动态比例、遮挡变化实验；动态特征误检/漏检率、ATE、回环误判率、地图静态一致性对比。',
boundary:'现有语义动态SLAM研究较多；创新重点需落在“动态比例×退化程度”的可解释耦合机理，而非单纯引入目标检测器。'},
{title:'GNSS间歇失锁时多源可信度自适应融合与一致性恢复',keywords:/gnss|gps|fusion|融合|lidar|inertial|惯性|矿|mine/i,
question:'矿坑遮挡/边坡多路径造成GNSS观测退化且激光/视觉同步缺乏强参照时，状态估计的不确定性如何演化，何时应抑制错误卫星观测？',
hypothesis:'利用跨模态残差一致性与GNSS质量指示构建概率化测量门控，可在信号恢复前后维持估计一致性并减少轨迹突变。',
methods:'模拟卫星失锁/多路径、激光几何退化和惯性误差耦合；设计故障检测、权重调整、恢复重定位和滑窗因子管理。',
proof:'分时长GNSS中断、不同卫星质量及异步条件下的ATE、最大误差、轨迹跳变、恢复时间与NEES评价。',
boundary:'必须明确研究对象是“局部无/弱GNSS工况”而非整个露天矿区永远无GNSS。'},
{title:'持续变化矿区地图的长期可复用性及不确定性更新',keywords:/long.term|loop|回环|relocal|mapping|建图|矿|mine|semantic/i,
question:'采掘活动持续改变道路、边坡和设备布局时，如何区分地貌演变与短时动态扰动，实现可追溯的地图增量维护？',
hypothesis:'将结构稳定性、时间尺度与定位贡献联合建模，可构建长期稳定锚点地图，减小跨时段定位漂移。',
methods:'多时段重复采集与变化检测；稳定特征层/临时变化层分离；闭环置信度与地图版本更新。',
proof:'跨天/跨季节轨迹精度、旧地图重定位成功率、误回环率、地图维护成本及变化检测准确性。',
boundary:'适合形成后续拓展任务；应与项目主线的“标定—融合—退化”机制保持紧密关联。'}
];
const papers=()=>window.DATA||[]; 
// DATA is a top-level lexical binding in the legacy inline script, not a window property.
function list(){try{return typeof DATA!=='undefined'?DATA:[]}catch(e){return []}}
function text(p){return [p.title,p.short,p.category,p.take,p.why].join(' ')}
function hits(p){let t=text(p);return TRACKS.filter(x=>x.rx.test(t)).map(x=>x.id)}
function dataset(){const lang=$('frontier-language').value,scope=$('frontier-scope').value;return list().filter(p=>p.year>=2022&&p.year<=2026&&(lang==='all'||p.language===lang)&&(scope==='all'||(scope==='daily'?p.kind==='自动检索':p.kind!=='自动检索')))}
function evolution(){const arr=dataset(),counts=TRACKS.map(t=>({t,vals:YEARS.map(y=>arr.filter(p=>p.year===y&&hits(p).includes(t.id)).length)})),max=Math.max(1,...counts.flatMap(x=>x.vals));$('frontier-evolution-body').innerHTML=counts.map(x=>'<tr><td>'+safe(x.t.name)+'</td>'+x.vals.map(n=>'<td><div class="frontier-cell" style="background:rgba(71,198,180,'+(0.1+.78*n/max).toFixed(2)+')">'+n+'</div></td>').join('')+'<td>'+x.vals.reduce((a,b)=>a+b,0)+'</td></tr>').join('');const total=counts.reduce((a,x)=>a+x.vals.reduce((b,n)=>b+n,0),0);let top=counts.slice().sort((a,b)=>b.vals.reduce((s,n)=>s+n,0)-a.vals.reduce((s,n)=>s+n,0))[0];$('frontier-metrics').innerHTML='<div><span>当前分析文献</span><b>'+arr.length+'</b><span class="frontier-small">本地数据库样本</span></div><div><span>交叉主题命中次数</span><b>'+total+'</b><span class="frontier-small">同一论文可计入多个主题</span></div><div><span>本样本命中最多的主线</span><b style="font-size:17px">'+safe(total?top.t.name:'暂无')+'</b><span class="frontier-small">不代表整个领域热度排名</span></div>'}
const boundary=[[/calibrat|标定|fusion|融合|惯性|inertial/i,'时空外参漂移、异步和故障注入工况是否充分验证？'],[/动态|semantic|dynamic/i,'动态目标误分割与动态占比变化的鲁棒性是否量化？'],[/退化|degener|少参照|低纹理/i,'弱可观测方向和长距离累积漂移是否量化？'],[/gaussian|高斯|neural|深度学习/i,'定位精度、实时性、资源消耗和跨场景泛化是否同时评价？'],[/radar|event|事件|毫米波/i,'气象变化、传感器误差与设备差异是否检验？'],[/loop|回环|长期|季节/i,'跨时间地图更新与误回环风险是否研究？']];
function boundaryText(p){let t=text(p);return boundary.find(x=>x[0].test(t))?.[1]||'需核实公开基准、对比实验、消融研究和失效案例。'}
let shown=15;
function candidates(){let q=$('matrix-q').value.trim().toLowerCase(),track=$('matrix-track').value,period=$('matrix-years').value;return list().filter(p=>p.kind!=='自动检索'&&(track==='all'||hits(p).includes(track))&&(period==='all'||p.year>=2022&&p.year<=2026)&&text(p).toLowerCase().includes(q)).sort((a,b)=>b.year-a.year)}
function matrix(){let arr=candidates(),display=arr.slice(0,shown);$('frontier-matrix-body').innerHTML=display.map(p=>'<tr><td><b>'+safe(p.short||p.title)+'</b><br><span class="frontier-small">'+p.year+' · '+safe(p.venue)+'</span></td><td>'+safe(TRACKS.filter(t=>hits(p).includes(t.id)).map(t=>t.name).slice(0,2).join('、')||p.category)+'</td><td>'+safe(p.take||'尚无人工贡献摘要')+'</td><td>'+safe(p.why||'需查阅正文')+'</td><td>'+safe(boundaryText(p))+'</td><td><a href="'+safe(p.link)+'" rel="noopener noreferrer" target="_blank">论文</a>'+(p.pdf?' / <a href="'+safe(p.pdf)+'" rel="noopener noreferrer" target="_blank">PDF</a>':'')+(p.code?' / <a href="'+safe(p.code)+'" rel="noopener noreferrer" target="_blank">代码</a>':'')+'</td></tr>').join('')||'<tr><td colspan="6">当前无符合条件的人工整理记录。</td></tr>';$('matrix-info').textContent='展示 '+display.length+' / '+arr.length+' 篇（基于本站人工整理导读）';$('matrix-more').hidden=display.length>=arr.length}
function csv(name,rows){let val='\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),u=URL.createObjectURL(new Blob([val],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function sourceCandidates(rx){return list().filter(p=>p.kind!=='自动检索'&&rx.test(text(p))).sort((a,b)=>b.year-a.year).slice(0,4)}
function gapRender(){$('frontier-gap-list').innerHTML=GAP_ITEMS.map((g,i)=>{let selected=sourceCandidates(g.keywords);return '<details class="frontier-gap" '+(i===0?'open':'')+'><summary>候选 '+(i+1)+'：'+safe(g.title)+'</summary><div class="frontier-gap-content"><p><strong>待检验科学问题：</strong>'+safe(g.question)+'</p><p><strong>可证伪假设：</strong>'+safe(g.hypothesis)+'</p><p><strong>建议研究任务：</strong>'+safe(g.methods)+'</p><p><strong>建议实验验证：</strong>'+safe(g.proof)+'</p><p><strong>现有文献核查重点：</strong>'+safe(g.boundary)+'</p><div class="frontier-paper"><strong>站内相关文献入口（关键词筛选，非充分证据）：</strong><br>'+selected.map(p=>'<a href="'+safe(p.link)+'" target="_blank" rel="noopener noreferrer">'+safe(p.short||p.title)+'</a>（'+p.year+'）').join('<br>')+'</div></div></details>'}).join('')}
function init(){if(!$('research-frontier'))return;$('matrix-track').innerHTML='<option value="all">全部主题</option>'+TRACKS.map(t=>'<option value="'+t.id+'">'+safe(t.name)+'</option>').join('');document.querySelectorAll('[data-frontier-tab]').forEach(el=>el.addEventListener('click',()=>{let id=el.dataset.frontierTab;document.querySelectorAll('[data-frontier-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.frontierTab===id);b.setAttribute('aria-selected',String(b.dataset.frontierTab===id))});for(let k of ['evolution','matrix','gaps'])$('frontier-'+k).hidden=k!==id}));['frontier-language','frontier-scope'].forEach(id=>$(id).addEventListener('change',evolution));['matrix-track','matrix-years','matrix-q'].forEach(id=>$(id).addEventListener(id==='matrix-q'?'input':'change',()=>{shown=15;matrix()}));$('matrix-more').addEventListener('click',()=>{shown+=15;matrix()});$('matrix-export').addEventListener('click',()=>csv('SLAM_创新点对比矩阵.csv',[['论文','年份','方向','方法贡献','研究启示','待核查的边界','主页'],...candidates().map(p=>[p.title,p.year,p.category,p.take,p.why,boundaryText(p),p.link])]));$('frontier-export').addEventListener('click',()=>csv('国自然_SLAM研究空白候选.csv',[['科学问题候选','待检验问题','研究假设','建议研究任务','验证方式','文献核查'],...GAP_ITEMS.map(g=>[g.title,g.question,g.hypothesis,g.methods,g.proof,g.boundary])]));evolution();matrix();gapRender()}
document.addEventListener('DOMContentLoaded',init);window.refreshFrontierAnalysis=()=>{evolution();matrix();gapRender()};
})();