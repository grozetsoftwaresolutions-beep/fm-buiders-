import type {Catalog} from './estimate';

type Extra=Catalog['extras'][number];
const options:Pick<Extra,'id'|'name'|'unit'|'area'|'min'|'max'|'group'>[]=[
  {id:'covered-parking',name:'Covered parking',unit:'sqft',area:'parking',min:'1',max:'10000'},
  {id:'staircase-headroom',name:'Staircase headroom',unit:'sqft',area:'headroom',min:'1',max:'10000'},
  {id:'recycling-tank',name:'Wastewater recycling tank',unit:'household',area:'none',min:'1',max:'100',group:'wastewater'},
  {id:'overhead-tank',name:'Overhead water tank',unit:'litre',area:'none',min:'1',max:'1000000'},
  {id:'compound-wall',name:'Compound wall',unit:'rft',area:'none',min:'1',max:'10000'},
  {id:'underground-sump',name:'Underground sump',unit:'litre',area:'none',min:'1',max:'1000000'},
  {id:'solar-panels',name:'Solar panels',unit:'fixed',area:'none',min:'1',max:'1'},
  {id:'main-gate',name:'Main gate',unit:'fixed',area:'none',min:'1',max:'1'},
  {id:'cctv',name:'CCTV and security',unit:'fixed',area:'none',min:'1',max:'1'},
  {id:'smart-home-automation',name:'Smart home automation',unit:'fixed',area:'none',min:'1',max:'1'},
  {id:'septic-tank',name:'Conventional septic tank',unit:'litre',area:'none',min:'1',max:'1000000',group:'wastewater'},
  {id:'lift',name:'Residential lift',unit:'fixed',area:'none',min:'1',max:'1'},
];

export function missingConstructionExtras(existing:Extra[]):Extra[] {
  return options.filter(option=>!existing.some(item=>item.id===option.id||(
    option.area!=='none'&&option.area===item.area))).slice(0,Math.max(0,30-existing.length)).map(option=>({
      ...option,description:'',ratePaise:null,included:[],overrides:{},brackets:[],free:false,tax:{mode:'unknown',bps:0},
    }));
}
