"""Cloud tune / BMS settings: stop the auto refresh from overwriting a number the user is typing."""
import json, sys
PAIRS = [
 # --- controller tune ---
 ("function ctSet(i,r){const d=CT.snap.defs[i];r=ctClamp(d,r);if(r===ctOrig(i))CT.edits.delete(i);else CT.edits.set(i,r);ctRender();}",
  "function ctSet(i,r,quiet){const d=CT.snap.defs[i];r=ctClamp(d,r);if(r===ctOrig(i))CT.edits.delete(i);else CT.edits.set(i,r);if(!quiet)ctRender();}"),
 ("function bmSet(i,v){const d=BM.snap.defs[i];v=Math.round(v/d[5])*d[5];v=+v.toFixed(d[6]);if(Math.abs(v-bmOrig(i))<1e-6)BM.edits.delete(i);else BM.edits.set(i,v);bmRenderSet();}",
  "function bmSet(i,v,quiet){const d=BM.snap.defs[i];v=Math.round(v/d[5])*d[5];v=+v.toFixed(d[6]);if(Math.abs(v-bmOrig(i))<1e-6)BM.edits.delete(i);else BM.edits.set(i,v);if(!quiet)bmRenderSet();}"),
 ("const box=$('ctGroups'),focus=document.activeElement?.dataset?.i;\n  box.replaceChildren(",
  "const box=$('ctGroups'),focus=document.activeElement?.dataset?.i,editing=focus!=null&&box.contains(document.activeElement);\n  if(!editing)box.replaceChildren("),
 ("  if(focus!=null)box.querySelector('input[data-i=\"'+focus+'\"]')?.focus();\n", ""),
 ("mi.onclick=()=>ctSet(i,v-d[5]);", "mi.onclick=()=>ctSet(i,ctVal(i)-d[5]);"),
 ("pl.onclick=()=>ctSet(i,v+d[5]);", "pl.onclick=()=>ctSet(i,ctVal(i)+d[5]);"),
 ("inp.dataset.i=i;inp.onchange=()=>{const x=parseFloat(inp.value);if(Number.isFinite(x))ctSet(i,ctRaw(d,x));else ctRender();};",
  "inp.dataset.i=i;inp.onkeydown=e=>{if(e.key==='Enter')inp.blur();};inp.onchange=()=>{const x=parseFloat(inp.value);if(Number.isFinite(x))ctSet(i,ctRaw(d,x),1);inp.value=ctShown(d,ctVal(i));$('ctBar').hidden=!CT.edits.size;$('ctCount').textContent='แก้ไข '+CT.edits.size+' ค่า';};"),
 ("$('ctAdv').onchange=ctRender;",
  "$('ctAdv').onchange=ctRender;\n$('ctGroups').addEventListener('focusout',()=>setTimeout(()=>{if(!$('ctGroups').contains(document.activeElement))ctRender();},0));"),
 # --- BMS settings ---
 ("const focus=document.activeElement?.dataset?.bi;\n  $('bmGroups').replaceChildren(",
  "const focus=document.activeElement?.dataset?.bi,editing=focus!=null&&$('bmGroups').contains(document.activeElement);\n  if(!editing)$('bmGroups').replaceChildren("),
 ("  if(focus!=null)$('bmGroups').querySelector('input[data-bi=\"'+focus+'\"]')?.focus();\n", ""),
 ("mi.onclick=()=>bmSet(i,v-d[5]);", "mi.onclick=()=>bmSet(i,bmVal(i)-d[5]);"),
 ("pl.onclick=()=>bmSet(i,v+d[5]);", "pl.onclick=()=>bmSet(i,bmVal(i)+d[5]);"),
 ("inp.onchange=()=>{const x=parseFloat(inp.value);if(Number.isFinite(x))bmSet(i,x);else bmRenderSet();};",
  "inp.onkeydown=e=>{if(e.key==='Enter')inp.blur();};inp.onchange=()=>{const x=parseFloat(inp.value);if(Number.isFinite(x))bmSet(i,x,1);inp.value=bmFix(d,bmVal(i));$('bmBar').hidden=!BM.edits.size;};"),
 ("setInterval(()=>{if(!$('cloud-bms').hidden){bmRender();bmRenderSet();}},1000);",
  "setInterval(()=>{if(!$('cloud-bms').hidden){bmRender();bmRenderSet();}},1000);\n$('bmGroups').addEventListener('focusout',()=>setTimeout(()=>{if(!$('bmGroups').contains(document.activeElement))bmRenderSet();},0));"),
]
if __name__ == "__main__":
    if sys.argv[1] == "--json":
        json.dump([{"find": a, "replace": b} for a, b in PAIRS], open(sys.argv[2], "w"), ensure_ascii=False); sys.exit()
    p = sys.argv[1]; s = open(p, encoding="utf-8").read()
    for a, b in PAIRS:
        n = s.count(a); assert n == 1, (n, a[:80]); s = s.replace(a, b)
    open(p, "w", encoding="utf-8").write(s); print("patched", len(PAIRS))
