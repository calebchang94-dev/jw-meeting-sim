"""Regenerate the app icons with Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw
folder = Path(__file__).resolve().parents[1] / 'site' / 'icons'
folder.mkdir(exist_ok=True)
image = Image.new('RGB', (1024, 1024), '#112238')
draw = ImageDraw.Draw(image)
gold = '#ffca72'
draw.line([(180,456),(512,252),(844,456)],gold,52,joint='curve')
draw.line([(254,425),(254,756),(770,756),(770,425)],gold,48)
draw.rectangle((404,502,620,756),gold)
draw.line([(512,556),(512,760)],'#112238',22)
for x in (330,694):
    draw.rectangle((x-18,518,x+18,630),gold)
for name,size in [('apple',180),('192',192),('512',512)]:
    image.resize((size,size),Image.Resampling.LANCZOS).save(folder/(name+'.png'))
