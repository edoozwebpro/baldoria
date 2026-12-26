import numpy as np
from PIL import Image
from scipy import ndimage as nd
a=np.asarray(Image.open('h.png')).astype(int);H=(a[...,0]*256+a[...,1])*.2-6000;med=a[...,2]>128
l,_=nd.label((H<11)&~nd.binary_dilation(med,iterations=1))
h,w=H.shape
def at(lo,la):
    import math;my=lambda x:math.asinh(math.tan(math.radians(x)));return int((my(47)-my(la))/(my(47)-my(29.8))*h),int((lo+11)/48.5*w)
ids={l[at(-9.9,40)],l[at(34,43)],l[at(-5,45.5)]};print(ids)
Image.fromarray((np.isin(l,list(ids-{0}))*255).astype(np.uint8)).save('o.png')
