import sys,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(2)
T="Bon. Et si on vidait la Méditerranée ? Ouais, je sais, c'est complètement idiot. Sauf que y a un architecte allemand, il y a vraiment pensé, hein. En mille neuf cent vingt-huit, le gars, il veut barrer Gibraltar. Et du coup, Marseille-Alger, bah... ça se fait à pied."
P=["Bon. Et si on vidait la Méditerranée ? Ouais, je sais, c'est complètement idiot. Sauf qu'y a un architecte allemand qui y a vraiment pensé, hein. En mille neuf cent vingt-huit, le gars, Herman Sörgel, il veut barrer le détroit de Gibraltar, et faire baisser la mer de deux cents mètres. Nous, on va aller plus loin. On ferme le robinet... et on attend.",
"Alors, sans l'Atlantique, la mer s'évapore. Presque un mètre par an. Au bout de trois mille ans, il reste que quelques lacs ultra-salés. Et là, ça devient n'importe quoi. Marseille-Alger ? Ça se fait à pied ! Sept cent cinquante kilomètres de désert de sel. La Corse, elle, c'est devenu une montagne plus haute que le mont Blanc. Et tout en bas, il fait genre vingt degrés de plus que sur la côte.",
"Ah, et toute cette eau, faut bien qu'elle aille quelque part. Du coup, les océans montent d'une dizaine de mètres. Désolé, Bordeaux. Mais le plus fou, c'est que c'est sans doute déjà arrivé, y a presque six millions d'années. Et puis l'Atlantique a percé Gibraltar, et la mer est revenue. Peut-être en moins de deux ans. Donc bon... on va peut-être laisser le robinet ouvert."]
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base",device_map="cpu",dtype=torch.bfloat16)
pr=m.create_voice_clone_prompt(ref_audio='cast/3.wav',ref_text=T)
for a in sys.argv[1:]:
    k,s=map(int,a.split(':'));torch.manual_seed(s);t=time.time()
    w,sr=m.generate_voice_clone(text=P[k],language="French",voice_clone_prompt=pr,max_new_tokens=450)
    sf.write(f'n/{k}_{s}.wav',w[0],sr);print('L',k,s,round(len(w[0])/sr,1),round(time.time()-t),flush=True)
