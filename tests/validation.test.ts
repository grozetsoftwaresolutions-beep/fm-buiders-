import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {test} from 'vitest';
import {PDFDocument} from 'pdf-lib';
import {phone,leadSchema,safeLink,companySchema,defaultCompany} from '../src/lib/content-schema';
import {permits} from '../src/lib/policy';
import {csvCell} from '../src/lib/admin';
import {estimatePdf} from '../src/lib/pdf';
import {estimateReport} from '../src/lib/estimate';
import {catalog} from './fixtures';

test('normalises local and international phones',()=>{
  assert.equal(phone('98765 43210'),'+919876543210');
  assert.equal(phone('+1 202 555 0101'),'+12025550101');
  assert.equal(phone('123'),null);
});
test('requires locality and consent on project enquiries',()=>{
  const base={key:randomUUID(),type:'SERVICE',name:'Fictional QA',phone:'9876543210',locality:'Test Locality',consent:true};
  assert.equal(leadSchema.safeParse(base).success,true);
  assert.equal(leadSchema.safeParse({...base,locality:''}).success,false);
  assert.equal(leadSchema.safeParse({...base,consent:false}).success,false);
  assert.equal(leadSchema.safeParse({...base,type:'REFERRAL'}).success,false);
  assert.equal(leadSchema.safeParse({...base,type:'GENERAL',locality:''}).success,true);
});
test('restricts roles by data class and export or publication privilege',()=>{
  assert.equal(permits('CONTENT_EDITOR','leads'),false);
  assert.equal(permits('LEAD_MANAGER','export'),false);
  assert.equal(permits('RECRUITER','jobs'),true);
  assert.equal(permits('RECRUITER','rates'),false);
  assert.equal(permits('OWNER','company'),true);
});
test('rejects unsafe external schemes or credential-bearing URLs',()=>{
  for(const value of ['javascript:alert(1)','data:text/plain,x','http://example.com','https://a:b@example.com','//example.com'])assert.equal(safeLink(value),false);
  assert.equal(safeLink('https://example.com/map'),true);
  assert.equal(companySchema.safeParse({...defaultCompany,map:'file:///fake'}).success,false);
});
test('escapes dangerous CSV formula prefixes and embedded quotes',()=>{
  assert.equal(csvCell('=1+1'),'"\'=1+1"');
  assert.equal(csvCell(' +1'),'"\' +1"');
  assert.equal(csvCell('a"b'),'"a""b"');
});
test('produces a loadable A4 PDF from an immutable estimate report',async()=>{
  const result=estimateReport({unit:'sqft',tier:'demo-tier',floors:['1000'],extras:[]},catalog());
  const bytes=await estimatePdf(result,{id:randomUUID(),date:new Date('2026-12-03Z'),expires:new Date('2026-12-04Z'),version:randomUUID(),company:'Fixture',contact:''});
  const doc=await PDFDocument.load(bytes);
  assert.equal(doc.getTitle(),'Construction estimate | Fixture');
  assert.ok(doc.getPageCount()>0);
  assert.equal(doc.getPage(0).getWidth(),595.28);
});
