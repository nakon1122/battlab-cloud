// ---------- VOTOL modules: bulk + automatic firmware update
// data: admin_votol_fleet · install: admin_votol_bulk_ota (super) · auto: site_settings.votol_auto_ota (cron votol_auto_ota_tick, every 5 min)
const VBOARD = {s3:'ESP32-S3', s340:'ESP32-S3 4.0"', cyd35:'CYD 3.5"', s3_485:'S3 RS485', s340_485:'S3 4.0" RS485', cyd35_485:'CYD RS485', p4c5:'P4', wscan:'Waveshare CAN', s3can:'S3 + CAN'};
function vEligible(d, L) {
  const tgt = verNum(L && L.version), fw = verNum(d.fw);
  if (!d.fw) return ['', 'ยังไม่เคยส่งข้อมูล'];
  if (fw < 1007000) return ['err', 'เฟิร์มแวร์เก่า รับคำสั่งจาก Cloud ไม่ได้ · อัปผ่าน USB'];
  if (d.board === 'cyd35' && fw >= 1009000) return ['err', 'จอ CYD 1.9 ขึ้นไปอัปผ่าน USB เท่านั้น'];
  if (!tgt) return ['', 'ยังไม่ทราบเวอร์ชันบนเซิร์ฟเวอร์อัปเดต'];
  if (!(L.boards || []).includes(d.board)) return ['err', 'รุ่นนี้ยังไม่มีไฟล์บนเซิร์ฟเวอร์อัปเดต'];
  if (d.board === 'cyd35' && tgt >= 1009000) return ['err', 'จอ CYD อัปเป็น 1.9 ผ่านเน็ตไม่ได้ · ใช้ USB'];
  if (fw >= tgt) return ['ok', fw > tgt ? 'ใหม่กว่าเซิร์ฟเวอร์อัปเดต' : 'ล่าสุดแล้ว'];
  return ['new', 'มีเวอร์ชันใหม่ ' + L.version];
}
function vStatus(d) {
  if (d.ota_state === 2) return ['run', 'กำลังดาวน์โหลด ' + (d.ota_progress || 0) + '%'];
  if (d.ota_state === 3) return ['run', 'ติดตั้งแล้ว กำลังรีสตาร์ต'];
  const c = d.cmd; if (!c) return null;
  const who = c.auto ? 'อัตโนมัติ' : 'แอดมิน', when = ' · ' + ago(c.at);
  if (c.status === 'queued') return ['run', who + ': รอโมดูลออนไลน์ (หมดอายุใน 15 นาที)' + when];
  if (c.status === 'sent') return ['run', who + ': ส่งถึงโมดูลแล้ว' + when];
  if (c.status === 'failed') return ['err', who + ': ไม่สำเร็จ · ' + (c.result || '') + when];
  if (c.status === 'expired') return ['err', who + ': โมดูลไม่ออนไลน์ คำสั่งหมดอายุ' + when];
  if (c.status === 'done') {
    const m = d.ota_msg || '';
    if (d.ota_state === 4 && new Date(d.last) > new Date(c.at)) return ['err', who + ': ' + m + when];
    return ['run', who + ': โมดูลรับคำสั่งแล้ว' + (m ? ' · ' + m : '') + when];
  }
  return null;
}
async function renderVota(v, quiet) {
  clearTimeout(S.vTimer);
  if (!quiet) v.innerHTML = skel(4);
  let F; try { F = await rpc('admin_votol_fleet'); } catch (e) { if (!quiet) v.innerHTML = `<div class="card empty">${esc(thErr(e))}</div>`; return; }
  if (S.tab !== 'vota') return;
  S.vSel = S.vSel || new Set();
  const L = F.latest || {}, A = F.auto || {}, sup = isSuper(), on = !!A.on;
  const devs = (F.devices || []).map(d => { const el = vEligible(d, L); return {...d, el, st: el[0] === 'ok' && d.cmd && d.cmd.status === 'done' ? ['ok', '✓ อัปเดตแล้ว · ' + ago(d.cmd.at)] : vStatus(d)}; });
  const keep = document.activeElement && document.activeElement.id;
  v.innerHTML = `<div class="steps">
      <div class="card"><div class="note" style="font-size:13px">เวอร์ชันบนเซิร์ฟเวอร์อัปเดต</div><div style="font:700 26px 'Chakra Petch';margin:2px 0">${esc(L.version || '—')}</div>
        <div class="note" style="font-size:12px">รุ่นที่มีไฟล์: ${(L.boards || []).map(b => esc(VBOARD[b] || b)).join(', ') || '—'}<br>ตรวจล่าสุด ${ago(L.fetched)} · ตรวจใหม่ทุก 30 นาที</div></div>
      <div class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b style="font:700 16px 'Chakra Petch'">อัปเดตอัตโนมัติ</b>
          <span class="st ${on ? 'ok' : ''}">${on ? 'เปิดอยู่' : 'ปิดอยู่'}</span><span class="sp" style="flex:1"></span>
          ${sup ? `<button type="button" class="btn${on ? '' : ' y'}" id="vAuto">${on ? 'ปิดอัปเดตอัตโนมัติ' : 'เปิดอัปเดตอัตโนมัติ'}</button>` : ''}</div>
        <div class="note" style="font-size:12px;margin-top:6px">โมดูลที่ออนไลน์ เปิดเครื่องมาแล้ว 3 นาที และจอดนิ่ง (0 RPM, 0 km/h) ครบ 5 นาที จะอัปเป็นเวอร์ชันบนเซิร์ฟเวอร์เอง · ลองได้ 1 ครั้งต่อโมดูลทุก 6 ชั่วโมง · ระบบตรวจทุก 5 นาที${A.at ? '<br>ตั้งค่าล่าสุด ' + dt(A.at) + (A.by ? ' โดย ' + esc(A.by) : '') : ''}${sup ? '' : '<br><b>เฉพาะ Super admin เปลี่ยนได้</b>'}</div></div>
      ${sup ? `<div class="card"><div class="note" style="font-size:13px">สั่งอัปเดตทันที: เลือกโมดูล แล้วกดอัปเดต</div><div class="act" style="margin-top:8px"><button class="btn" type="button" id="vAllOn">เลือกที่ออนไลน์และมีเวอร์ชันใหม่</button><button class="btn" type="button" id="vNone">ล้าง</button></div></div>` : ''}</div>
    <div class="list" id="vList">${devs.length ? devs.map(d => { const can = sup && d.el[0] === 'new';
      return `<div class="otaRow">${sup ? `<input type="checkbox" id="v_${d.id}" data-v="${d.id}" data-on="${d.online ? 1 : 0}"${can ? '' : ' disabled'}${can && S.vSel.has(d.id) ? ' checked' : ''} aria-label="เลือก ${esc(d.name || '')}">` : ''}
        <label for="v_${d.id}">${icon('votol')}<span class="main" style="flex:1;min-width:0"><span class="t" style="display:block;font-weight:600">${esc(d.name || '(ไม่มีชื่อ)')}</span>
        <span class="m" style="display:block;font-size:12px;color:var(--muted)"><span class="dot ${d.online ? 'on' : ''}"></span>${d.online ? 'ออนไลน์' + (d.rpm ? ' · กำลังวิ่ง' : '') : 'ออฟไลน์ · ' + ago(d.last)} · ${esc(d.email || 'ยังไม่จับคู่')} · ${esc(VBOARD[d.board] || d.board || '?')}</span>
        ${d.st ? `<span class="m" style="display:block;font-size:12px;margin-top:2px"><span class="st ${d.st[0]}" style="white-space:normal">${esc(d.st[1])}</span></span>` : ''}</span>
        <span class="r num" style="text-align:right">${esc(d.fw || '—')}<br><span class="st ${d.el[0] === 'new' ? 'run' : d.el[0]}" style="white-space:normal">${esc(d.el[1])}</span></span></label></div>`; }).join('') : '<div class="card empty">ยังไม่มีโมดูล VOTOL</div>'}</div>
    ${sup ? `<div class="card" style="margin-top:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center"><span class="note" style="flex:1 1 260px;font-size:13px">โมดูลจะดาวน์โหลดเองแล้วรีสตาร์ต (1–2 นาที) · ถ้ารถกำลังวิ่ง โมดูลจะปฏิเสธ · โมดูลที่ออฟไลน์ต้องกลับมาออนไลน์ภายใน 15 นาที · ค่าที่ตั้งไว้ไม่หาย</span><button type="button" class="btn y" id="vGo" disabled>อัปเดต</button></div>` : ''}`;
  if (keep && document.getElementById(keep)) document.getElementById(keep).focus();
  const boxes = () => [...v.querySelectorAll('[data-v]')].filter(b => !b.disabled);
  const sync = () => { S.vSel = new Set(boxes().filter(b => b.checked).map(b => b.dataset.v)); const n = S.vSel.size, g = $('#vGo');
    if (g) { g.disabled = !n; g.textContent = n ? `อัปเดต ${n} โมดูล เป็น ${L.version}` : 'อัปเดต'; } };
  boxes().forEach(b => b.onchange = sync); sync();
  if ($('#vAllOn')) $('#vAllOn').onclick = () => { boxes().forEach(b => b.checked = b.dataset.on === '1'); sync(); };
  if ($('#vNone')) $('#vNone').onclick = () => { boxes().forEach(b => b.checked = false); sync(); };
  if ($('#vAuto')) $('#vAuto').onclick = async () => {
    const want = !on;
    if (want && !confirm('เปิดอัปเดตอัตโนมัติ?\nโมดูล VOTOL ของลูกค้าทุกคนที่จอดนิ่งและออนไลน์ จะอัปเป็นเวอร์ชัน ' + (L.version || 'ล่าสุด') + ' เอง')) return;
    $('#vAuto').disabled = true;
    try { await rpc('admin_set_site_setting', {p_key: 'votol_auto_ota', p_value: {on: want}}); toast(want ? 'เปิดอัปเดตอัตโนมัติแล้ว' : 'ปิดอัปเดตอัตโนมัติแล้ว'); }
    catch (e) { toast(thErr(e), 1); }
    renderVota(v, true);
  };
  if ($('#vGo')) $('#vGo').onclick = () => {
    const ids = [...S.vSel]; if (!ids.length) return;
    const off = devs.filter(d => S.vSel.has(d.id) && !d.online).length;
    const c = document.createElement('div'); c.className = 'confirm';
    c.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="vcT"><h2 id="vcT" style="margin:0 0 8px;font:700 20px 'Chakra Petch'">อัปเดต ${ids.length} โมดูล เป็น ${esc(L.version)}?</h2><p class="note" style="font-size:14px">${off ? `ในนี้ออฟไลน์ ${off} โมดูล (ต้องออนไลน์ภายใน 15 นาที)<br>` : ''}ระหว่างอัปเดตโมดูลจะหยุดส่งข้อมูลชั่วคราว ห้ามถอดไฟ</p><div class="act" style="justify-content:flex-end"><button type="button" class="btn" id="vcNo">ยกเลิก</button><button type="button" class="btn y" id="vcYes">อัปเดตเลย</button></div></div>`;
    document.body.append(c); $('#vcNo').focus();
    $('#vcNo').onclick = () => c.remove();
    $('#vcYes').onclick = async () => { c.remove(); $('#vGo').disabled = true;
      try { const res = await rpc('admin_votol_bulk_ota', {p_ids: ids}); const ok = res.filter(r => r.ok).length;
        toast('ส่งคำสั่งอัปเดต ' + ok + ' โมดูล' + (ok < res.length ? ' · ไม่สำเร็จ ' + (res.length - ok) : ''), ok < res.length); S.vSel.clear(); }
      catch (e) { toast(thErr(e), 1); }
      renderVota(v, true);
    };
  };
  S.vTimer = setTimeout(() => { if (S.tab === 'vota' && !document.querySelector('.confirm')) renderVota(v, true); else if (S.tab === 'vota') S.vTimer = setTimeout(() => renderVota(v, true), 5000); }, 5000);
}

