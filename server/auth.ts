import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

type User={id:string;email:string;passwordHash:string;salt:string;createdAt:number};
type Session={id:string;userId:string;expiresAt:number};
type Contact={email:string;source:string;createdAt:number;lastSignupAt:number};
type Store={users:User[];sessions:Session[];contacts?:Contact[]};

const storePath=path.join(process.cwd(),'.data','auth.json');
const day=24*60*60*1000;

async function readStore():Promise<Store>{
  try{return JSON.parse(await readFile(storePath,'utf8')) as Store}
  catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;return {users:[],sessions:[],contacts:[]}}
}

async function writeStore(store:Store){
  await mkdir(path.dirname(storePath),{recursive:true});
  const temporary=storePath+'.tmp';
  await writeFile(temporary,JSON.stringify(store,null,2));
  await rename(temporary,storePath);
}

let pending=Promise.resolve();
function serialize<T>(operation:()=>Promise<T>){
 const result=pending.then(operation);
 pending=result.then(()=>{},()=>{});
 return result;
}

function cleanEmail(email:string){return email.trim().toLowerCase()}
function hashPassword(password:string,salt:string){
  return crypto.pbkdf2Sync(password,salt,120000,32,'sha256').toString('hex');
}

export async function createAccount(email:string,password:string){
  const normalized=cleanEmail(email);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))throw new Error('Enter a valid email address.');
  if(password.length<8)throw new Error('Use at least 8 characters for your password.');
  return serialize(async()=>{
  const store=await readStore();
  if(store.users.some(u=>u.email===normalized))throw new Error('That email already has an account.');
  const salt=crypto.randomBytes(16).toString('hex');
  const user={id:crypto.randomUUID(),email:normalized,passwordHash:hashPassword(password,salt),salt,createdAt:Date.now()};
  store.users.push(user);
  store.contacts=upsertContact(store.contacts||[],normalized,'signup');
  return createSession(store,user.id);
  });
}

function upsertContact(contacts:Contact[],email:string,source:string){
  const now=Date.now(),existing=contacts.find(c=>c.email===email);
  if(existing){existing.lastSignupAt=now;return contacts}
  return [...contacts,{email,source,createdAt:now,lastSignupAt:now}];
}

export async function listContacts(){
  const store=await readStore();
  return [...(store.contacts||[])].sort((a,b)=>b.lastSignupAt-a.lastSignupAt);
}

export async function login(email:string,password:string){
  return serialize(async()=>{
  const normalized=cleanEmail(email),store=await readStore(),user=store.users.find(u=>u.email===normalized);
  if(!user||hashPassword(password,user.salt)!==user.passwordHash)throw new Error('Email or password is wrong.');
  return createSession(store,user.id);
  });
}

async function createSession(store:Store,userId:string){
  const session={id:crypto.randomBytes(32).toString('hex'),userId,expiresAt:Date.now()+7*day};
  store.sessions=store.sessions.filter(s=>s.expiresAt>Date.now()&&s.userId!==userId);
  store.sessions.push(session);
  await writeStore(store);
  const user=store.users.find(u=>u.id===userId);
  return {session,user:{id:userId,email:user?.email||''}};
}

export async function currentUser(sessionId?:string){
  if(!sessionId)return null;
  const store=await readStore(),session=store.sessions.find(s=>s.id===sessionId&&s.expiresAt>Date.now());
  if(!session)return null;
  const user=store.users.find(u=>u.id===session.userId);
  return user?{id:user.id,email:user.email}:null;
}

export async function logout(sessionId?:string){
  if(!sessionId)return;
  await serialize(async()=>{
    const store=await readStore();
    store.sessions=store.sessions.filter(s=>s.id!==sessionId);
    await writeStore(store);
  });
}
