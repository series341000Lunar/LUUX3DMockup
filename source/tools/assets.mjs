import {readdirSync,copyFileSync,mkdirSync} from 'node:fs';
import sharp from 'sharp';
mkdirSync('public/assets/views',{recursive:true});
for(const name of readdirSync('checks').filter(f=>f.startsWith('v_')&&f.endsWith('.png'))){
 const key=name.slice(2,-4);
 await sharp('checks/'+name).resize(346,216,{fit:'cover'}).webp({quality:85}).toFile('public/assets/views/'+key+'.webp');
}
await sharp('checks/v_front.png').jpeg({quality:89}).toFile('public/assets/cover.jpg');
copyFileSync('data/district.json','public/district.json');
copyFileSync('node_modules/three/LICENSE','public/licenses/three.txt');
copyFileSync('node_modules/meshoptimizer/LICENSE.md','public/licenses/meshoptimizer.txt');
