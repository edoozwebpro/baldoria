O=/home/user/baldoria/youtube/02-trou-terre;V=$O/et-si-on-creusait-un-trou-a-travers-la-terre.mp4
for i in 0 1 2 3;do node render.js seg $i 4 25 & done;wait
printf "file 'seg%d.mp4'\n" 0 1 2 3 >l.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i l.txt -i mix.wav -c:v libx264 -preset fast -crf 22 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.2:LRA=9 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart $V
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of csv $V;ls -la $V
ffmpeg -hide_banner -nostats -i $V -vf blackdetect=d=0.3,freezedetect=n=-60dB:d=0.6 -af ebur128=peak=true -f null - 2>&1|grep -E 'black_|freeze_|^    (I|Peak):|rror'|tail -8
ffmpeg -y -loglevel error -i $V -vf "fps=1/5.3,scale=480:-1,tile=5x6" -frames:v 1 sheet.jpg
