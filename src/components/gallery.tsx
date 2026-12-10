'use client';
import {useRef,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {Asset} from './asset';
import type {PublicImage} from '@/lib/media';

export function Gallery({images}:{images:PublicImage[]}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const last=useRef<HTMLElement|null>(null);
  const [index,setIndex]=useState(0);
  function go(direction:number){setIndex(x=>(x+direction+images.length)%images.length);}
  return <><div className="entry-grid">{images.map((image,i)=><button type="button" className="gallery-button" key={image.id} onClick={e=>{last.current=e.currentTarget;setIndex(i);dialog.current?.showModal();}} aria-label={'Open image '+(i+1)+': '+image.alt}><Asset image={image} showCaption/></button>)}</div>
    <dialog className="lightbox" ref={dialog} aria-label="Project gallery" onClose={()=>last.current?.focus()} onKeyDown={e=>{if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1);}}>
      <div className="actions"><button onClick={()=>dialog.current?.close()} className="button button-outline">Close gallery</button><span aria-live="polite">{index+1} of {images.length}</span></div>
      <div className="lightbox-stage">
        <button type="button" className="lightbox-arrow lightbox-arrow-left" onClick={()=>go(-1)} aria-label="Previous image"><ChevronLeft size={22} aria-hidden="true"/></button>
        <Asset image={images[index]} sizes="80vw" showCaption/>
        <button type="button" className="lightbox-arrow lightbox-arrow-right" onClick={()=>go(1)} aria-label="Next image"><ChevronRight size={22} aria-hidden="true"/></button>
      </div>
    </dialog>
  </>;
}
