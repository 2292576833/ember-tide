const fs=require('fs');
const song=JSON.parse(fs.readFileSync(__dirname+'/终焉潮汐/song.json'));
const events=song.tracks.flatMap((track,id)=>track.notes.map(n=>[n.start_beat*4,id,n.pitch,n.duration*4,n.velocity])).sort((a,b)=>a[0]-b[0]);
let last=0,bytes=[];
for(let [t,i,p,d,v] of events){
  if(t-last>31 || t%1 || d%1 || t>=768)throw new Error(t)
  bytes.push(((t-last)<<3)|i,p,d,v);last=t;
}
const src=fs.readFileSync(__dirname+'/score.template.js','utf8').replace('{{notes}}',Buffer.from(bytes).toString('base64'));
new Function(src);fs.writeFileSync(__dirname+'/audio.js',src);
