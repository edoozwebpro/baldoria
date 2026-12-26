import re
src=open('long.py').read();a=src.index('P=[');b=src.index('m=Qwen')
s=src[:a]+'P=["Sauf que si tu rates la sortie... là, t\'as un vrai problème. La suite est dans la vidéo."]\n'+src[b:]
exec(s.replace("n/{k}_{s}.wav","../trou/n/fin_{s}.wav"))
