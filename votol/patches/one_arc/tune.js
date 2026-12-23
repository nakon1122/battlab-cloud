// plain names for the values (key = the name the module sends); [title, explanation]
const CT_NM={'Busbar current':['กระแสสูงสุดจากแบต','ยิ่งมากยิ่งแรง แบตหมดเร็วขึ้น'],'Phase current':['แรงบิดมอเตอร์','ยิ่งมากยิ่งออกตัวแรง มอเตอร์ร้อนขึ้น'],'Undervoltage':['ตัดไฟเมื่อแบตเหลือ','กันแบตหมดจนเสีย'],'Overvoltage':['ตัดไฟเมื่อแรงดันเกิน','ตั้งให้สูงกว่าแรงดันตอนชาร์จเต็ม'],'Soft undervoltage':['ลดกำลังเมื่อแบตเหลือ','ผ่อนแรงก่อนถึงจุดตัดไฟ'],
 'Low speed':['ความเร็วโหมดช้า','คิดเป็น % ของความเร็วเต็ม'],'Mid speed':['ความเร็วโหมดกลาง','คิดเป็น % ของความเร็วเต็ม'],'High speed':['ความเร็วโหมดเร็ว','คิดเป็น % ของความเร็วเต็ม'],'Sport current limit':['กระแสจากแบตในโหมดสปอร์ต',''],'Speed ratio':['ความเร็วโหมดสปอร์ต','คิดเป็น % ของความเร็วเต็ม'],'Soft-start grade':['ออกตัวนุ่ม','ยิ่งมากยิ่งนุ่ม'],
 'Rate of rise':['ความไวคันเร่ง','ยิ่งน้อยยิ่งออกตัวนุ่ม ล้อฟรีน้อยลง'],'Rate of decline':['ความไวตอนปล่อยคันเร่ง',''],'Start voltage':['คันเร่งเริ่มทำงานที่',''],'End voltage':['คันเร่งสุดที่',''],'Start torque':['แรงบิดตอนออกตัว','ยิ่งน้อยยิ่งออกตัวนุ่ม'],'Reverse speed limit':['ความเร็วถอยหลัง','คิดเป็น % ของความเร็วเต็ม'],'EBS ratio':['แรงเบรกไฟฟ้า','ยิ่งมากยิ่งหน่วงแรงตอนปล่อยคันเร่ง'],
 'Initial temperature':['เริ่มลดกำลังที่',''],'Over-temperature':['เตือนร้อนเกินที่',''],'Max temperature':['ตัดไฟเมื่อร้อนถึง','']};
const CT_OFTEN=['Busbar current','Phase current','Undervoltage','Overvoltage','Mid speed','Low speed','Sport current limit','Rate of rise'];
const CT_CAT={'*':'ปรับบ่อย','Battery':'แบตเตอรี่','3-Speed':'ความเร็วแต่ละโหมด','Sport':'โหมดสปอร์ต','Throttle':'คันเร่ง','Motor':'มอเตอร์','Temperature':'ความร้อน','#':'ค่าสำรอง'};
const CT_SAY=[[/Stop the bike|Motor turning/,'จอดรถให้นิ่งก่อน แล้วลองอีกครั้ง'],[/Cloud tuning is OFF/,'บนโมดูลยังปิด “จูนผ่าน Cloud” ไว้'],[/values changed/,'ค่าในกล่องเปลี่ยนไปแล้ว โหลดค่าล่าสุดให้แล้ว ตรวจแล้วลองอีกครั้ง'],[/read the controller first|Read the parameters/i,'โมดูลยังไม่ได้อ่านค่า กด “อ่านค่าใหม่” ก่อน'],[/drag run/,'กำลังจับเวลาอยู่'],[/busy/,'โมดูลกำลังทำงานอื่นอยู่ รอสักครู่แล้วลองอีกครั้ง'],
 [/not all values/,'กล่องไม่รับบางค่า'],[/did not accept/,'กล่องไม่รับค่าที่ส่งไป'],[/No answer|not connected|No live data/,'กล่องไม่ตอบ ตรวจสายสัญญาณและกุญแจ'],[/read-back failed/,'เขียนแล้ว แต่อ่านกลับมาตรวจไม่ได้ กด “อ่านค่าใหม่”'],[/verified OK/,'บันทึกแล้ว ตรวจตรงทุกค่า'],[/Read OK/,'อ่านค่าสำเร็จ']];
