import {cpSync,copyFileSync,writeFileSync,readFileSync,mkdirSync,statSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const stats=JSON.parse(readFileSync('src/stats.json'));
for(const key of ['assets','licenses'])cpSync('public/'+key,'dist/'+key,{recursive:true});
copyFileSync('public/credits.txt','dist/credits.txt');
copyFileSync('public/example.html','dist/example.html');
copyFileSync('data/district.json','dist/district.json');
mkdirSync('dist/models',{recursive:true});
let size=0;
for(const [name,item] of Object.entries(stats)){
 const raw=readFileSync('public/models/'+name+'.glb');
 if(raw.length!==item.bytes)throw Error('Stale metadata, run npm run assemble for '+name);
 const gz=gzipSync(raw,{level:8});
 writeFileSync('dist/models/'+name+'.glb.gz',gz);
 size+=gz.length;
}
console.log('Geometry payload',size,'bytes. Self-contained site root: dist/');
