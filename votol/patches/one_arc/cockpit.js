function renderTrackCockpit({speed,rpm,volt,amp,max=120}={}){
  const F=Number.isFinite,live=[speed,rpm,volt,amp].some(F),box=$('tcCockpit'),top=max>0?max:120;
  if(box.dataset.live!==String(live))box.dataset.live=String(live);
  const put=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t};
  const num=(id,v,d,u)=>{const el=$(id),t=F(v)?v.toFixed(d)+'<small>'+u+'</small>':'—';if(el.dataset.h!==t){el.dataset.h=t;el.innerHTML=t}};
  const bar=(id,p,c)=>{$(id).style.cssText='width:'+Math.max(0,Math.min(100,p||0)).toFixed(1)+'%;background:'+c};
  const word=(id,t,c)=>{put(id,t);$(id).style.color=c};
  if(!$('cpaTicks').childElementCount){let h='';const n=6;for(let i=0;i<=n;i++){const a=Math.PI*(1+i/n);h+='<text class="tk" text-anchor="middle" x="'+(480+436*Math.cos(a)).toFixed(0)+'" y="'+(490+430*Math.sin(a)).toFixed(0)+'">'+Math.round(top*i/n)+'</text>'}$('cpaTicks').innerHTML=h}
  const r=F(speed)?Math.min(1,Math.max(0,speed/top)):0;$('cpaArc').style.strokeDasharray=(100*r).toFixed(2)+' 200';$('cpaG').classList.toggle('hot',r>.9);
  put('cpaSpd',F(speed)?speed.toFixed(0):'—');put('cpaRpm',F(rpm)?rpm.toFixed(0):'—');put('tcSource',live?'ข้อมูลสด':'รอข้อมูลจากโมดูล');
  put('cpaGear',live&&{L:'ช้า',M:'กลาง',H:'เร็ว',S:'สปอร์ต'}[cpX.gear]||'—');
  const back=F(amp)&&amp<-1,m=!live?['รอข้อมูล','#A9B0B8']:back?['ชาร์จกลับ','#4ADE97']:F(speed)&&speed>=2?['กำลังวิ่ง','#4ADE97']:['จอดนิ่ง','#F6F7F8'];word('cpaMode',m[0],m[1]);
  const kw=F(volt)&&F(amp)?Math.abs(volt*amp/1000):null;num('cpaKw',kw,1,'kW');put('cpaAmpL',back?'ชาร์จกลับ':'กำลังที่ใช้');put('cpaAmp',F(amp)?amp.toFixed(0)+' A':'');put('cpaVolt',F(volt)?volt.toFixed(1)+' V':'');
  bar('cpaAmpB',F(amp)?Math.abs(amp)/200*(back?400:100):0,back?'#4ADE97':'#FF6A1A');
  const soc=live&&F(cpX.soc)?cpX.soc:null,sc=soc==null?'#4ADE97':soc<15?'#FF6B6B':soc<30?'#FFC23D':'#4ADE97';num('cpaSoc',soc,0,'%');bar('cpaSocB',soc,sc);word('cpaSocW',soc==null?'':soc<15?'ใกล้หมด':soc<30?'เหลือน้อย':'ปกติ',sc);
  const heat=(id,v,warn,bad,end)=>{const x=live&&F(v)?v:null,c=x==null?'#4ADE97':x>=bad?'#FF6B6B':x>=warn?'#FFC23D':'#4ADE97';num(id,x,0,'°C');bar(id+'B',(x??0)/end*100,c);word(id+'W',x==null?'':x>=bad?'ร้อนเกินไป':x>=warn?'เริ่มอุ่น':'ปกติ',c)};
  heat('cpaTm',cpX.tm,90,120,140);heat('cpaTc',cpX.tc,70,90,120);
}
