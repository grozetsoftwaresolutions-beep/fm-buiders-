'use client';

import {useId} from 'react';
import {House,Layers3,Package,SlidersHorizontal,UserRound,ChartNoAxesColumnIncreasing,Check} from 'lucide-react';
import {CALC_TEXT,type CalcLang} from '@/lib/calculator-i18n';

const stageIcons=[House,Layers3,Package,SlidersHorizontal,UserRound,ChartNoAxesColumnIncreasing];

export function EstimateProgress({step,lang='en'}:{step:number;lang?:CalcLang}) {
  const t=CALC_TEXT[lang];
  const progress=step*20;
  return <div className="estimate-progress">
    <ol aria-label="Estimate stages">{stageIcons.map((Icon,index)=>{const label=t.stages[index];return <li key={index} data-complete={index<step} aria-current={index===step?'step':undefined}>
      <span aria-hidden="true">{index<step?<Check size={17}/>:<Icon size={17}/>}</span>{label}
      {index<step&&<span className="estimate-sr-only">, complete</span>}
    </li>;})}</ol>
    <div><span>{step===5?t.estimateReady:t.stepOf(step)}</span><span>{progress}%</span></div>
    <progress aria-label="Estimate progress" value={progress} max={100}/>
  </div>;
}

export function QuantityField({label,value,onChange,min,max,increment=.01,choices=[],optional=false,choiceLabel,placeholder,lang='en'}:{
  label:string;value:string;onChange:(value:string)=>void;min:number;max:number;increment?:number;choices?:number[];optional?:boolean;choiceLabel?:(choice:number)=>string;placeholder?:string;lang?:CalcLang;
}) {
  const t=CALC_TEXT[lang];
  const id=useId();
  const invalid=value!==''&&(Number(value)<min||Number(value)>max);
  const options=choices.filter(choice=>choice>=min&&choice<=max);
  return <div className="quantity-field">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="number" inputMode={increment===1?'numeric':'decimal'} required={!optional} placeholder={placeholder} aria-invalid={invalid||undefined} aria-describedby={invalid?id+'-range':undefined} min={min} max={max}
      step={increment} value={value} onChange={event=>onChange(event.target.value)}
      onBlur={()=>{if (value&&Number.isFinite(Number(value))) onChange(String(Number(value)));}}/>
    {invalid&&<p className="quantity-error" id={id+'-range'}>{t.rangeError(min,max)}</p>}
    {options.length>0&&<div className="quantity-presets" role="group" aria-label={label+' presets'}>
      {options.map(choice=><button type="button" key={choice} aria-pressed={Number(value)===choice}
        onClick={()=>onChange(String(choice))}>{choiceLabel?.(choice)??new Intl.NumberFormat('en-IN').format(choice)}</button>)}
    </div>}
  </div>;
}
