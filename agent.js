import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {tool} from '@future-agi/omega-sdk'
import {existsSync,readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
const project=process.env.SONAR_PROJECT_KEY||''
const mode=process.argv.includes('--tirion')
const hours=Number(process.env.WATCH_HOURS||0)
if(!Number.isFinite(hours)||hours<0||hours>24) throw Error('WATCH_HOURS must be between 0 and 24')
mkdirSync('runs',{recursive:true})
const key=createHash('sha256').update(JSON.stringify([project,mode,hours])).digest('hex').slice(0,16)
const file='runs/'+key+'.json'
const state=existsSync(file)?JSON.parse(readFileSync(file)): {start:Date.now(),events:[],step:0}
function record(role,detail,next){
 state.events.push({at:new Date().toISOString(),role,detail})
 state.step=next
 writeFileSync(file+'.tmp',JSON.stringify(state,null,2))
 renameSync(file+'.tmp',file)
 console.log(role,detail)
}
async function sonar(path,params){
 const url=new URL(path,'https://sonarcloud.io')
 url.search=new URLSearchParams(params)
 const token=process.env.SONAR_TOKEN
 const res=await fetch(url,{headers:token?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(20000)})
 if(!res.ok) throw Error('SonarCloud HTTP '+res.status)
 return res.json()
}
const commands={
 scout:[process.execPath,['--check','agent.js']],
 verify:[process.execPath,['--test','checks.test.js']],
 tirion:['tirion',['--prompt','Read only agent.js. Write a short maintainability review in runs/review.md. Do not edit source files or run shell commands.']]
}
const workers=new Map(Object.entries(commands).map(([name,[command,args]])=>[name,tool({
 name,description:'DawnGuard '+name,inputSchema:{type:'object',properties:{},additionalProperties:false},
 async execute(){
 const env={...process.env}
 delete env.SONAR_TOKEN
 const {stdout}=await promisify(execFile)(command,args,{env,timeout:120000})
 return {content:stdout.slice(-500)}
 }
})]))
async function run(label){await workers.get(label).execute({})}
 do{
 if(state.step===0){
 await run('scout')
 let info='Syntax checked. SonarCloud unconfigured.'
 if(project){
 const {issues}=await sonar('/api/issues/search',{componentKeys:project,resolved:'false',types:'CODE_SMELL',ps:'100'})
 const {projectStatus}=await sonar('/api/qualitygates/project_status',{projectKey:project})
 state.gate=projectStatus.status
 state.keys=issues.map(i=>i.key)
 info='Quality gate '+state.gate+' | '+issues.length+' maintainability issues in first page'
 }
 record('Scout',info,1)
 if(process.argv.includes('--stop-after-scout'))break
 }
 if(state.step===1){
 if(mode)await run('tirion')
 record('Reviewer',mode?'Tirion command completed. Inspect runs/review.md.':'Tirion disabled',2)
 }
 if(state.step===2){
 await run('verify')
 record('Verifier','Local tests passed. '+(state.gate==='OK'?'Cloud gate reported OK for configured project.':'Hold for cloud review.'),3)
 }
 if(!hours||Date.now()>=state.start+hours*3600000)break
 await wait(Math.min(900000,state.start+hours*3600000-Date.now()))
 record('Scheduler','Next check',0)
 }while(true)

