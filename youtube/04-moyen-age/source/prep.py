from PIL import Image,ImageOps;import os
Image.MAX_IMAGE_PIXELS=None
os.makedirs('ph',exist_ok=True)
# name: (file, crop box as fractions)
P={'nd1':('raw/nd1.tif',(.04,.04,.96,.955)),'nd2':('raw/nd2.tif',(.04,.045,.96,.93)),'nd3':('raw/nd3.tif',(.04,.045,.96,.955)),'carc1':('raw/carc1.tif',(.03,.035,.97,.84)),
'ruelle':('raw/marville_chat.jpg',(.02,.02,.98,.98)),'moisson':('raw/harvesters.jpg',(.012,.015,.988,.985)),'evreux':('raw/evreux.jpg',(.15,.15,.86,.84)),'legray':('raw/legray.jpg',(.01,.01,.99,.98)),
'juin':('wm/juin.jpg',(.03,.32,.97,.985)),'octobre':('wm/octobre.jpg',(.03,.32,.97,.985)),'fevrier':('wm/fevrier.jpg',(.03,.32,.97,.985)),'puce':('wm/flea2.jpg',(0,0,1,1)),'yers':('wm/yers.jpg',(0,0,1,1)),'voie':('wm/eso.jpg',(.2,.1,.8,.9)),
'triomphe':('wm/triomphe.jpg',(.01,.01,.99,.99)),'terre':('wm/terre.jpg',(0,0,1,1)),'warte':('wm/warte.jpg',(0,0,1,1)),'semm':('wm/semm.jpg',(0,0,1,1)),'janvier':('wm/janvier.jpg',(.03,.33,.97,.985)),'nov':('wm/nov.jpg',(.03,.32,.97,.985)),'tournai':('wm/tournai.jpg',(0,0,1,1))}
for n,(f,b) in P.items():
    if not os.path.exists(f):print('no',n);continue
    m=Image.open(f)
    if m.mode.startswith('I;16'):m=m.point(lambda x:x/256)
    m=m.convert('RGB');w,h=m.size;m=m.crop((int(w*b[0]),int(h*b[1]),int(w*b[2]),int(h*b[3])));m.thumbnail((2700,2700));m.save(f'ph/{n}.jpg',quality=90);print(n,m.size)
