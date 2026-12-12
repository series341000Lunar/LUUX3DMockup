/**
 * Create a single HTML file for a local file:// launch. This variant uses
 * the same parser as the static site. No server, CDN, npm or browser plug-in.
 */
import {readFileSync,writeFileSync,appendFileSync,statSync,readdirSync,mkdirSync} from 'node:fs';
const txt=p=>readFileSync('dist/'+p,'utf8');
const url=(path,type)=>'data:'+type+';base64,'+readFileSync('dist/'+path).toString('base64');
let html=txt('index.html');
const js=txt(html.match(/<script[^>]+src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css=txt(html.match(/<link rel="stylesheet"[^>]+href="\.\/(assets\/[^"]+\.css)"/)[1])
 .replaceAll('../assets/site.woff2',url('assets/site.woff2','font/woff2'))
 .replaceAll('../assets/cover.jpg',url('assets/cover.jpg','image/jpeg'));
const files=Object.fromEntries(readdirSync('dist/assets/views').map(f=>['assets/views/'+f,url('assets/views/'+f,'image/webp')]));
const license=txt('credits.txt')+'\n'+readdirSync('dist/licenses').map(f=>'\n\n'+f+'\n'+txt('licenses/'+f)).join('');
for(const f of readdirSync('dist/assets/guides'))files['assets/guides/'+f]=url('assets/guides/'+f,'image/png');
files['district.json']=url('district.json','application/json');
files['credits.txt']='data:text/plain;charset=utf-8;base64,'+Buffer.from(license).toString('base64');
html=html.replace(/<script type="module"[^>]*><\/script>/g,'')
 .replace(/<link rel="stylesheet"[^>]*>/g,()=>'<style>'+css+'</style>')
 .replaceAll('./assets/mark.svg',url('assets/mark.svg','image/svg+xml'))
 .replace('</body>','').replace('</html>','');
const file='Cheonggye_200m.html';
writeFileSync(file,html+'\n<script>globalThis.__LOCAL_FILES__='+JSON.stringify(files)+'</script>\n');
for(const f of readdirSync('dist/models').filter(f=>f.endsWith('.glb.gz'))){
 const id=f.split('.')[0];
 appendFileSync(file,'<script type="application/octet-stream" id="geo-'+id+'">'+readFileSync('dist/models/'+f).toString('base64')+'</script>\n');
}
appendFileSync(file,'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'\n</script></body></html>');
console.log(file,statSync(file).size);