const ctSay=m=>{for(const [r,t] of CT_SAY)if(r.test(m||''))return t;return m||''};
const ctName=d=>CT_NM[d[2]]?CT_NM[d[2]][0]:d[2],ctUnit=d=>d[3]==='C'?'°C':d[3],ctIn=(d,c)=>c==='*'?CT_OFTEN.includes(d[2]):d[1]===c;
const ctSpan=(d,o,v)=>d[9]===3||d[3]==='%'||o<=0||d[7]-d[6]<=300?[d[6],d[7]]:[Math.max(d[6],Math.min(v,Math.round(o*.5))),Math.min(d[7],Math.max(v,Math.round(o*1.6)))];
CT.cat='*';CT.key='';CT.dlg='';
function ctEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function ctPaint(row,from){const i=+row.dataset.r,d=CT.snap.defs[i],v=ctVal(i),o=ctOrig(i),ch=CT.edits.has(i),[lo,hi]=ctSpan(d,o,v),pc=x=>Math.max(0,Math.min(1,(x-lo)/((hi-lo)||1)))*100;
  row.classList.toggle('ch',ch);row.querySelector('.n small').textContent=ch?'เดิม '+ctShown(d,o)+' '+ctUnit(d):CT_NM[d[2]]?CT_NM[d[2]][1]:'';
  const [rg,n]=row.querySelectorAll('input');if(n!==from&&n!==document.activeElement){n.value=ctShown(d,v);n.classList.remove('bad');}
  if(rg!==from){rg.min=lo;rg.max=hi;rg.value=v;}rg.style.setProperty('--p',pc(v)+'%');row.querySelector('u').style.left='calc('+pc(o)+'% + '+(13-pc(o)*.3).toFixed(1)+'px)';}
function ctChange(i,r,from){ctSet(i,r,1);const row=$('ctGroups').querySelector('[data-r="'+i+'"]');if(row)ctPaint(row,from);ctBarPaint();}
function ctRow(d){const i=d[0],row=ctEl('div','oa-row');row.dataset.r=i;const n=ctEl('div','n');n.append(ctEl('b','',ctName(d)+(d[8]?' (เสี่ยง)':'')),ctEl('small'));
  const s=ctEl('div','s'),rg=ctEl('input');rg.type='range';rg.tabIndex=-1;rg.setAttribute('aria-label',ctName(d));rg.oninput=()=>ctChange(i,+rg.value,rg);s.append(rg,ctEl('u'));
  const e=ctEl('div','e'),inp=ctEl('input');inp.inputMode='decimal';inp.dataset.i=i;inp.setAttribute('aria-label',ctName(d));
  inp.oninput=()=>{const x=parseFloat(inp.value.replace(',','.'));inp.classList.toggle('bad',!Number.isFinite(x));if(Number.isFinite(x))ctChange(i,ctRaw(d,x),inp);};
  inp.onblur=()=>{inp.value=ctShown(d,ctVal(i));inp.classList.remove('bad');};inp.onkeydown=k=>{if(k.key==='Enter')inp.blur();const t=k.key==='ArrowUp'?1:k.key==='ArrowDown'?-1:0;if(t){k.preventDefault();ctChange(i,ctVal(i)+t*d[5]);inp.value=ctShown(d,ctVal(i));}};
  const bt=(t,q)=>{const b=ctEl('button','secondary',t);b.type='button';b.onclick=()=>ctChange(i,ctVal(i)+q*d[5]);return b;};
  e.append(bt('−',-1),inp,bt('+',1),ctEl('span','',ctUnit(d)));for(const x of [rg,...e.querySelectorAll('input,button')])x.disabled=!CT.snap.have;row.append(n,s,e);return row;}
