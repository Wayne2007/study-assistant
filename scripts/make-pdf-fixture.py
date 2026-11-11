from pathlib import Path
import argparse
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader, PdfWriter
from PIL import Image, ImageDraw, ImageFont

parser=argparse.ArgumentParser()
parser.add_argument('--output',required=True)
out=Path(parser.parse_args().output)
out.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))
lecture=out/'lecture.pdf'
c=canvas.Canvas(str(lecture),pagesize=(595,842))
c.setFont('STSong-Light',24);c.drawString(55,770,'第一章 极限：跨页题目')
c.setFont('STSong-Light',16);c.drawString(55,712,'例 1：求下列极限。完整解答见下一页。')
c.setFont('Helvetica',20);c.drawString(80,625,'lim');c.setFont('Helvetica',11);c.drawString(78,607,'x -> 0')
c.setFont('Helvetica',20);c.drawString(160,640,'sin x - x');c.line(145,627,290,627);c.drawString(202,600,'x');c.setFont('Helvetica',11);c.drawString(214,610,'3')
c.setFont('STSong-Light',14);c.drawString(55,525,'条件：实变量，弧度制，在零点的去心邻域内讨论。')
c.showPage();c.setFont('STSong-Light',24);c.drawString(55,770,'续页：三阶泰勒展开')
c.setFont('Helvetica',18);c.drawString(55,690,'sin x = x - x^3/6 + o(x^3)')
c.setFont('STSong-Light',16);c.drawString(55,630,'约去分母对应的三阶因子，余项趋于零。')
c.setFont('Helvetica',24);c.drawString(55,565,'Answer: -1/6')
c.showPage();c.save()

image=Image.new('RGB',(1600,1100),'white');draw=ImageDraw.Draw(image)
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',48);small=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',34)
draw.text((100,90),'线性代数：计算二阶行列式',font=font,fill='black')
draw.line((260,310,260,570),fill='black',width=5);draw.line((690,310,690,570),fill='black',width=5)
for x,y,value in [(340,330,'1'),(520,330,'2'),(340,460,'3'),(520,460,'4')]:draw.text((x,y),value,font=font,fill='black')
draw.text((790,390),'= -2',font=font,fill='black');draw.text((100,760),'本页只有图片，无可选文字；原页中的条件和布局需保留。',font=small,fill='black')
png=out/'scan-source.png';image.save(png)
c=canvas.Canvas(str(out/'scan.pdf'),pagesize=(800,550));c.drawImage(ImageReader(image),0,0,800,550);c.showPage();c.save()

writer=PdfWriter();writer.clone_document_from_reader(PdfReader(lecture));writer.encrypt('test-only-password')
with (out/'locked.pdf').open('wb') as f:writer.write(f)
for filename,count in [('overlimit.pdf',501),('long.pdf',40)]:
    c=canvas.Canvas(str(out/filename),pagesize=(595,842))
    for i in range(count):
        c.setFont('Helvetica',16);c.drawString(55,760,f'PDF import test page {i+1}')
        c.showPage()
    c.save()
(out/'invalid.pdf').write_bytes(b'%PDF-1.7\ninvalid synthetic PDF')
print('Created five valid PDF fixtures plus a corrupt-file fixture.')
