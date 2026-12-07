'use client';
import Link from 'next/link';
export default function PublicError({reset}:{reset:()=>void}){
  return <div className="section wrap"><h1>This page is temporarily unavailable</h1><p>Try loading it again in a moment.</p><div className="actions"><button className="button" onClick={reset}>Try again</button><Link href="/">Go to home</Link></div></div>;
}
