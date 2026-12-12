// Presentation contact strip from three identical in-scene camera poses.
import sharp from 'sharp';
const tiles=[['01_Front','14:30'],['13_Evening','19:40'],['14_Night','21:30']];
const layers=[],W=576,H=532;
for(const [i,[photo,clock]] of tiles.entries()){
 const left=i*(W+3);
 const input=await sharp('previews/'+photo+'.jpg').extract({left:564,top:0,width:2534,height:2341}).resize(W,H).png().toBuffer();
 layers.push({input,left,top:0});
 const badge='<svg xmlns="http://www.w3.org/2000/svg" width="132" height="46"><rect width="132" height="46" rx="11" fill="#081322" fill-opacity=".79"/><text x="14" y="32" fill="#fff" font-family="Arial" font-size="26" font-weight="bold">'+clock+'</text><text x="91" y="30" fill="#ddeafd" font-family="Arial" font-size="13" font-weight="bold">KST</text></svg>';
 layers.push({input:Buffer.from(badge),left:left+17,top:16})
}
const credit='<svg xmlns="http://www.w3.org/2000/svg" width="382" height="22"><rect width="382" height="22" rx="4" fill="#071222" fill-opacity=".65"/><text x="191" text-anchor="middle" y="16" fill="#eee" font-family="Arial" font-size="12">© OpenStreetMap contributors · openstreetmap.org/copyright</text></svg>';
layers.push({input:Buffer.from(credit),left:3*W-386,top:H-30});
await sharp({create:{width:W*3+6,height:H,channels:3,background:'#fff'}}).composite(layers).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('previews/DayNight_web.jpg');
