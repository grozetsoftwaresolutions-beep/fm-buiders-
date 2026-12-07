'use client';
import {useId,useState,type CSSProperties} from 'react';
import {Asset} from './asset';
import type {PublicImage} from '@/lib/media';

export function ImageComparison({first,second}:{first:PublicImage;second:PublicImage}) {
  const [position,setPosition]=useState(50);
  const label=useId();
  return <section className="image-comparison" aria-labelledby={label}>
    <h2 id={label}>Compare the two views</h2>
    <div className="comparison-stage" style={{'--reveal':position+'%'} as CSSProperties} aria-hidden="true">
      <Asset image={second} alt=""/>
      <Asset className="comparison-first" image={first} alt=""/>
    </div>
    <label>Reveal more of the earlier view
      <input type="range" min="0" max="100" value={position} onChange={e=>setPosition(e.target.valueAsNumber)} aria-valuetext={position+'% earlier view'}/>
    </label>
    <p>{first.caption} · {second.caption}</p>
  </section>;
}
