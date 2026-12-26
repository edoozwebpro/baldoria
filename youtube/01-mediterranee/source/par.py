import sys,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(2)
P=["Et si on vidait la Méditerranée ? Alors oui, c'est complètement idiot. Sauf qu'un architecte allemand y a vraiment pensé.",
"En mille neuf cent vingt-huit, Herman Sörgel veut barrer le détroit de Gibraltar, et faire baisser la mer de deux cents mètres.",
"Nous, on va aller plus loin. On ferme le robinet... et on attend.",
"Sans l'Atlantique, la mer s'évapore, presque un mètre par an. En trois mille ans, il ne reste que quelques lacs ultra-salés.",
"Et là, ça devient n'importe quoi. Marseille-Alger ? Ça se fait à pied ! Sept cent cinquante kilomètres de désert de sel.",
"La Corse, elle, devient une montagne plus haute que le mont Blanc. Et tout en bas, il fait bien vingt degrés de plus que sur la côte.",
"Ah, et toute cette eau, elle finit bien quelque part. Les océans montent d'une dizaine de mètres. Désolée, Bordeaux.",
"Mais le plus fou, c'est que c'est sans doute déjà arrivé, il y a presque six millions d'années.",
"Et puis l'Atlantique a percé Gibraltar, et la mer est revenue. Peut-être en moins de deux ans.",
"Donc bon. On va peut-être laisser le robinet ouvert."]
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base",device_map="cpu",dtype=torch.bfloat16)
pr=m.create_voice_clone_prompt(ref_audio='tE.wav',ref_text=P[0])
sd=int(sys.argv[1])
for k in map(int,sys.argv[2:]):
    torch.manual_seed(sd+k);t=time.time()
    w,sr=m.generate_voice_clone(text=P[k],language="French",voice_clone_prompt=pr,max_new_tokens=220)
    sf.write(f'p{k}.wav',w[0],sr);print('P',k,round(len(w[0])/sr,1),round(time.time()-t),flush=True)
