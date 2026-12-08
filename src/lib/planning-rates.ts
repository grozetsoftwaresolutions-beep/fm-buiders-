import { catalogSchema } from './estimate';

export const residentialPlanningRates = catalogSchema.parse({
  tiers: [
    { id:'standard', name:'Standard', ratePaise:250_000, description:'Plan a practical everyday home with a budget for durable, easy-care materials and straightforward fixtures.' },
    { id:'premium', name:'Premium', ratePaise:300_000, description:'Allow more room in your budget for upgraded flooring, refined interior details and a wider choice of kitchen and bathroom fixtures.' },
    { id:'luxury', name:'Luxury', ratePaise:350_000, description:'Plan for a more tailored home with room in the budget for distinctive materials, custom detailing and high-end fixtures.' },
  ].map(tier=>({
    ...tier,
    includes:[],
    excludes:['Applicable taxes and optional work are confirmed in the detailed quote.'],
    tax:{mode:'unknown',bps:0},
  })),
  extras:[
    {id:'staircase-headroom',name:'Headroom (200 sq ft)',unit:'sqft',area:'headroom',min:'200',max:'200',useTierRate:true,ratePaise:null,description:'Adds 200 sq ft to the total built-up area.'},
    {id:'recycling-tank',name:'Wastewater Recycling Tank',unit:'fixed',min:'1',max:'1',ratePaise:null,group:'wastewater',description:'Alternative to a septic tank.'},
    {id:'overhead-tank',name:'Overhead Concrete Tank',unit:'litre',min:'1',max:'1000000',ratePaise:5_500},
    {id:'compound-wall',name:'Compound Wall',unit:'rft',min:'1',max:'10000',ratePaise:275_000},
    {id:'underground-sump',name:'Underground Sump',unit:'litre',min:'1',max:'1000000',ratePaise:4_000},
    {id:'solar-panels',name:'Solar Panels (3 kW)',unit:'fixed',min:'1',max:'1',ratePaise:15_000_000},
    {id:'main-gate',name:'Main Gate (MS / Sliding)',unit:'fixed',min:'1',max:'1',ratePaise:12_500_000},
    {id:'smart-home-automation',name:'Smart Home Automation',unit:'fixed',min:'1',max:'1',ratePaise:2_000_000},
    {id:'septic-tank',name:'Conventional Septic Tank',unit:'litre',min:'1',max:'1000000',ratePaise:3_500,group:'wastewater'},
    {id:'lift',name:'Lift (4 Passengers)',unit:'fixed',min:'1',max:'1',ratePaise:80_000_000},
  ].map(extra=>({description:'',...extra,tax:{mode:'unknown',bps:0}})),
  designArea:{min:100,max:10000,step:10},
  disclaimer:'This planning estimate uses the selected rate and entered built-up area. Site conditions, specifications, taxes and optional work are confirmed in a detailed quote.',
});
