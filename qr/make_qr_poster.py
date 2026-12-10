# 横4×縦3(A4横12枚)で1枚の大きなQRポスターを作る。各ページの外側10mmは切り落として突き合わせる。
import qrcode, sys
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
URL = sys.argv[1] if len(sys.argv) > 1 else 'https://smtb-app-2026018857.netlify.app'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'qr-poster-4x3.pdf'
pdfmetrics.registerFont(TTFont('JP', r'C:\Windows\Fonts\meiryo.ttc', subfontIndex=0))
pdfmetrics.registerFont(TTFont('JPB', r'C:\Windows\Fonts\meiryob.ttc', subfontIndex=0))
PW, PH, M = 210*mm, 297*mm, 8*mm           # A4縦・外側の切り落とし幅
CW, CH = PW-2*M, PH-2*M                    # 1枚の有効面 194×281mm
COLS, ROWS = 4, 3
W, H = COLS*CW, ROWS*CH                    # 全体 776×843mm(ほぼ正方形)
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0, box_size=1)
q.add_data(URL); q.make(fit=True); mat = q.get_matrix(); n = len(mat)
QUIET = 0; unit = W/(n+2*QUIET)            # QR(余白2マス込み)を横幅いっぱいに
OY = (H-W)/2                               # 縦の余りは上下に等分

def poster(c):
    c.setFillGray(1); c.rect(0, 0, W, H, stroke=0, fill=1)
    c.setFillGray(0)
    for r, row in enumerate(mat):
        for k, v in enumerate(row):
            if v: c.rect((QUIET+k)*unit, H-OY-(QUIET+r+1)*unit, unit+0.05, unit+0.05, stroke=0, fill=1)
    c.setFillGray(0.4); c.setFont('JP', 22); c.drawCentredString(W/2, OY/2-4, URL)

c = canvas.Canvas(OUT, pagesize=(PW, PH)); c.setTitle('QRポスター 横4×縦3')
for r in range(ROWS):
    for k in range(COLS):
        c.saveState()
        p = c.beginPath(); p.rect(M, M, CW, CH); c.clipPath(p, stroke=0, fill=0)
        c.translate(M - k*CW, M - (H-(r+1)*CH)); poster(c)
        c.restoreState()
        # 切り取りマーク(有効面の四隅の外側)
        c.setStrokeGray(0); c.setLineWidth(0.4)
        for x in (M, PW-M):
            for y in (M, PH-M):
                sx = -1 if x < PW/2 else 1; sy = -1 if y < PH/2 else 1
                c.line(x+sx*0.5*mm, y, x+sx*3*mm, y); c.line(x, y+sy*0.5*mm, x, y+sy*3*mm)
        c.setFillGray(0.3); c.setFont('JP', 6)
        c.drawString(M, 3.3*mm, f'{r+1}段目・{k+1}列目 ({r*COLS+k+1}/{ROWS*COLS})  外側を切り落として突き合わせ')
        c.showPage()
c.save(); print('modules', n, 'unit mm', round(unit/mm, 2), 'poster mm', round(W/mm), round(H/mm))
