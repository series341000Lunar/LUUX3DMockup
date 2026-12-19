export function sequence(files){
 if(files.length<2)return null
 const numbered=Array.from(files,file=>{
  const m=file.name.match(/(\d+)\.(?:jpe?g|png)$/i)
  if(!m||!Number.isSafeInteger(+m[1]))throw Error('파일 끝에 번호가 있는 JPG 또는 PNG를 선택하세요.')
  return {file,n:+m[1]}
 }).sort((a,b)=>a.n-b.n)
 for(let i=1;i<numbered.length;i++){
  const n=numbered[i-1].n
  if(numbered[i].n!==n+1)throw Error(numbered[i].n===n?'중복 번호 '+n:'누락 번호 '+(n+1))
 }
 return numbered.map(x=>x.file)
}
