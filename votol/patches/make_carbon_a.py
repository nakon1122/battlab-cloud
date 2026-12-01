# Builds votol/patches/carbon_a.json: [find, replace] pairs that turn the cloud dashboard
# (Track Carbon) into the module's "A · Carbon Racing" look. The same pairs are applied to the
# live votol.battlab.net/index.html at deploy time (each find must occur exactly once).
import json,sys
old=open(sys.argv[1]).read()
L=old.split('\n')
i=next(k for k,l in enumerate(L) if '<section id="tcCockpit"' in l)
sec_start=L[i].index('<section id="tcCockpit"')
j=next(k for k in range(i,len(L)) if L[k].endswith('</section>'))
find_sec=L[i][sec_start:]+'\n'+'\n'.join(L[i+1:j+1])
a=next(k for k,l in enumerate(L) if l.startswith('function renderTrackCockpit('))
b=next(k for k in range(a,len(L)) if L[k]=='}')
find_fn='\n'.join(L[a:b+1])
CSS=open(sys.argv[2]).read()
new_sec='<section id="tcCockpit" class="cpa" data-live="false" aria-label="VOTOL dashboard">'+CSS+open(sys.argv[3]).read().strip()+'</section>'
new_fn=open(sys.argv[4]).read().strip()
find_x='  // firmware 1.7.3+: 0.2 s samples'
new_x='  cpX={soc:board?p.soc:null,tc:board?p.controller_temp_c:null,tm:board?p.motor_temp_c:null,gear:board?p.gear:null};\n'+find_x
patch=[[find_sec,new_sec],[find_fn,new_fn],[find_x,new_x]]
s=old
for f,n in patch:
    assert s.count(f)==1,f[:60]; s=s.replace(f,n)
json.dump({"name":"carbon-a","v":1,"patch":patch},open('votol/patches/carbon_a.json','w'),ensure_ascii=False)
open(sys.argv[5],'w').write(s)
print('ok',len(s))
