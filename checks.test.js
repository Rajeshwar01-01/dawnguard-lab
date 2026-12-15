import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const code=readFileSync(new URL('./index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
new vm.Script(code)
const {advance,fresh}=vm.runInNewContext(code.split('const $=')[0]+';({advance,fresh})')
test('resume after repair without duplicate steps',()=>{
 let s=fresh()
 for(let i=0;i<3;i++)s=advance(s)
 const end=advance(advance(JSON.parse(JSON.stringify(s))))
 assert.equal(end.log.length,5)
 assert.equal(end.ok,true)
 assert.equal(end.lines.length,2)
 assert.equal(advance(end),end)
})
test('invalid input fails',()=>assert.throws(()=>advance({...fresh(),src:'{'})))
test('reject changed values',()=>assert.equal(advance({...fresh(),n:3,patch:'{}'}).ok,false))

