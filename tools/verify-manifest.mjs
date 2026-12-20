// Commands are always local and argument arrays are passed directly to Node.
export const browserChecks = [
  ['legacy', 'test.mjs', 'web', 'all'],
  ['night', 'test-grade.mjs', 'night'],
  ['camera-41', 'camera-views.mjs'],
  ['orbit', 'camera-check.mjs', 'studio-web-v5'],
  ['flight', 'wasd-check.mjs', 'studio-web-wasd'],
  ['walk','walk-check.mjs'],
  ['led', 'avenue-check.mjs', 'studio-web-avenue'],
  ['anamorphic', 'check-anamorphic.mjs'],
  ['mobile', 'camera-check.mjs', 'studio-offline-mobile-v5'],
  ['offline', 'test.mjs', 'offline', 'all'],
  ['offline-flight', 'wasd-check.mjs', 'studio-offline-wasd'],
  ['cache', 'test-cache.mjs'],
  ['video','video-check.mjs'],
  ['open-studio','studio-check.mjs'],
  ['traffic-flow','traffic-physics.mjs'],
  ['traffic-timeline','director-traffic.mjs'],
  ['crosswalk','director-crosswalk.mjs'],
  ['director','director-layout.mjs'],
  ['signage-sync','signage-sync.mjs'],
  ['offline-sync','signage-sync.mjs','offline']
]
export const preflight = ['code','assets','coordinates','rebuild','release']
// Overlap is deliberate. Selection always follows browserChecks registration order.
export const integrations = {
  traffic: ['traffic-flow','traffic-timeline','crosswalk','director'],
  studio: ['open-studio','walk','led','video'],
  camera: ['camera-41','orbit','flight','walk','anamorphic','mobile','offline-flight'],
  legacy: ['legacy','night','offline'],
  signage: ['legacy','night','led','anamorphic','signage-sync','offline-sync'],
  video: ['video'],
  delivery: ['mobile','offline','offline-flight','cache']
}
export const publishedDirs = ['3d','art','full','licenses','maps','photos','thumb']
export const publishedFiles = ['index.html','app.js','studio.css','sw.js','credits.txt']
