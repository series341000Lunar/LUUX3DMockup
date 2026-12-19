// Build the alternate crowd without modifying any regular files or loading local Max sources.
import {execFileSync} from 'node:child_process'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {basename,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {installDots} from '../editions/dots/install.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
export function buildDots(base,dst){
  mkdirSync(dst)
  for(const name of ['architecture/package.json','architecture/viewer','architecture/src','architecture/tools/publish-3d-source.mjs',
    'source/src','source/tools','source/index.html','source/package.json','source/checks/camera-reference.json','source/input','source/public']){
    cpSync(join(base,name),join(dst,name),{recursive:true,filter:p=>!/^index-[\w-]+\.(css|js)$/.test(basename(p))})
  }
  const src=join(dst,'source')
  const run=script=>execFileSync(process.execPath,[join(dst,script)],{cwd:dst,stdio:'inherit',windowsHide:true})
  mkdirSync(join(src,'previews'),{recursive:true})
  installDots(dst)
  run('architecture/tools/publish-3d-source.mjs')
  const viewer=join(dst,'architecture/viewer-dist')
  cpSync(viewer,join(src,'public/3d'),{recursive:true})
  // Match the paths in the original standalone DotsEvent Vite build.
  const module=join(src,'public/3d/seoul200.js')
  const js=readFileSync(module,'utf8').replace(/^\/\/ (?:\.\.\/)+(node_modules\/three\/[^\r\n]+)$/gm,'// ../../$1')
    .replace(/^\/\/ viewer\/(src\/[^\r\n]+)$/gm,'// $1')
  writeFileSync(module,js)
  run('source/tools/build.mjs')
  return src
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const scratch=join(root,'source/.work')
  mkdirSync(scratch,{recursive:true})
  const src=buildDots(root,join(mkdtempSync(join(scratch,'editions-')),'event'))
  console.log('Event web and offline files:',join(src,'dist'),join(src,'LUUX_Studio.html'))
}
