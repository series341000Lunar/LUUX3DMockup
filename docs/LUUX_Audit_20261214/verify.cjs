const {chromium}=require('../../../LUUX3DMockup/source/node_modules/playwright-core')
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{
const p=await b.newPage()
const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto(pathToFileURL(path.resolve(__dirname,'LUUX_Feasibility.html')).href)
console.log(await p.locator('output').textContent())
await p.selectOption('#fps','60')
console.log(await p.locator('output').textContent())
for(const width of [390,1366]){
 await p.setViewportSize({width,height:844})
 console.log(await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelectorAll('section').length,document.querySelectorAll('a').length,document.body.innerText.includes('두 실험')]))
}
console.log(errors)
}finally{await b.close()}
})()
