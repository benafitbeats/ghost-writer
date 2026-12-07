'use client';
import {useState} from 'react';
import {Ghost,LockKeyhole,ArrowRight,LoaderCircle,Mail} from 'lucide-react';

export default function AccessPage(){
  const [mode,setMode]=useState<'signup'|'login'>('signup'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function enter(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError('');
    try{
      const response=await fetch(`/api/auth/${mode}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error||'Could not enter Ghost Writer.');
      window.location.href=new URLSearchParams(window.location.search).get('next')||'/';
    }catch(err){setError((err as Error).message)}finally{setBusy(false)}
  }
  return <main className="access-shell">
    <video className="access-video" src="/home-bg.mp4" autoPlay muted loop playsInline preload="auto"/>
    <div className="access-shade"/>
    <form className="access-card" onSubmit={enter}>
      <span className="access-mark"><Ghost size={28}/> GHOST WRITER</span>
      <div className="modal-icon">{mode==='signup'?<Mail size={27}/>:<LockKeyhole size={27}/>}</div>
      <h1>{mode==='signup'?'Create your account.':'Welcome back.'}</h1>
      <p>{mode==='signup'?'Sign up with email to make lyric videos, transcribe songs, and export MP4s.':'Log in to keep working on your lyric videos.'}</p>
      <label className="field-label">Email<input autoFocus type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>
      <label className="field-label">Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode==='signup'?'new-password':'current-password'}/></label>
      <button className="primary wide" disabled={busy||!email.trim()||password.length<8}>{busy?<LoaderCircle className="spin" size={17}/>:<ArrowRight size={17}/>} {busy?'Working...':mode==='signup'?'Create account':'Log in'}</button>
      <button className="auth-switch" type="button" onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('')}}>{mode==='signup'?'Already have an account? Log in':'Need an account? Sign up'}</button>
      {error&&<p className="inline-error" role="alert">{error}</p>}
    </form>
  </main>
}
