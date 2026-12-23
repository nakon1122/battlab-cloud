// Cloud VOTOL page against a fake Cloud + module: look, tuning, step-by-step save. node votol/test/one_arc_test.js <page> [shot dir]
const { chromium } = require('playwright'); const fs = require('fs');
const page = fs.readFileSync(process.argv[2], 'utf8'), out = process.argv[3];
let fails = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); fails++ } else console.log('ok  ', m) };
const D = [['Battery', 'Overvoltage', 'V', 1, 1, 100, 2000], ['Battery', 'Undervoltage', 'V', 1, 1, 100, 2000], ['Battery', 'Busbar current', 'A', 0, 1, 0, 1000], ['Battery', 'Phase current', 'A', 0, 1, 0, 2000], ['3-Speed', 'Low speed', '%', 0, 1, 0, 100], ['3-Speed', 'Mid speed', '%', 0, 1, 0, 100], ['Motor', 'Pole pairs', '', 0, 1, 1, 64, true], ['Throttle', 'Start voltage', 'V', 2, 1, 0, 255, false, 3], ['Throttle', 'Rate of rise', '', 0, 1, 0, 255]];
const defs = D.map((d, i) => [i, d[0], d[1], d[2], d[3], d[4], d[5], d[6], !!d[7], d[8] || 1]);
const iso = ms => new Date(Date.now() + (ms || 0)).toISOString();
(async () => {
  const b = await chromium.launch();
  async function run(name, vp, o, fn) {
    console.log('-- ' + name);
    const S = { v: [900, 600, 180, 450, 45, 80, 4, 50, 40], at: iso(-60000), cmds: [], kind: 1, msg: 'Read OK', rpm: 0, amp: 49, kmh: 62, sent: [] };
    const ctx = await b.newContext({ viewport: vp }), p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGE ERROR', e.message); fails++ });
    const snap = () => ({ have: true, busy: false, when: '18:20', sum: S.v.reduce((a, x) => a + x, 0), msg: S.msg, kind: S.kind, stopped: true, linked: true, cloudTune: o.cloudTune !== false, defs, fields: S.v.map((x, i) => [i, x, x]), backups: [[4, '03 Nov 18:20', 1]], prof: null });
    await p.route('**/*', async r => {
      const u = new URL(r.request().url()), J = x => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
      if (u.pathname === '/' && u.hostname.startsWith('votol')) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: page });
      if (u.pathname.includes('supabase.min')) return r.fulfill({ contentType: 'text/javascript', body: `const SS={access_token:'x',refresh_token:'y',expires_at:Date.now()/1000+9999,user:{id:'u',email:'a@b.c'}};window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:SS}}),onAuthStateChange:f=>{setTimeout(()=>f('INITIAL_SESSION',SS),10);return{data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({}),refreshSession:async()=>({data:{session:SS}})}})}` });
      if (u.pathname.endsWith('.js')) return r.fulfill({ contentType: 'text/javascript', body: '' });
      if (r.request().method() === 'OPTIONS') return J({});
      if (u.pathname.includes('site_settings')) return J([{ value: { active: 'carbon' } }]);
      if (u.pathname.endsWith('votol_devices')) return J([{ id: 'd1', label: 'รถคันที่ 1', display_name: 'รถคันที่ 1', created_at: iso(-1e9) }]);
      if (u.pathname.endsWith('votol_telemetry')) { const n = +u.searchParams.get('limit'); return J(Array.from({ length: Math.min(n, 60) }, (_, k) => ({ rpm: S.rpm, received_at: iso(-k * 1000), payload: { controller_connected: true, connected: true, speed_kmh: S.kmh, voltage: 78.4, current: S.amp, soc: 85, controller_temp_c: 42, motor_temp_c: 95, gear: 'H', firmware: 'VOTOL Monitor 1.9.9', board: 's3', controller: true, wifi_rssi: -55 } }))) }
      if (u.pathname.endsWith('votol_events')) return J((u.searchParams.get('code') || '').includes('params') ? [{ received_at: S.at, detail: snap() }] : []);
      if (u.pathname.endsWith('votol_send_command')) { const q = JSON.parse(r.request().postData()); S.sent.push(q); if (o.reject) return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ message: o.reject }) });
        const c = { cmd: q.p_cmd, status: 'queued', created_at: iso(), result: null }; S.cmds.unshift(c);
        setTimeout(() => { if (o.fail) { c.status = 'failed'; c.result = o.fail } else { c.status = 'done'; c.result = 'writing'; setTimeout(() => { let bad = 0; for (const [i, x] of q.p_args.set || []) { const w = o.limit && i in o.limit ? Math.min(x, o.limit[i]) : x; if (w !== x) bad++; S.v[i] = w } S.kind = bad ? 2 : 1; S.msg = bad ? 'Read-back differs: not all values accepted' : 'Written and verified OK'; S.at = iso() }, 1800) } }, 1500); return J({ id: 1 }) }
      if (u.pathname.endsWith('votol_commands')) return J(S.cmds);
      return J([]);
    });
    await p.goto('https://votol.battlab.net/'); await p.waitForTimeout(2500); await fn(p, S); await ctx.close();
  }
  const PC = { width: 1440, height: 900 }, PH = { width: 390, height: 844 };
  const type = async (p, i, v) => { const x = p.locator(`#ctGroups input[data-i="${i}"]`); await x.click(); await x.press('Control+a'); await p.keyboard.type(v, { delay: 40 }) };
  const shot = (p, n) => out ? p.screenshot({ path: out + '/' + n + '.png' }) : 0;
  await run('computer: dashboard, typing, save', PC, {}, async (p, S) => {
    ok(await p.locator('#cpaSpd').textContent() === '62' && (await p.locator('#cpaMode').innerText()) === 'กำลังวิ่ง' && (await p.locator('#cpaTmW').innerText()) === 'เริ่มอุ่น', 'dashboard shows 62, riding, motor getting warm'); await shot(p, 'cl_dash');
    await p.click('[data-cloud=drag]'); await p.waitForTimeout(400); await shot(p, 'cl_drag'); await p.click('[data-cloud=link]'); await p.waitForTimeout(300); await shot(p, 'cl_link'); await p.click('[data-cloud=firmware]'); await p.waitForTimeout(300); await shot(p, 'cl_fw');
    S.kmh = 0; S.amp = 0; await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); ok(await p.locator('.oa-row').count() === 7, 'often-changed list: 7 rows');
    const x = p.locator('#ctGroups input[data-i="2"]'); await x.click(); await x.press('Control+a'); await p.keyboard.type('1'); await p.waitForTimeout(3200); await p.keyboard.type('95'); await p.waitForTimeout(400);
    ok(await x.inputValue() === '195', 'refreshes do not disturb slow typing: ' + await x.inputValue()); await type(p, 0, '90.5'); await shot(p, 'cl_tune');
    await p.click('#ctWrite'); ok((await p.locator('#ctDiff').innerText()).includes('195 A'), 'one click right after typing opens the confirm box'); await shot(p, 'cl_confirm');
    await p.click('#ctGo'); await p.waitForTimeout(1000); await shot(p, 'cl_saving'); await p.waitForFunction(() => document.getElementById('ctHead').textContent.startsWith('บันทึกแล้ว'), null, { timeout: 15000 }).catch(() => 0);
    ok((await p.locator('#ctHead').innerText()) === 'บันทึกแล้ว 2 ค่า' && S.v[2] === 195 && S.v[0] === 905, 'result: ' + await p.locator('#ctHead').innerText()); await p.click('#ctGo'); ok(await p.locator('#ctBar').isHidden(), 'nothing left to save'); });
  await run('controller refuses one value', PC, { limit: { 3: 400 } }, async (p, S) => { S.kmh = 0; await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); await type(p, 3, '500'); await type(p, 2, '150'); await p.click('#ctWrite'); await p.click('#ctGo'); await p.waitForTimeout(9000);
    const t = await p.locator('#ctDiff').innerText(); ok((await p.locator('#ctHead').innerText()).includes('ไม่รับ') && t.includes('แรงบิดมอเตอร์') && t.includes('400 A') && !t.includes('กระแสสูงสุดจากแบต'), 'only the refused value is named'); await shot(p, 'cl_refused'); await p.click('#ctNo'); ok(await p.locator('.oa-row.ch').count() === 0, 'use controller values'); });
  await run('module says no / Cloud says no / switched off', PC, { fail: 'Stop the bike first (0 RPM)' }, async p => { await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); await type(p, 2, '150'); await p.click('#ctWrite'); await p.click('#ctGo'); await p.waitForTimeout(5000); ok((await p.locator('#ctDiff').innerText()).includes('จอดรถให้นิ่ง') && await p.locator('.oa-row.ch').count() === 1, 'reason in Thai, value kept'); });
  await run('cloud refuses', PC, { reject: 'module is offline' }, async p => { await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); await type(p, 2, '150'); await p.click('#ctWrite'); await p.click('#ctGo'); await p.waitForTimeout(1500); ok((await p.locator('#ctHead').innerText()) === 'ยังไม่ได้บันทึก', 'refused at once: ' + (await p.locator('#ctDiff').innerText()).split('\n').pop()); });
  await run('cloud tuning off on the module', PC, { cloudTune: false }, async p => { await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); await type(p, 2, '150'); ok(await p.locator('#ctWrite').isDisabled() && (await p.locator('#ctCount').innerText()).includes('ต้องเปิด'), 'the bar says why saving is locked'); });
  await run('phone', PH, {}, async (p, S) => { await shot(p, 'cm_dash'); S.kmh = 0; await p.click('[data-cloud=tune]'); await p.waitForTimeout(1200); await type(p, 2, '195'); await p.waitForTimeout(300); await shot(p, 'cm_tune'); ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 391, 'no sideways scrolling on a phone'); await p.click('#ctWrite'); await p.waitForTimeout(200); await shot(p, 'cm_confirm'); });
  await b.close(); console.log(fails ? fails + ' FAILED' : 'one_arc_test: all passed'); process.exit(fails ? 1 : 0);
})();
