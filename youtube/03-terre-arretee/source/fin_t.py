src=open('long.py').read();a=src.index('P=[');b=src.index('m=Qwen')
s=src[:a]+'P=["Et si elle s\'arrête tout doucement... c\'est Paris qui finit sous deux kilomètres d\'eau. La suite est dans la vidéo."]\n'+src[b:]
exec(s.replace("n/{k}_{s}.wav","../stop/n/fin_{s}.wav"))