function ctBarPaint(){const s=CT.snap,n=CT.edits.size,on=receivedAgo(lastReading)<6000,b=$('ctBar');b.hidden=!n||!s;if(!s)return;
  const rpm=lastReading?.rpm,st=!on?['โมดูลออฟไลน์','#FFC23D']:!s.cloudTune?['ต้องเปิด “จูนผ่าน Cloud” บนโมดูลก่อน','#FFC23D']:!s.linked?['กล่องยังไม่ได้ต่อกับโมดูล','#FFC23D']:rpm>0?['จอดรถให้นิ่งก่อน','#FFC23D']:['รถจอดนิ่ง บันทึกได้','#4ADE97'];
  const c=$('ctCount');c.replaceChildren('แก้ไว้ '+n+' ค่า ยังไม่ได้บันทึก',ctEl('small','',st[0]));c.lastChild.style.color=st[1];$('ctWrite').disabled=!on||CT.busy||!s.cloudTune||!s.have||rpm>0;
  $('ctCats').querySelectorAll('button').forEach(x=>{const k=(s.defs||[]).filter(d=>CT.edits.has(d[0])&&ctIn(d,x.dataset.c)).length;let i=x.querySelector('i');if(k){if(!i){i=ctEl('i');x.append(i);}i.textContent=k;}else i?.remove();});}
function ctRender(){const s=CT.snap,online=receivedAgo(lastReading)<6000;
  const pill=$('ctPill');pill.className='rn-pill'+(online?' ok':'');pill.textContent=online?'โมดูลออนไลน์':'โมดูลออฟไลน์';
  $('ctRead').disabled=!online||CT.busy;$('ctRefresh').disabled=!online||CT.busy;$('ctLock').hidden=!s||!!s.cloudTune;
  if(!s){$('ctInfo').textContent=online?'ยังไม่มีค่าบน Cloud · กด “อ่านค่าใหม่”':'รอให้โมดูลออนไลน์';$('ctGroups').replaceChildren();$('ctCats').replaceChildren();CT.key='';$('ctBar').hidden=true;$('ctProf').hidden=true;$('ctBak').hidden=true;$('ctBackups').replaceChildren();return;}
  $('ctInfo').textContent=s.have?'อ่านค่าล่าสุด '+(s.when||'-')+(s.linked?'':' · กล่องยังไม่ได้ต่อกับโมดูล'):s.busy?'โมดูลกำลังอ่านค่า...':'โมดูลยังอ่านค่าไม่สำเร็จ · เปิดกุญแจแล้วกด “อ่านค่าใหม่”';
  if(s.msg&&s.kind===2)$('ctMsg').textContent=ctSay(s.msg);
  const adv=$('ctAdv').checked,vis=(s.defs||[]).filter(d=>!d[8]||adv||CT.edits.has(d[0])),cats=Object.keys(CT_CAT).filter(c=>c==='#'||vis.some(d=>ctIn(d,c)));if(!cats.includes(CT.cat))CT.cat=cats[0];
  // rows are rebuilt only when the list itself changes, never while a number is being typed
  const box=$('ctGroups'),key=[CT.dev,CT.cat,adv,s.have,vis.map(d=>d[0]).join()].join('|');
  if(key!==CT.key){CT.key=key;$('ctCats').replaceChildren(...cats.map(c=>{const b=ctEl('button',c===CT.cat?'on':'',CT_CAT[c]);b.type='button';b.dataset.c=c;b.onclick=()=>{CT.cat=c;ctRender();};return b;}));
    const list=vis.filter(d=>ctIn(d,CT.cat));if(CT.cat==='*')list.sort((a,b)=>CT_OFTEN.indexOf(a[2])-CT_OFTEN.indexOf(b[2]));box.replaceChildren(...list.map(ctRow));}
  for(const row of box.children)ctPaint(row);
  $('ctBak').hidden=CT.cat!=='#';
  const pf=$('ctProf'),P=s.prof;pf.replaceChildren();
  if(P&&P.have&&P.names&&CT.cat==='Throttle')[0,1].forEach(q=>{if(!P.p?.[q]?.have)return;const b=ctEl('button',q?'':'secondary',q?'ใช้ชุดค่าออกตัว':'ใช้ชุดค่าขับปกติ');b.type='button';b.onclick=()=>{P.names.forEach((n,f)=>{const d=s.defs.find(x=>x[2]===n);if(d)ctSet(d[0],P.p[q].v[f],1);});ctRender();};pf.append(b);});
  pf.hidden=!pf.childElementCount;
  $('ctBackups').replaceChildren(...(s.backups||[]).map(([id,when,sum])=>{const li=ctEl('li'),b=ctEl('button','secondary','โหลด');b.type='button';b.disabled=!online||CT.busy;b.onclick=()=>{CT.cat='*';ctSend('params_restore',{id});};li.append(ctEl('span','','ชุดที่ '+id+' · '+when+(sum===s.sum?' (ค่าปัจจุบัน)':'')),b);return li;}));
  ctBarPaint();}
