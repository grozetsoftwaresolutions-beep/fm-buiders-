import { catalogSchema } from './estimate';

export const residentialPlanningRates = catalogSchema.parse({
  tiers: [
    { id:'standard', name:'Standard', ratePaise:250_000, upperFloorRatePaise:220_000, description:'Plan a practical everyday home with a budget for durable, easy-care materials and straightforward fixtures.' },
    { id:'premium', name:'Premium', ratePaise:300_000, description:'Allow more room in your budget for upgraded flooring, refined interior details and a wider choice of kitchen and bathroom fixtures.' },
  ].map(tier=>({
    ...tier,
    includes:[],
    excludes:['Applicable taxes and optional work are confirmed in the detailed quote.'],
    tax:{mode:'unknown',bps:0},
  })),
  extras:[
    {id:'staircase-headroom',name:'Headroom (200 sq ft)',unit:'sqft',area:'headroom',min:'200',max:'200',useTierRate:true,ratePaise:null,description:'Adds 200 sq ft to the total built-up area at the selected package rate.'},
    {id:'overhead-tank',name:'Concrete Tank',unit:'litre',min:'500',max:'1000000',ratePaise:5_500,description:'RCC overhead water tank (approx. ₹55 per litre).'},
    {id:'underground-sump',name:'Sump',unit:'litre',min:'1000',max:'1000000',ratePaise:4_000,description:'RCC underground water storage sump (approx. ₹40 per litre).'},
    {id:'septic-tank',name:'Septic Tank',unit:'litre',min:'1000',max:'1000000',ratePaise:3_500,description:'RCC / brick masonry septic tank (approx. ₹35 per litre).'},
    {id:'solar-panels',name:'Solar Panel (3 kW)',unit:'fixed',min:'1',max:'1',ratePaise:15_000_000,description:'3 kW rooftop solar power system.'},
    {id:'compound-wall',name:'Compound Wall',unit:'rft',min:'1',max:'10000',ratePaise:275_000,description:'Perimeter brick masonry compound wall with foundation & plastering (approx. ₹2,750 per running foot).'},
  ].map(extra=>({...extra,tax:{mode:'unknown',bps:0}})),
  designArea:{min:100,max:10000,step:10},
  disclaimer:'This planning estimate uses the selected rate and entered built-up area. Site conditions, specifications, taxes and optional work are confirmed in a detailed quote.',
});
