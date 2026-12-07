import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

test('signup saves email to contacts list',async()=>{
  const cwd=process.cwd(),temp=await mkdtemp(path.join(os.tmpdir(),'ghost-auth-test-'));
  process.chdir(temp);
  try{
    const {createAccount,listContacts}=await import(`../server/auth.ts?test=${Date.now()}`);
    await Promise.all([
      createAccount('Launch@Example.com','password123'),
      createAccount('Second@Example.com','password123')
    ]);
    const contacts=await listContacts();
    assert.deepEqual(contacts.map(c=>c.email).sort(),['launch@example.com','second@example.com']);
    assert.ok(contacts.every(c=>c.source==='signup'));
  }finally{
    process.chdir(cwd);
    await rm(temp,{recursive:true,force:true});
  }
});
