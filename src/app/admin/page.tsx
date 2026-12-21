"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

export default function AdminLogin(){
 const [show,setShow]=useState(false); const [loading,setLoading]=useState(false); const [error,setError]=useState(""); const router=useRouter();
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setError("");const fd=new FormData(e.currentTarget);const res=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:fd.get("email"),password:fd.get("password")})});const data=await res.json();setLoading(false);if(!res.ok){setError(data.error||"Unable to sign in");return;}router.push("/admin/dashboard");router.refresh();}
 return <main className="grid min-h-screen lg:grid-cols-[1fr_430px]">
  <section className="relative hidden overflow-hidden bg-[#2e3114] text-[#f7f1e7] lg:flex lg:flex-col lg:justify-between lg:p-12" style={{backgroundImage:"linear-gradient(135deg,rgba(46,49,20,.92),rgba(46,49,20,.75)),url('/images/brand/423f0704-922d-4267-a1a8-10b8b11a4aa5.JPG)",backgroundSize:"cover",backgroundPosition:"center"}}>
   <Image src="/images/brand/zafranly-logo.jpg" alt="Zafranly — J&K Ka Apna Marketplace" width={112} height={112} unoptimized className="h-28 w-28 rounded-xl object-contain"/>
   <div className="max-w-xl"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-[#d9a441]">Store administration</p><h1 className="mt-5 font-serif text-6xl leading-none">The soul of Kashmir,<br/><em className="text-[#d9a441]">managed beautifully.</em></h1></div><p className="text-xs text-[#f7f1e7]/60">Secure admin workspace · Zafranly</p>
  </section>
  <section className="flex min-h-screen items-center justify-center px-6 py-12"><form onSubmit={submit} className="w-full max-w-[350px]">
   <div className="mb-10 lg:hidden"><Image src="/images/brand/zafranly-logo.jpg" alt="Zafranly — J&K Ka Apna Marketplace" width={144} height={144} unoptimized className="h-36 w-36 rounded-xl object-contain"/></div>
   <span className="grid h-12 w-12 place-items-center rounded-full bg-[#8b1738]/10 text-[#8b1738]"><LockKeyhole className="h-5 w-5"/></span><h2 className="mt-5 font-serif text-4xl">Welcome back</h2><p className="mt-2 text-sm text-[#25221f]/60">Sign in to manage Zafranly.</p>
   {error&&<div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
   <label className="mt-7 block text-xs font-bold uppercase tracking-wider text-[#536b4d]" htmlFor="email">Email address</label><input id="email" name="email" type="email" required defaultValue={process.env.NEXT_PUBLIC_ADMIN_EMAIL||""} placeholder="admin@zafranly.com" className="mt-2 h-12 w-full rounded-xl border border-[#d9a441]/40 bg-white px-4 text-sm outline-none focus:border-[#8b1738]"/>
   <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-[#536b4d]" htmlFor="password">Password</label><div className="mt-2 flex h-12 items-center rounded-xl border border-[#d9a441]/40 bg-white pr-3 focus-within:border-[#8b1738]"><input id="password" name="password" type={show?"text":"password"} required minLength={8} placeholder="Enter your password" className="h-full min-w-0 flex-1 px-4 text-sm outline-none"/><button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(v=>!v)}>{show?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button></div>
   <button disabled={loading} className="mt-7 h-12 w-full rounded-full bg-[#8b1738] text-xs font-bold uppercase tracking-[.14em] text-white disabled:opacity-60">{loading?"Signing in…":"Sign in"}</button>
   <p className="mt-6 text-center text-xs text-[#25221f]/45">Authorized personnel only</p>
  </form></section>
 </main>
}
