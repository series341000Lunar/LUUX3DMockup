import {readdirSync,copyFileSync,mkdirSync} from 'node:fs';
import sharp from 'sharp';
mkdirSync('public/assets/views',{recursive:true});
const ids=['front','museum','tower','detail','gallery','plaza','creek','bridge','city','map','north','roof'];
const files=readdirSync('previews');
for(const [i,key] of ids.entries()){
 const name=files.find(f=>f.startsWith(String(i+1).padStart(2,'0')+'_')&&f.endsWith('.jpg')&&!f.includes('_web'));
 if(!name)throw Error('Render missing still '+key+' with tools/prints.mjs');
 const img=sharp('previews/'+name);
 const {width,height}=await img.metadata();
 // Leave attribution on the interactive viewer, keep thumbnails free of a doubled footer.
 const clean=img.extract({left:0,top:0,width,height:Math.floor(height*.974)});
 await clean.clone().resize(384,240,{fit:'cover'}).webp({quality:89}).toFile('public/assets/views/'+key+'.webp');
 if(key==='front')await clean.resize(1600).jpeg({quality:89}).toFile('public/assets/cover.jpg');
}
copyFileSync('data/district.json','public/district.json');
copyFileSync('node_modules/three/LICENSE','public/licenses/three.txt');
copyFileSync('node_modules/meshoptimizer/LICENSE.md','public/licenses/meshoptimizer.txt');
