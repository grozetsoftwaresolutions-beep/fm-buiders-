'use client';
export default function AdminError({reset}:{reset:()=>void}){
  return <main id="main" className="section wrap"><h1>The workspace could not load</h1><p>Refresh after checking the database connection.</p><button className="button" onClick={reset}>Try again</button></main>;
}
