import {build} from 'vite';
await build({
 configFile:false,
 publicDir:false,
 build:{
  target:'es2022',emptyOutDir:false,outDir:'dist',copyPublicDir:false,chunkSizeWarningLimit:1200,
  lib:{entry:'src/embed.js',formats:['es'],fileName:()=> 'seoul200.js'}
 }
});
