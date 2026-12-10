import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { type Report, inr, sqft } from './estimate';

export async function estimatePdf(report:Report, info:{id:string;version:string;date:Date;expires:Date;company:string;contact:string;logo?:Uint8Array;rateEffective?:Date;rateExpiry?:Date|null}) {
  const file=await PDFDocument.create();
  file.setTitle('Construction estimate | '+info.company);
  const normal=await file.embedFont(StandardFonts.Helvetica);
  const bold=await file.embedFont(StandardFonts.HelveticaBold);
  const ink=rgb(.08,.16,.26);
  let page=file.addPage([595.28,841.89]);
  let y=786;
  const clean=(text:string)=>text.replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\x20-\x7e]/g,' ');
  function write(text:string,size=11,strong=false) {
    const font=strong?bold:normal;
    const rows:string[]=[];
    let row='';
    for (const original of clean(text).split(/\s+/)) {
      for (const word of (original.match(/.{1,42}/g)??[''])) {
        const next=row?row+' '+word:word;
        if (font.widthOfTextAtSize(next,size)>490 && row) {rows.push(row);row=word;}
        else row=next;
      }
    }
    rows.push(row);
    for (const line of rows) {
      if (y<62) {page=file.addPage([595.28,841.89]);y=786;}
      page.drawText(line,{x:48,y,size,font,color:ink});
      y-=size+7;
    }
  }
  const section=(title:string)=>{y-=12;write(title,14,true);};
  if(info.logo){
    const logo=await file.embedPng(info.logo);
    const dimensions=logo.scale(Math.min(76/logo.width,42/logo.height));
    page.drawImage(logo,{x:48,y:y-dimensions.height,width:dimensions.width,height:dimensions.height});
    y-=dimensions.height+13;
  }
  write(info.company,15,true);
  write('Construction cost estimate',25,true);
  write('Reference: '+info.id);
  write('Rate version: '+info.version);
  const day=(d:Date)=>d.toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
  if(info.rateEffective)write('Rate effective '+day(info.rateEffective)+(info.rateExpiry?' | Rate expiry '+day(info.rateExpiry):''));
  write('Prepared '+day(info.date)+' | Report access until '+day(info.expires));
  section('Project inputs');
  write('Package: '+report.tier+' | Applied rate: '+inr(report.ratePaise)+' / sq.ft'+(report.upperFloorRatePaise&&report.floors.length>1?' (Ground) | '+inr(report.upperFloorRatePaise)+' / sq.ft (1st-3rd floors)':''));
  write('Floor areas: '+report.floors.map(sqft).join(', ')+' sq.ft');
  write('Measured area: '+sqft(report.measuredArea)+' sq.ft | Base billable area: '+sqft(report.baseArea)+' sq.ft');
  if (report.separatelyRatedArea) write('Separately rated area: '+sqft(report.separatelyRatedArea)+' sq.ft');
  if (report.coverage!=null) write('Approximate plot coverage: '+report.coverage+'% | Built-up to plot ratio: '+report.areaRatio+'. Confirm approval requirements with the engineer.');
  if (report.plot!==null) write('Plot area: '+sqft(report.plot)+' sq.ft');
  section('Itemised costs');
  report.lines.forEach(item=>write(item.name+'   '+inr(item.paise)));
  if (report.includedTaxPaise) write('Tax already included: '+inr(report.includedTaxPaise));
  if (report.addedTaxPaise) write('Tax added: '+inr(report.addedTaxPaise));
  const qualified=report.taxUnconfigured || Boolean(report.unknown.length);
  write((qualified?'Known amount':'Estimated total')+': '+inr(report.totalPaise),16,true);
  if (report.taxUnconfigured) write('Tax treatment is pending for part of this estimate.');
  if (report.unknown.length) write('Custom quote required: '+report.unknown.join(', '));
  if (report.phase.length) {section('Base cost by phase');report.phase.forEach(item=>write(item.name+'   '+inr(item.paise)));}
  write(report.duration?'Indicative duration: '+report.duration.min+' to '+report.duration.max+' days.':'Discuss the schedule with the engineer.');
  if (report.schedule?.length) {section('Indicative phase windows');report.schedule.forEach(p=>write(p.name+' | day '+p.fromDay+' to '+p.throughDay));}
  if (report.materials?.length) {section('Indicative material allowances');write('Confirm quantities before ordering.');report.materials.forEach(m=>write(m.name+'   '+sqft(m.quantityHundredths)+' '+m.unit));}
  if (report.includes.length) {section('Included');report.includes.forEach(item=>write(item));}
  if (report.excludes.length) {section('Excluded');report.excludes.forEach(item=>write(item));}
  section('Estimate conditions');
  write('An approximate estimate. A written scope and site review are required for a contract or approval.');
  write(report.disclaimer);
  if (info.contact) write(info.contact);
  const pages=file.getPages();
  for(let i=0;i<pages.length;i++){
    const current=pages[i];
    current.drawLine({start:{x:48,y:44},end:{x:547,y:44},thickness:.6,color:rgb(.74,.82,.87)});
    current.drawText(clean(info.company)+' | Page '+(i+1)+' of '+pages.length,{x:48,y:29,size:9,font:normal,color:ink});
  }
  return file.save();
}
