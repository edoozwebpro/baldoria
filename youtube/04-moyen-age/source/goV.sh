O=/home/user/baldoria/youtube/04-moyen-age/short-moyen-age.mp4
for i in 0 1 2 3;do node renderV.js seg $i 4 25 & done;wait
printf "file 'v%d.mp4'\n" 0 1 2 3 >lv.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i lv.txt -i vmix.wav -c:v libx264 -preset fast -crf 21 -maxrate 8M -bufsize 16M -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.2:LRA=9 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart $O
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv $O;ls -la $O
ffmpeg -hide_banner -nostats -i $O -vf blackdetect=d=0.3,freezedetect=n=-60dB:d=1.5 -af ebur128=peak=true -f null - 2>&1|grep -E 'black_|freeze_|^    (I|Peak):|rror'|tail
ffmpeg -y -loglevel error -i $O -vf "fps=1/2,scale=216:-1,tile=9x3" -frames:v 1 vsheet.jpg
