'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {Menu,X,ChevronDown,Calculator,ArrowLeft} from 'lucide-react';
import {primary} from '@/lib/paths';
import {services as brochureServices} from '@/lib/brochure';

const services=brochureServices.map(s=>[s.title,'/services/'+s.slug] as const);
function subpages(href:string,commercial:boolean):readonly (readonly [string,string])[]{
  if(href==='/services')return services;
  if(href==='/pricing')return [
    ['Residential','/pricing/residential'],['Design','/pricing/design'],...(commercial?[['Commercial','/pricing/commercial'] as const]:[]),
  ];
  return [];
}
export function Nav({commercial=false}:{commercial?:boolean}) {
  const path=usePathname();
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const desktop=useRef<HTMLElement>(null);
  const [open,setOpen]=useState(false);
  const [estimateClicked,setEstimateClicked]=useState(false);
  const [pointing,setPointing]=useState(false);
  useEffect(()=>{
    if(estimateClicked||path==='/cost-calculator')return;
    const t1=window.setTimeout(()=>setPointing(true),1100);
    const interval=window.setInterval(()=>{
      setPointing(prev=>!prev);
    },2200);
    return ()=>{window.clearTimeout(t1);window.clearInterval(interval);};
  },[estimateClicked,path]);
  function show() {dialog.current?.showModal();setOpen(true);}
  function hide() {dialog.current?.close();}
  useEffect(()=>{
    if (!open) return;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow='';};
  },[open]);
  useEffect(()=>{
    function closeOutside(event:PointerEvent){
      desktop.current?.querySelectorAll('details[open]').forEach(item=>{
        if(event.target instanceof Node&&!item.contains(event.target))item.removeAttribute('open');
      });
    }
    document.addEventListener('pointerdown',closeOutside);
    return ()=>document.removeEventListener('pointerdown',closeOutside);
  },[]);
  return <>
    <nav className="main-nav" aria-label="Main navigation" ref={desktop}>
      {primary.map(([label,href])=>{
        const children=subpages(href,commercial);
        return <div
          className="nav-group"
          key={href}
          onMouseEnter={e=>{
            if(children.length===0||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
            desktop.current?.querySelectorAll('details[open]').forEach(item=>{
              if(!e.currentTarget.contains(item))item.removeAttribute('open');
            });
            e.currentTarget.querySelector('details')?.setAttribute('open','');
          }}
          onMouseLeave={e=>{
            if(children.length===0||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
            e.currentTarget.querySelector('details')?.removeAttribute('open');
          }}
        >
          <Link href={href} aria-current={path===href?'page':undefined}>{label}</Link>
          {children.length>0&&<details onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.removeAttribute('open');e.currentTarget.querySelector('summary')?.focus();}}}>
            <summary aria-label={'More '+label.toLowerCase()}><ChevronDown size={13}/></summary>
            <div className="nav-popover">{children.map(([title,url])=><Link key={url} href={url} onClick={e=>e.currentTarget.closest('details')?.removeAttribute('open')}>{title}</Link>)}</div>
          </details>}
        </div>;
      })}
    </nav>
    <div className="header-cta-group">
      <Link
        className={!estimateClicked&&path!=='/cost-calculator'?'button button-small header-estimate header-estimate-shake':'button button-small header-estimate'}
        href="/cost-calculator"
        onClick={()=>setEstimateClicked(true)}
      ><Calculator size={16}/> Get Free Estimate</Link>
      {!estimateClicked&&path!=='/cost-calculator'&&<div
        className="header-engineer-guide"
        aria-hidden="true"
      >
        <ArrowLeft size={15} className="engineer-arrow" aria-hidden="true"/>
        <span className={`engineer-stage ${pointing?'is-pointing':'is-front'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/engineer-guide-front.png" alt="" className="engineer-avatar engineer-front" width={92} height={68}/>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/engineer-guide.jpg" alt="" className="engineer-avatar engineer-point" width={92} height={68}/>
        </span>
      </div>}
    </div>
    <button className="menu-trigger" type="button" ref={trigger} onClick={show} aria-expanded={open} aria-controls="mobile-menu" aria-label="Open navigation"><Menu size={24}/></button>
    <dialog className="drawer" ref={dialog} id="mobile-menu" aria-label="Mobile navigation" onClick={e=>{if(e.target===e.currentTarget)hide();}} onClose={()=>{setOpen(false);trigger.current?.focus();}}>
      <div className="drawer-inner">
        <button className="icon-button drawer-close" onClick={hide} aria-label="Close navigation"><X/></button>
        <nav aria-label="Mobile navigation links">
          {primary.map(([label,href])=>{
            const children=subpages(href,commercial);
            return <div className="drawer-item" key={href}><Link href={href} onClick={hide} aria-current={href===path?'page':undefined}>{label}</Link>
              {children.length>0&&<details><summary aria-label={'More '+label.toLowerCase()}><ChevronDown size={16}/></summary>
                <div className="drawer-submenu">{children.map(([name,url])=><Link href={url} onClick={hide} key={url}>{name}</Link>)}</div></details>}
            </div>;
          })}
        </nav>
        <Link className="button" href="/cost-calculator" onClick={hide}><Calculator size={18}/> Get Free Estimate</Link>
      </div>
    </dialog>
  </>;
}
