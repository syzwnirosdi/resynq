import assert from 'node:assert/strict';
import { completeResynqSignIn, selectedLoginRole, extractSignInToken } from '../../client/src/auth/roleLogin.js';

class Store {
  #items = new Map();
  getItem(k) { return this.#items.get(k) ?? null; }
  setItem(k,v) { this.#items.set(k,String(v)); }
  removeItem(k) { this.#items.delete(k); }
}
globalThis.sessionStorage = new Store();
globalThis.localStorage = new Store();
globalThis.window = { location: { search: '?role=admin' } };
const user = (role, isVerified=true) => ({user:{id:1,name:'Admin',email:'admin@example.test',role,isVerified}});
const success = (data) => async (_url,args) => {
  assert.equal(args.headers.Authorization,'Bearer jwt.test');
  return {ok:true,status:200,json:async()=>data};
};
let destination = null;
const navigate = (path) => {destination=path;};
assert.equal(selectedLoginRole('?role=admin'),'admin');
assert.equal(selectedLoginRole('?role=student'),'student');
assert.equal(selectedLoginRole('?role=owner'),null);
assert.equal(extractSignInToken({data:{accessToken:'abc'}}),'abc');

let result = await completeResynqSignIn({loginResponse:{token:'jwt.test'},navigate,fetcher:success(user('admin'))});
assert.equal(result.destination,'/admin');
assert.equal(destination,'/admin');
assert.equal(sessionStorage.getItem('resynqToken'),'jwt.test');

await assert.rejects(()=>completeResynqSignIn({loginResponse:{token:'jwt.test'},navigate,fetcher:success(user('student'))}), /Student/);
assert.equal(sessionStorage.getItem('resynqToken'),null);
await assert.rejects(()=>completeResynqSignIn({loginResponse:{token:'jwt.test'},navigate,fetcher:success(user('admin',false))}), /not been verified/);

result = await completeResynqSignIn({loginResponse:{token:'jwt.test'},search:'?role=student',navigate,fetcher:success(user('student'))});
assert.equal(result.destination,'/dashboard');
await assert.rejects(()=>completeResynqSignIn({loginResponse:{token:'jwt.test'},search:'?role=bogus',navigate,fetcher:success(user('admin'))}), /select Student/);
console.log('Role routing test: 8 assertions/cases passed');
