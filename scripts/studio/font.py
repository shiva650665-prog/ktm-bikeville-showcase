"""Turns Saira Black into the outline JSON that three.js extrudes into 3D letters."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.basePen import BasePen
class P(BasePen):
    def __init__(s, gs): super().__init__(gs); s.o=[]
    def _moveTo(s,p): s.o+=['m',*p]
    def _lineTo(s,p): s.o+=['l',*p]
    def _qCurveToOne(s,c,p): s.o+=['q',*p,*c]
    def _curveToOne(s,a,b,p): s.o+=['b',*p,*a,*b]
src,out,wdth=sys.argv[1],sys.argv[2],float(sys.argv[3])
f=instancer.instantiateVariableFont(TTFont(src),{'wght':900,'wdth':wdth},overlap=instancer.OverlapMode.REMOVE if False else True)
gs=f.getGlyphSet(); cm=f.getBestCmap(); G={}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -.":
    n=cm[ord(ch)]; p=P(gs); gs[n].draw(p)
    G[ch]={'ha':gs[n].width,'o':' '.join(str(round(v)) if not isinstance(v,str) else v for v in p.o)}
json.dump({'glyphs':G,'familyName':'Saira','ascender':f['hhea'].ascent,'descender':f['hhea'].descent,'underlinePosition':0,'underlineThickness':0,'boundingBox':{'xMin':0,'xMax':1000,'yMin':-200,'yMax':900},'resolution':f['head'].unitsPerEm,'original_font_information':{}},open(out,'w'))
print(out,f['head'].unitsPerEm,len(G))
