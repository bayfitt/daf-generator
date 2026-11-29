from base64 import b64encode
from pathlib import Path
import json
from typography_assets import fontfaces,controls
root=Path(__file__).resolve().parent
read=lambda filename:(root/filename).read_text(encoding='utf-8')
inline=lambda value:json.dumps(value,ensure_ascii=False).replace('<','\\u003c')
font=lambda name:b64encode((root/'assets'/name).read_bytes()).decode()
D=json.loads(read('assets/sample.json'))
bank={k+':'+str(i):[] for k in ['main',*D['available']] for i in range(len(D[k]['parts']))}
bank['main:0']=[{'heading':'Mishnah','text':'From when may one recite the evening Shema? From the time the priests enter to eat their sacred portions, until the end of the first watch, according to Rabbi Eliezer.'}]
bank['main:1']=[{'text':'The Sages say: until midnight. Rabban Gamliel says: until dawn.'}]
mapping={}
roman={'קורין':'korin','את':'et','שמע':'shema','בערבין':'ba’arvin','משעה':'misha’a','שהכהנים':'shehakohanim','נכנסים':'nikhnasim','לאכול':'le’ekhol'}
for k in ['main',*D['available']]:
 for i,p in enumerate(D[k]['parts']):
  mapping[k+':'+str(i)]=[roman.get(t.strip('.,:;!?')) for t in p['text'].split()]
subs={
'__DATA__':inline(D),'__DAF_FONTS__':fontfaces('serif','sans','rashi'),
'__TYPE_CSS__':controls(js=False),'__TYPE_JS__':controls(css=False),
'__MIRRORCSS__':read('mirror.css').replace('__LATIN__',font('NotoSerif-Regular.ttf')).replace('__LATIN_BOLD__',font('NotoSerif-Bold.ttf')),
'__MIRRORJS__':read('mirror.js').replace('__ENGLISH__',inline({'bank':bank,'splits':{}})),
'__TRANSLIT_JS__':read('translit.js').replace('__WORD_MAP__',inline(mapping))}
s=read('template.html')
for k,v in subs.items(): s=s.replace(k,v)
(root/'Berakhot 2a - Generated Daf Demo.html').write_text(s,encoding='utf-8')
