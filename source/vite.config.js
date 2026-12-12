import { defineConfig } from 'vite';
export default defineConfig({
 optimizeDeps:{entries:['index.html','inspect.html']},
 base:'./',server:{host:'127.0.0.1',port:5187,strictPort:true,watch:{ignored:['**/research/**','**/checks/**','**/.pydeps/**','**/models/**','**/tools/**','**/data/**']}},
 build:{assetsInlineLimit:1024,chunkSizeWarningLimit:1100,copyPublicDir:false},
});
