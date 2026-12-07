'use client';
import {useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {services} from '@/lib/brochure';
import type {leadTypes} from '@/lib/content-schema';

export async function post(path:string,value:unknown) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
  return {response,data:await response.json()};
}

export function LeadForm({source='contact',type='SERVICE',service,project,tier,rateId,estimateToken,initialArea,enabled,commercial=false,compact=false}:{
  source?:string;type?:typeof leadTypes[number];service?:string;project?:string;tier?:string;rateId?:string;estimateToken?:string;initialArea?:string;enabled:boolean;commercial?:boolean;compact?:boolean;
}) {
  const [pending,setPending]=useState(false);
  const [reference,setReference]=useState('');
  const [error,setError]=useState('');
  const [fields,setFields]=useState<Record<string,string[]>>({});
  const [intent,setIntent]=useState(type);
  const status=useRef<HTMLDivElement>(null);
  const key=useRef('');
  const last=useRef('');
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);setError('');setFields({});
    const body=Object.fromEntries(new FormData(event.currentTarget));
    const payload={...body,type:intent,source,service:body.service||service||undefined,project,tier,rateId,estimateToken,consent:body.consent==='yes',permission:body.permission==='yes'};
    const signature=JSON.stringify(payload);
    if(!key.current||last.current!==signature) {key.current=crypto.randomUUID();last.current=signature;}
    try {
      const {response,data}=await post('/api/public/enquiry',{...payload,key:key.current});
      if(!response.ok){setFields(data.errors||{});setError(data.error||'Check the highlighted fields.');}
      else setReference(data.reference);
    } catch {setError('The request could not be sent. Try again to safely retry the same enquiry.');}
    finally {setPending(false);requestAnimationFrame(()=>status.current?.focus());}
  }
  if(!enabled)return <p className="notice">Online enquiries are currently unavailable. Use the contact channels listed on this page when available.</p>;
  if(reference)return <div className="notice" role="status" tabIndex={-1} ref={status}><strong>Your enquiry has been received.</strong><p>Reference <span className="wrap-word">{reference}</span></p></div>;
  const detail=(name:string)=>fields[name]?.length?<small className="error" id={'err-'+name}>{fields[name].join(' ')}</small>:null;
  const invalid=(name:string)=>fields[name]?.length?{'aria-invalid':true,'aria-describedby':'err-'+name}:undefined;
  return <form className="form-stack" onSubmit={submit}>
    {error&&<div className="notice error" role="alert" tabIndex={-1} ref={status}>{error}</div>}
    {!compact&&type==='SERVICE'&&!project&&!estimateToken&&<label>Enquiry type<select value={intent} onChange={e=>setIntent(e.target.value as typeof intent)}><option value="SERVICE">Project consultation</option><option value="GENERAL">General enquiry</option></select></label>}
    <div className="form-grid">
      <label>Full name <span aria-hidden="true">*</span><input name="name" autoComplete="name" required maxLength={100} {...invalid('name')}/>{detail('name')}</label>
      <label>Phone number <span aria-hidden="true">*</span><input name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="+91" {...invalid('phone')}/>{detail('phone')}</label>
      <label>Project locality {intent!=='GENERAL'&&<span aria-hidden="true">*</span>}<input name="locality" required={intent!=='GENERAL'} maxLength={120} placeholder="Town or village" {...invalid('locality')}/>{detail('locality')}</label>
      <label>Email (optional)<input name="email" type="email" autoComplete="email" maxLength={160} {...invalid('email')}/>{detail('email')}</label>
      {!compact&&<><label>Service (optional)<select name="service" defaultValue={service??''}><option value="">Select a service</option>{services.filter(s=>s.slug!=='commercial-construction'||commercial).map(s=><option key={s.slug} value={s.slug}>{s.title}</option>)}</select></label>
      <label>Plot or built-up area in sq.ft (optional)<input name="area" defaultValue={initialArea} inputMode="decimal" maxLength={10} {...invalid('area')}/>{detail('area')}</label></>}
      {type==='JV'&&<><label>Road access<input name="access" maxLength={140}/></label><label>Ownership status (optional)<input name="ownership" maxLength={140}/></label></>}
      {type==='REFERRAL'&&<><label>Referred person’s name<input name="referredName" required maxLength={100}/></label><label>Referred person’s phone<input name="referredPhone" type="tel" required maxLength={30}/></label></>}
    </div>
    <label>Project requirements (optional)<textarea name="notes" rows={4} maxLength={1800}/></label>
    <label hidden aria-hidden="true">Website<input tabIndex={-1} name="website" autoComplete="off"/></label>
    <label className="check"><input type="checkbox" name="consent" value="yes" required/><span>I agree that FM Builders may use these details to respond to my request. Read the <Link href="/privacy">privacy notice</Link>.</span></label>
    {type==='REFERRAL'&&<label className="check"><input type="checkbox" name="permission" value="yes" required/><span>The referred person gave me permission to share their contact information.</span></label>}{detail('permission')}
    <button className="button" disabled={pending}>{pending?'Sending…':'Send enquiry'}</button>
  </form>;
}

export function ApplicationForm({job,enabled}:{job:string;enabled:boolean}) {
  const [pending,setPending]=useState(false);
  const [message,setMessage]=useState('');
  const [done,setDone]=useState(false);
  const status=useRef<HTMLParagraphElement>(null);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setPending(true);setMessage('');
    const form=new FormData(e.currentTarget);
    try {
      const res=await fetch('/api/public/application',{method:'POST',body:form});
      const data=await res.json();
      setMessage(res.ok?'Application received. Reference '+data.reference:data.error);
      setDone(res.ok);
    } catch {setMessage('Could not submit the application. Try again.');}
    finally {setPending(false);requestAnimationFrame(()=>status.current?.focus());}
  }
  if(!enabled)return <p className="notice">Online applications are unavailable for this role.</p>;
  return <div>{message&&<p className="notice" role={done?'status':'alert'} tabIndex={-1} ref={status}>{message}</p>}{!done&&<form onSubmit={submit} className="form-stack">
    <input type="hidden" name="job" value={job}/>
    <label>Full name<input name="name" required maxLength={100} autoComplete="name"/></label>
    <div className="form-grid"><label>Phone (or provide email)<input name="phone" type="tel" maxLength={30} autoComplete="tel"/></label><label>Email (or provide phone)<input name="email" type="email" autoComplete="email"/></label></div>
    <label>Relevant experience (optional)<input name="experience" maxLength={100}/></label>
    <label>Notes (optional)<textarea name="notes" maxLength={1500}/></label>
    <label>Resume as PDF (up to 5 MB)<input name="resume" type="file" accept="application/pdf,.pdf" required/></label>
    <label className="check"><input type="checkbox" name="consent" value="yes" required/><span>I agree that FM Builders may use my details and resume for recruitment. See <Link href="/privacy">privacy</Link>.</span></label>
    <button className="button" disabled={pending}>{pending?'Submitting…':'Submit application'}</button>
  </form>}</div>;
}
