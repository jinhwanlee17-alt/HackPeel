export default {
  server:{hmr:false,watch:{ignored:['**/checks/**']}},
  base: './',
  build:{chunkSizeWarningLimit:680,rollupOptions:{output:{manualChunks(id){
    if (id.includes('node_modules/three/')) return 'three'
  }}}}
}
