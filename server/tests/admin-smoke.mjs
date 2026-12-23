/** Dependency-free smoke test for the admin route wiring and authorization. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../routes/adminRoutes.js', import.meta.url), 'utf8')
  .replace(/^import .*;\s*$/gm, '')
  .replace('export default function createAdminRouter', 'function createAdminRouter');
const table = { middlewares: [], routes: new Map() };
const Router = () => ({
  use(fn){table.middlewares.push(fn);},
  get(url,fn){table.routes.set('GET '+url,fn);},
  patch(url,fn){table.routes.set("PATCH "+url,fn);},
  post(url,fn){table.routes.set('POST '+url,fn);}
});
let userRole='admin';
let userVerified=true;
let tokenId=11;
const jwt={verify:(_token,_secret)=>({id:tokenId})};
const pool={ query:async (sql,args=[])=>{
  if (sql.includes('SELECT user_id AS id, full_name AS name')) return {rows:[{id:tokenId,name:'Demo Admin',email:'admin@sample.invalid',role:userRole,is_verified:userVerified}],rowCount:1};
  if (sql.includes('AS drafts')) return {rows:[{total:6,drafts:2,completed:4}]};
  if (sql.includes('COUNT(*)::int AS count FROM users')) return {rows:[{count:3}]};
  if (sql.includes('COUNT(*)::int AS count FROM schools')) return {rows:[{count:2}]};
  if (sql.includes('WITH months')) return {rows:[{month:1,count:1},{month:2,count:2}]};
  if (sql.includes('SELECT b.backup_id, b.title, b.status')) return {rows:[]};
  return {rows:[],rowCount:0};
}};
const ctx={createAdminSettingsRouter:()=>({}),Router,jwt,process:{env:{JWT_SECRET:'test-secret'}},console,Intl,Date,Number,String,Error,Promise,Math,Set};
vm.runInNewContext(src+'\nthis.createAdminRouter=createAdminRouter;',ctx);
ctx.createAdminRouter({pool});
assert(table.routes.has('GET /me'));
assert(table.routes.has('GET /overview'));
function fakeRes(){return {statusCode:200,body:null, status(x){this.statusCode=x;return this;},json(x){this.body=x;return this;},setHeader(){},send(x){this.body=x}};}
async function middleware(role,verified,header){
 userRole=role;userVerified=verified;const req={headers:{authorization:header}}; const res=fakeRes();
 let count=0;let pendingErr=null; await table.middlewares[0](req,res,err=>{count++;pendingErr=err;});
 // asyncRoute wraps an async function, so one microtask flush is needed
 await Promise.resolve();
 return {req,res,count,pendingErr};
}
let r=await middleware('admin',true,''); assert.equal(r.res.statusCode,401);
r=await middleware('student',true,'Bearer valid'); assert.equal(r.res.statusCode,403);
r=await middleware('admin',false,'Bearer valid'); assert.equal(r.res.statusCode,403);
r=await middleware('admin',true,'Bearer valid'); assert.equal(r.count,1);assert.equal(r.req.admin.role,'admin');
const result=fakeRes();await table.routes.get('GET /overview')({query:{year:'2026'},admin:r.req.admin},result,e=>{throw e});
assert.equal(result.body.stats.registeredStudents,3);
assert.equal(result.body.stats.backupRecords,6);
assert.equal(result.body.stats.completionRate,67);
console.log('PASS: unauthorized users rejected, verified admin allowed, dashboard overview returns database-derived stats.');
