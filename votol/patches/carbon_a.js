let cpX={};
function renderTrackCockpit({speed,rpm,volt,amp,max=120}={}){
  const live=[speed,rpm,volt,amp].some(Number.isFinite),box=$('tcCockpit'),F=Number.isFinite;
  if(box.dataset.live!==String(live))box.dataset.live=String(live);
  const src=live?'ข้อมูลสด':'รอข้อมูล';if($('tcSource').textContent!==src)$('tcSource').textContent=src;
  if(!$('cpaTicks').childElementCount){let h='';const n=12;for(let i=0;i<=n;i++){const a=(135+270*i/n)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),mj=i%2==0,r2=mj?102:108;
    h+=`<line x1="${150+114*c}" y1="${150+114*s}" x2="${150+r2*c}" y2="${150+r2*s}" stroke="${mj?'#C9CDD2':'#5A6068'}" stroke-width="2"/>`;
    if(mj)h+=`<text x="${150+90*c}" y="${154+90*s}" fill="#8A9098" font-size="11" text-anchor="middle" font-family="Chakra Petch,monospace">${Math.round(max*i/n)}</text>`}$('cpaTicks').innerHTML=h}
  const set=(id,v,d,u)=>{const el=$(id),t=F(v)?v.toFixed(d)+(u?'<small>'+u+'</small>':''):'—';if(el.innerHTML!==t)el.innerHTML=t};
  const r=F(speed)?Math.min(1,Math.max(0,speed/(max>0?max:120))):0;
  $('cpaArc').style.strokeDasharray=(75*r).toFixed(2)+' 100';$('cpaArc').classList.toggle('zero',r<.005);$('cpaG').classList.toggle('hot',r>.9);
  $('cpaSpd').textContent=F(speed)?speed.toFixed(0):'—';$('cpaRpm').textContent=F(rpm)?rpm.toFixed(0):'—';
  [...$('cpaGears').children].forEach(i=>i.classList.toggle('on',live&&cpX.gear===i.textContent));
  const kw=F(volt)&&F(amp)?volt*amp/1000:null,ma=200,a=F(amp)?amp:0;
  $('cpaPw').style.width=Math.min(50,Math.max(0,a)/ma*50)+'%';$('cpaRg').style.width=Math.min(50,Math.max(0,-a)/(ma/4)*50)+'%';
  const m=$('cpaMode');m.textContent=F(kw)?(a<0?'ชาร์จกลับ':a>ma*.5?'เร่ง':'ขับปกติ')+' · '+kw.toFixed(1)+' kW':'';m.style.color=a<0?'#34D399':'#FF6A1A';
  set('cpaVolt',volt,1,'V');set('cpaAmp',amp,0,'A');set('cpaKw',kw,1,'kW');$('cpaAmpL').textContent=a<0?'ชาร์จกลับ':'กระแส';$('cpaAmp').style.color=a<0?'#34D399':'';
  $('cpaAmpB').style.cssText='width:'+(F(amp)?Math.min(100,Math.abs(a)/ma*100):0)+'%;background:'+(a<0?'#34D399':'#FF6A1A');
  const soc=live&&F(cpX.soc)?cpX.soc:null,tc=live&&F(cpX.tc)?cpX.tc:null,tm=live&&F(cpX.tm)?cpX.tm:null;
  set('cpaSoc',soc,0,'%');$('cpaSocB').style.width=(soc??0)+'%';$('cpaSocB').style.background=soc!=null&&soc<15?'#FF4D6A':'#34D399';
  set('cpaTc',tc,0,'°C');set('cpaTm',tm,0,'°C');$('cpaTcB').style.width=Math.min(100,(tc??0)/120*100)+'%';$('cpaTmB').style.width=Math.min(100,(tm??0)/140*100)+'%';
}