$('ctRead').onclick=()=>ctSend('params_read',{});
$('ctRefresh').onclick=()=>ctSend('params_get',{});
$('ctAdv').onchange=ctRender;
$('ctUndo').onclick=()=>{CT.edits.clear();ctRender();};
// ---- save: confirm -> visible steps -> result that names the values the controller refused
function ctBox(head,nodes,go,no){CT.dlg=head;$('ctHead').textContent=head;$('ctDiff').replaceChildren(...nodes);for(const [el,x] of [[$('ctGo'),go],[$('ctNo'),no]]){el.hidden=!x;if(x){el.textContent=x[0];el.onclick=x[1];}}if(!$('ctDlg').open)$('ctDlg').showModal();}
const ctClose=()=>{CT.dlg='';$('ctDlg').close();};
$('ctDlg').addEventListener('cancel',e=>{if(CT.saving)e.preventDefault();});
function ctTable(head,rows){const t=ctEl('table'),h=ctEl('tr');head.forEach(x=>h.append(ctEl('th','',x)));t.append(h);for(const r of rows){const tr=ctEl('tr');r.forEach((x,k)=>{const td=ctEl('td');td.append(k===2?ctEl('b','',x):x);tr.append(td);});t.append(tr);}return t;}
const CT_STEP=['ส่งคำสั่งขึ้น Cloud','โมดูลรับคำสั่ง','กล่องบันทึก แล้วอ่านกลับมาตรวจ','ตรงกับที่ตั้งไว้'];
function ctSteps(at,bad){const ol=ctEl('ol','oa-steps');CT_STEP.forEach((x,i)=>ol.append(ctEl('li',i<at?'ok':i===at?(bad?'no':'do'):'',x)));return ol;}
$('ctWrite').onclick=()=>{const s=CT.snap;if(!s||!CT.edits.size)return;ctBox('บันทึก '+CT.edits.size+' ค่าลงกล่อง?',[ctTable(['ค่า','เดิม','ใหม่'],[...CT.edits].map(([i,r])=>{const d=s.defs[i];return[ctName(d),ctShown(d,ctOrig(i)),ctShown(d,r)+' '+ctUnit(d)];})),ctEl('p','','จอดรถให้นิ่งและเปิดกุญแจค้างไว้ · โมดูลสำรองค่าเดิมให้เองก่อนบันทึก')],['บันทึกลงกล่อง',ctSave],['ยกเลิก',ctClose]);};
function ctFail(at,msg,table){CT.saving=false;ctBox(table?'มีบางค่าที่กล่องไม่รับ':'ยังไม่ได้บันทึก',[ctSteps(at,true),ctEl('p','',msg),...(table?[table]:[])],['ลองอีกครั้ง',ctSave],table?['ใช้ค่าในกล่อง',()=>{CT.edits.clear();ctRender();ctClose();}]:['ปิด',ctClose]);}
async function ctSave(){if(CT.saving)return;CT.saving=true;const id=$('devices').value,want=[...CT.edits],defs=CT.snap.defs;ctBox('กำลังบันทึกลงกล่อง',[ctSteps(0)]);
  const last=async()=>(await api('/rest/v1/votol_commands?select=status,result,created_at&device_id=eq.'+id+'&cmd=eq.params_write&order=created_at.desc&limit=1'))[0];
  const say=(n,extra)=>ctBox('กำลังบันทึกลงกล่อง',[ctSteps(n),ctEl('p','',extra||'อย่าเพิ่งปิดกุญแจจนกว่าจะเสร็จ')]);
  let before='';try{before=(await last())?.created_at||'';}catch{}
  const at0=CT.at;if(!await ctSend('params_write',{sum:CT.snap.sum,set:want}))return ctFail(0,$('ctMsg').textContent||'ส่งคำสั่งไม่สำเร็จ');
  say(1);let done=0;
  for(const t0=Date.now();Date.now()-t0<140000;){await new Promise(r=>setTimeout(r,1500));if(id!==$('devices').value){CT.saving=false;return ctClose();}
    let c;try{c=await last();}catch{continue;}
    if(!c||c.created_at===before)continue;
    if(c.status==='failed')return ctFail(1,ctSay(c.result)||'โมดูลทำคำสั่งไม่สำเร็จ');
    if(c.status==='expired')return ctFail(1,'โมดูลไม่ออนไลน์ คำสั่งหมดอายุแล้ว ยังไม่มีการแก้ค่าในกล่อง');
    if(c.status!=='done')continue;
    if(!done){done=Date.now();say(2);}
    const keep=new Map(want);await ctLoad();
    if(CT.at!==at0&&CT.snap&&!CT.snap.busy&&CT.snap.have){const bad=want.filter(([i,r])=>ctOrig(i)!==r);CT.saving=false;
      if(!bad.length){CT.edits.clear();ctRender();$('ctMsg').textContent='';return ctBox('บันทึกแล้ว '+want.length+' ค่า',[ctSteps(4)],['เสร็จสิ้น',ctClose]);}
      const m=CT.snap.kind===2?CT.snap.msg||'':'';if(m&&!/not all|did not accept/.test(m)){CT.edits.clear();for(const [i,r] of want)CT.edits.set(i,r);ctRender();return ctFail(2,ctSay(m));}
      CT.edits.clear();for(const [i] of bad)CT.edits.set(i,keep.get(i));ctRender();
      return ctFail(3,CT.snap.kind===2&&CT.snap.msg?ctSay(CT.snap.msg):'กล่องอาจจำกัดค่านี้ไว้เอง หรือรุ่นนี้ถูกล็อกจากผู้ขาย',ctTable(['ค่า','ที่ตั้งไว้','ในกล่องเป็น'],bad.map(([i,r])=>[ctName(defs[i]),ctShown(defs[i],r),ctShown(defs[i],ctOrig(i))+' '+ctUnit(defs[i])])));}
    if(done&&Date.now()-done>25000){ctFail(2,'โมดูลรับคำสั่งแล้ว แต่ยังไม่ส่งผลกลับมา กด “อ่านค่าใหม่” เพื่อดูค่าในกล่อง');ctSend('params_get',{});return;}}
  ctFail(1,'รอโมดูลนานเกินไป ตรวจว่าโมดูลออนไลน์แล้วลองอีกครั้ง');}
