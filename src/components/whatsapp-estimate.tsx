'use client';

import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {MessageCircle} from 'lucide-react';
import {phone} from '@/lib/content-schema';

const DEFAULT_WHATSAPP = '+919566305001';

export function WhatsAppEstimate({recipient,company}:{recipient:string;company:string}) {
  const [error,setError]=useState('');
  const destination=phone(recipient||DEFAULT_WHATSAPP)||phone(DEFAULT_WHATSAPP)!;

  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!destination) return;
    const form=event.currentTarget;
    const data=new FormData(form);
    const value=(name:string)=>String(data.get(name)??'').trim();
    const name=value('name');
    const sender=phone(value('phone'));
    if (!name || !sender) {
      const field=name?'phone':'name';
      setError(name?'Enter a valid phone number, including the country code for numbers outside India.':'Enter your full name.');
      form.querySelector<HTMLInputElement>('input[name="'+field+'"]')?.focus();
      return;
    }
    setError('');
    const email=value('email'),location=value('location'),area=value('area'),notes=value('notes');
    const message=[
      '*Free Construction Estimate Request*',
      '',
      `Hello ${company}, I'd like a free estimate for my construction project.`,
      '',
      `*Name:* ${name}`,
      `*Phone:* ${sender}`,
      ...(email?[`*Email:* ${email}`]:[]),
      ...(location?[`*Plot Location:* ${location}`]:[]),
      ...(area?[`*Plot Area:* ${Number(area).toLocaleString('en-IN',{maximumFractionDigits:2})} sq.ft`]:[]),
      ...(notes?['','*Additional Notes:*',notes]:[]),
      '',
      'Thank you!',
    ].join('\n');
    window.location.assign('https://wa.me/'+destination.slice(1)+'?text='+encodeURIComponent(message));
  }

  return <form className="quick-estimate-form form-stack" method="post" onSubmit={submit} aria-describedby="quick-estimate-note">
    <div className="form-grid">
      <label>Full name *<input name="name" autoComplete="name" maxLength={100} required aria-describedby={error?'quick-estimate-error':undefined}/></label>
      <label>Phone *<input type="tel" name="phone" autoComplete="tel" maxLength={30} required aria-describedby={error?'quick-estimate-error':undefined}/></label>
    </div>
    <label>Email <span className="quick-optional">(optional)</span><input type="email" name="email" autoComplete="email" maxLength={150}/></label>
    <div className="form-grid">
      <label>Plot location <span className="quick-optional">(optional)</span><input name="location" maxLength={120} placeholder="e.g. Kumbakonam"/></label>
      <label>Plot area in sq.ft <span className="quick-optional">(optional)</span><input type="number" name="area" inputMode="decimal" min=".01" max="1000000" step=".01" placeholder="e.g. 1200"/></label>
    </div>
    <label>Additional notes <span className="quick-optional">(optional)</span><textarea name="notes" rows={3} maxLength={500} placeholder="Tell us about the floors, scope or features you have in mind."/></label>
    {error&&<p className="error" role="alert" id="quick-estimate-error">{error}</p>}
    <button className="button" type="submit" disabled={!destination}><MessageCircle size={19} aria-hidden="true"/> Request free estimate</button>
    <p id="quick-estimate-note" className="muted">{destination?'Opens WhatsApp with your details ready to review and send.':<>WhatsApp estimates are currently unavailable. <Link href="/contact">See other ways to contact us.</Link></>}</p>
  </form>;
}
