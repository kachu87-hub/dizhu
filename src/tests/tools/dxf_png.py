# DXF 轉 PNG 預覽（README 截圖用）：python3 dxf_png.py 輸入.dxf 輸出.png；需要 pip install ezdxf matplotlib，與文泉驛正黑字型
import sys, re, io, ezdxf, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from ezdxf.addons.drawing import RenderContext, Frontend
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, BackgroundPolicy
from ezdxf.fonts import fonts
raw = open(sys.argv[1], encoding='utf8', errors='replace').read()
raw = re.sub(r'\\U\+([0-9A-Fa-f]{4})', lambda m: chr(int(m.group(1), 16)), raw)
doc = ezdxf.read(io.StringIO(raw))
for st in doc.styles: st.dxf.font = 'wqy-zenhei.ttc'
msp = doc.modelspace()
fig = plt.figure(figsize=(14, 7.5), dpi=130); ax = fig.add_axes([0, 0, 1, 1])
Frontend(RenderContext(doc), MatplotlibBackend(ax), config=Configuration(background_policy=BackgroundPolicy.BLACK)).draw_layout(msp, finalize=True)
fig.savefig(sys.argv[2], facecolor='black')
