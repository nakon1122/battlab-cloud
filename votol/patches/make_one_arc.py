# Cloud VOTOL page in the "one arc" look (design 1). Builds votol/patches/one_arc.json: [find, replace] pairs,
# each find occurs exactly once in the live page. python3 votol/patches/make_one_arc.py <live copy> <output page>
import base64, json, re, sys
from pathlib import Path
D = Path(__file__).parent / 'one_arc'
s = open(sys.argv[1], encoding='utf-8').read()
P = 'html[data-tpl]'
def scope(css):  # every rule beats the older style blocks of the page
    out = []
    for ln in css.splitlines():
        ln = ln.strip()
        if not ln or ln.startswith('/*'): continue
        m = re.match(r'^([^@{}][^{]*)\{', ln)
        if m:
            sel = [P if x.strip() == ':root' else P + ' ' + x.strip() for x in re.split(r',(?![^(]*\))', m.group(1))]
            ln = ','.join(sel) + ln[m.end() - 1:]
        out.append(ln)
    return '\n'.join(out)
font = base64.b64encode((D / 'digits.woff').read_bytes()).decode()
css = '<style id="oneArc">\n@font-face{font-family:VNum;font-weight:800;src:url(data:font/woff;base64,' + font + ')}\n@keyframes oaSpin{to{transform:rotate(1turn)}}\n' + scope((D / 'style.css').read_text()) + '\n</style>\n'
def between(a, b, off=0):
    i = s.index(a); j = s.index(b, i + 1) + off; return s[i:j]
def rd(n): return (D / n).read_text().strip()
pairs = []
def rep(find, new):
    assert s.count(find) == 1, (s.count(find), find[:80]); pairs.append([find, new])
rep('<header class="module-header">', css + '<header class="module-header">')
rep(between('<section id="tcCockpit"', '</section>', 10), rd('cockpit.html'))
f = between('function renderTrackCockpit(', '\n}\n', 2); rep(f, rd('cockpit.js'))
rep(between('<div id="cloud-tune" class="cloud-view" hidden>', '</dialog></div>', 15), rd('tune.html'))
rep(between('function ctRender(){', "setInterval(()=>{if(!$('cloud-tune').hidden)"), rd('tune.js') + '\n')
rep("$('ctMsg').textContent='ส่งคำสั่งแล้ว · โมดูลจะทำภายในไม่กี่วินาที';return true;", "$('ctMsg').textContent=cmd==='params_write'?'':'ส่งคำสั่งแล้ว รอโมดูลสักครู่';return true;")
rep("catch(e){$('ctMsg').textContent=e.message||'ส่งคำสั่งไม่สำเร็จ';return false;}\n  finally{CT.busy=false;", "catch(e){$('ctMsg').textContent=ctSay(e.payload?.message||e.message)||'ส่งคำสั่งไม่สำเร็จ';return false;}\n  finally{CT.busy=false;")
for a, b in [('<b><span aria-hidden="true">☁</span> ESP32 → CLOUD</b>', '<b>Cloud</b>'), ('<b><span aria-hidden="true">◉</span> WI-FI</b>', '<b>Wi-Fi</b>'), ('<b><span aria-hidden="true">⇄</span> UART</b>', '<b>กล่อง</b>'),
             ('<span class="tt-title">DRAG · TELEMETRY <b', '<span class="tt-title">ระยะวิ่ง <b'), ('<small class="tt-k">ELAPSED · เวลา</small>', '<small class="tt-k">เวลา</small>'),
             ('<small class="tt-k">SPEED</small>', '<small class="tt-k">ความเร็ว</small>'), ('<small class="tt-k">DIST</small>', '<small class="tt-k">ระยะทาง</small>'), ('<small class="tt-k">TIMING TOWER · ช่วงเวลา</small>', '<small class="tt-k">เวลาแต่ละช่วง</small>'),
             ('<h2>TRACE · <span', '<h2>กราฟรอบวิ่ง <span'), ('<small class="tt-k">THROTTLE · คันเร่ง</small>', '<small class="tt-k">คันเร่ง</small>'), ('<small class="tt-k">CURRENT</small>', '<small class="tt-k">กระแส</small>'), ('<small class="tt-k">VOLT</small>', '<small class="tt-k">แรงดัน</small>'),
             ('<small class="tt-k">THROTTLE</small>', '<small class="tt-k">คันเร่ง</small>'), ('<h2>RUN LOG · ประวัติ</h2>', '<h2>ประวัติรอบวิ่ง</h2>')]: rep(a, b)
rep("$('ttCode').textContent={RUN:'LIVE RUN',DONE:'FINISH',ARMED:'ARMED',READY:'READY',ABORTED:'STOPPED',IDLE:'IDLE'}[st]||'STANDBY';", "$('ttCode').textContent={RUN:'กำลังจับเวลา',DONE:'จบรอบแล้ว',ARMED:'จอดให้นิ่ง',READY:'พร้อม ออกตัวได้',ABORTED:'หยุดก่อนครบ'}[st]||'ยังไม่ได้จับเวลา';")
rep('<span class="tt-code" id="ttCode">STANDBY</span>', '<span class="tt-code" id="ttCode">ยังไม่ได้จับเวลา</span>')
if s.count("'—.———'") == 1: rep("'—.———'", "'—'")
IC = {'overview': ('หน้าปัด', '<path d="M4 18a9 9 0 1 1 16 0M12 14l4-5"/>'), 'drag': ('จับเวลา', '<path d="M5 21V4h13l-3 4 3 4H5"/>'), 'history': ('ประวัติ', '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>'),
      'link': ('เชื่อมต่อ', '<path d="M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0"/><circle cx="12" cy="17.5" r="1.5"/>'), 'tune': ('จูนกล่อง', '<path d="M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3M3 13h4M10 9h4M17 15h4"/>'),
      'firmware': ('อัปเดต', '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}
rep(between('<nav class="cloud-dock"', '</nav>', 6), '<nav class="cloud-dock" aria-label="เมนู Cloud">' + ''.join(f'<button data-cloud="{k}" class="cp-ic" aria-pressed="{"true" if k == "overview" else "false"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>{n}</button>' for k, (n, d) in IC.items()) + '</nav>')
o = s
for a, b in pairs: assert o.count(a) == 1, a[:60]; o = o.replace(a, b)
json.dump({'name': 'one-arc', 'v': 1, 'patch': pairs}, open(D.parent / 'one_arc.json', 'w'), ensure_ascii=False)
open(sys.argv[2], 'w', encoding='utf-8').write(o)
print(len(pairs), 'pairs', len(s), '->', len(o))
