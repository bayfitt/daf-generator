from pathlib import Path
from base64 import b64encode
ROOT=Path(__file__).resolve().parent
FONTS={'serif':('Noto',[('NotoSerifHebrew-VF.ttf','100 900')]),'sans':('DafSans',[('NotoSansHebrew-Regular.ttf','100 599'),('NotoSansHebrew-Bold.ttf','600 900')]),'rashi':('DafRashi',[('NotoRashiHebrew-Regular.ttf','100 599'),('NotoRashiHebrew-Bold.ttf','600 900')])}
def fontfaces(*keys):
 return ''.join('@font-face{font-family:'+FONTS[k][0]+';src:url(data:font/ttf;base64,'+b64encode((ROOT/'assets'/name).read_bytes()).decode()+');font-weight:'+weight+';font-display:block}' for k in keys for name,weight in FONTS[k][1])
def controls(css=True,js=True):
 return (Path(ROOT/'typography-controls.css').read_text() if css else '')+(Path(ROOT/'typography-controls.js').read_text() if js else '')
