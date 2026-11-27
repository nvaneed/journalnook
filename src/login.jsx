import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';

function SignIn(){
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function submit(event){
    event.preventDefault();
    const credentials=Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);setMessage('Signing in…');
    try{
      const response=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials)});
      if(!response.ok)throw Error((await response.json()).error);
      location.replace('/');
    }catch(error){setMessage(error.message||'Could not sign in.');setBusy(false)}
  }
  return <main><h1>day<span>book</span></h1><h2>Sign in to your journal</h2><form id="signin" onSubmit={submit} method="post" action="/api/login">
    <label>Login ID<input name="id" autoComplete="username" required/></label><label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
    <button disabled={busy}>Sign in</button><p role="status">{message}</p></form></main>;
}
createRoot(document.getElementById('root')).render(<SignIn/>);
