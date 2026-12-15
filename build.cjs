// The site ships as static files. Validate the files in place, without bundling.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
process.chdir(__dirname)
const read = file => fs.readFileSync(file,'utf8')
const html = read('index.html')
new vm.Script(read('main.js'))
const data = {window:{}}
vm.runInNewContext(read('reels-data.js'), data)
const reels = data.window.ALLEN_REELS
assert.equal(reels.length,58)
assert.equal(new Set(reels.map(r=>r.ytId)).size,reels.length)
function asset(path) {
  path = path.split('?')[0]
  assert(!path.includes('..') && fs.statSync(path).size>0, path)
}
reels.forEach((r,i)=>{
  assert.equal(r.day,i+1)
  assert.equal(r.ytUrl,'https://www.youtube.com/shorts/'+r.ytId)
  if (r.igCode) assert.equal(r.igUrl,'https://www.instagram.com/reel/'+r.igCode+'/')
  asset(r.cover)
})
for (const [,path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if(path.startsWith('#')) assert(html.includes('id="'+path.slice(1)+'"'),path)
  else if(!path.includes(':')) asset(path)
}
for(const [,file] of read('styles.css').matchAll(/url\((fonts\/[^)]+)\)/g)) asset(file)
for(const [,id] of html.matchAll(/data-play="(\d+)"/g)) assert(reels.some(r=>r.day===Number(id)))
console.log('Static files, scripts, links, 58 unique videos and covers verified.')
