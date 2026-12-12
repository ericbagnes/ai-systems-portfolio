// Reusable, deterministic retention calculations. No model in the arithmetic path.
export const MARKETS = {DE: {label: 'Germany', currency: 'EUR'}, US: {label: 'United States', currency: 'USD'}, UK: {label: 'United Kingdom', currency: 'GBP'}};
export const FLOW_SPECS = [
  {id:'welcome',name:'Welcome & first purchase',trigger:'Consented signup',steps:['Introduce personalized gifts','Photo and preview guidance','Relevant first-order offer'],exclusions:['Existing customer offer rules','Unsubscribed or suppressed'],goal:'First purchase without unnecessary discounting'},
  {id:'browse',name:'Browse recovery',trigger:'Identified product view',steps:['Return to viewed product','Explain personalization options'],exclusions:['Added to cart or checkout','Placed order','No marketing permission'],goal:'Return qualified shoppers to the right product'},
  {id:'cart',name:'Cart recovery',trigger:'Added to cart',steps:['Restore selected item','Answer photo and variant questions'],exclusions:['Checkout recovery takes priority','Placed order','Unsubscribed or suppressed'],goal:'Resume the purchase without duplicate journeys'},
  {id:'checkout',name:'Checkout recovery',trigger:'Checkout started',steps:['Recover configured product','Help with preview, payment and shipping','Test a margin-aware incentive'],exclusions:['Placed order since entry','Other active recovery messages','Unsubscribed or suppressed'],goal:'Recover purchases; verify configuration survives the link'},
  {id:'postpurchase',name:'After purchase',trigger:'Placed order',steps:['Product-specific operational guidance','Separate eligible marketing follow-up','Delivery-aware review request'],exclusions:['Duplicate order/shipping notifications','Unresolved support issue'],goal:'Separate operational messages from marketing; verify eligibility for each step'},
  {id:'crosssell',name:'Complementary gifts',trigger:'Delivered order + eligible audience',steps:['Suggest a complementary product','Show relevant styles'],exclusions:['Product already purchased','Memorial sensitivity','Unresolved support issue'],goal:'Increase repeat purchase with a relevant offer'},
  {id:'winback',name:'Winback & new designs',trigger:'Eligible lapse since purchase',steps:['New designs in preferred category','Relevant occasion'],exclusions:['Recent purchase','Unsubscribed or suppressed','Memorial sensitivity'],goal:'Earn another purchase without a false replenishment assumption'},
  {id:'memorial',name:'Memorial care',trigger:'Explicit memorial-product context',steps:['Restrained product assistance','Sensitive delivery-aware follow-up'],exclusions:['Celebratory pet-birthday messaging','Aggressive urgency','Assumed personal bereavement'],goal:'Respect purchase context and avoid incompatible messaging'},
].map(flow=>({...flow,exclusions:[...flow.exclusions,'Marketing steps: no valid permission or suppressed','Global message frequency / overlapping journeys']}));
export function ratio(n,d) { return d > 0 ? n/d : null; }
export function summarize(rows) {
  const totals = Object.fromEntries(['recipients','delivered','clicks','orders','revenue','discounts','costs','bounces','complaints'].map(k=>[k,rows.reduce((s,r)=>s+Number(r[k]||0),0)]));
  for(const k of ['revenue','discounts','costs']) totals[k]=Math.round(totals[k]*100)/100;
  return {...totals,rpr:ratio(totals.revenue,totals.recipients),aov:ratio(totals.revenue,totals.orders),ctr:ratio(totals.clicks,totals.delivered),conversion:ratio(totals.orders,totals.delivered),contribution:Math.round((totals.revenue-totals.costs)*100)/100};
}
export function change(current,previous) { return previous ? (current-previous)/Math.abs(previous) : null; }
export function performance(rows,market='DE',days=14,flow='all') {
  if(!MARKETS[market] || ![7,14].includes(days)) throw new Error('Unsupported market or period');
  if(flow!=='all'&&!FLOW_SPECS.some(f=>f.id===flow)) throw new Error('Unsupported workflow');
  const dates=[...new Set(rows.map(r=>r.date))].sort();
  const selected=dates.slice(-days), earlier=dates.slice(-2*days,-days);
  const select=d=>rows.filter(r=>r.market===market&&d.includes(r.date)&&(flow==='all'||r.flow===flow));
  const current=select(selected),previous=select(earlier);
  return {market,currency:MARKETS[market].currency,days,range:[selected[0],selected.at(-1)],previousRange:[earlier[0],earlier.at(-1)],current:summarize(current),previous:summarize(previous),daily:selected.map(date=>({date,...summarize(current.filter(r=>r.date===date))})),flows:FLOW_SPECS.filter(f=>flow==='all'||f.id===flow).map(f=>({...f,current:summarize(current.filter(r=>r.flow===f.id)),previous:summarize(previous.filter(r=>r.flow===f.id))}))};
}
export function observations(report) {
  const findings=[];
  for(const f of report.flows) {
    const drop=change(f.current.rpr,f.previous.rpr);
    if(f.previous.rpr>0 && drop<-.15) findings.push({id:f.id+'-rpr',flow:f.id,title:f.name+': revenue per recipient fell',detail:`${(drop*100).toFixed(1)}% versus the preceding ${report.days} days. Check delivery, conversion, order value and audience mix before choosing a cause.`,hypothesis:'A change in conversion, product mix or eligibility may explain the decline.',priority:'High'});
    if(f.current.revenue>f.previous.revenue && f.current.contribution<f.previous.contribution) findings.push({id:f.id+'-margin',flow:f.id,title:f.name+': revenue rose, modeled contribution fell',detail:'Inspect discount use and variable costs. Revenue is already net of discounts; do not subtract them twice.',hypothesis:'The mix of incentives or products may be lowering contribution.',priority:'High'});
  }
  return findings;
}
export function makeDemo(now=new Date()) {
  const products=[{id:'portrait',name:'Watercolor pet portrait',category:'Wall art',url:'https://store.example.test/products/sample',context:'Photo-based artwork; optional frame'}, {id:'mug',name:'Personalized pet mug',category:'Drinkware',url:'https://store.example.test/products/sample',context:'Gift; product-specific personalization'}, {id:'keychain',name:'Watercolor portrait keychain',category:'Accessories',url:'https://store.example.test/products/sample',context:'Quantity offer; shape variants'}, {id:'socks',name:'Pet-photo socks',category:'Apparel',url:'https://store.example.test/products/sample',context:'Photo upload and size selection'}, {id:'memorial',name:'Personalized memorial keepsake',category:'Memorial',url:'https://store.example.test/products/sample',context:'Sensitive context; no assumption of personal loss'}];
  const rows=[];
  for(let day=0;day<28;day++) for(const [mi,market] of Object.keys(MARKETS).entries()) for(const [fi,f] of FLOW_SPECS.entries()) {
    const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-28+day)).toISOString().slice(0,10);
    const recipients=60+(day*13+fi*17+mi*11)%80,delivered=recipients-1-(day%3),clicks=Math.round(delivered*(.09+fi*.003));
    const bad=market==='DE'&&f.id==='checkout'&&day>=14;
    const orders=Math.max(1,Math.round(delivered*(bad?.018:.045+(fi%3)*.009)));
    const discounted=f.id==='crosssell'&&day>=14;
    const revenue=Math.round(orders*(discounted?46:35+fi)*100)/100;
    rows.push({date,market,flow:f.id,recipients,delivered,clicks,orders,revenue,discounts:orders*(discounted?12:3),costs:Math.round(revenue*(discounted?.91:.48)*100)/100,bounces:recipients-delivered,complaints:0,source:'synthetic'});
  }
  const names=['Alex','Sam','Jordan','Taylor','Casey','Morgan','Robin','Jamie','Drew','Avery','Riley','Quinn'];
  const customers=names.map((name,i)=>({id:'demo-'+String(i+1).padStart(3,'0'),name:name+' (demo)',email:'demo'+(i+1)+'@example.invalid',market:Object.keys(MARKETS)[i%3],pet:['Dog','Cat','Horse','Unknown'][i%4],product:products[i%products.length].name,stage:['Browsing','Checkout','Customer','Returning'][i%4],orders:i%4,revenue:(i%4)*39,consent:i===3?'Suppressed':'Synthetic consent only',sensitive:i%5===4,timeline:[{event:'Viewed product',detail:products[i%products.length].name},{event:i%4>1?'Placed order':'Started personalization',detail:'Simulated activity; not a real customer'}]}));
  const tasks=[
    ['dashboard','Private dashboard','Validate login, persistence and responsive dashboard.','In progress'],
    ['account','Create Klaviyo test account','Owner sign-up and email verification required.','Blocked'],
    ['connect','Connect Claude + Klaviyo','Authorize official MCP connector; confirm account identity.','Blocked'],
    ...FLOW_SPECS.map(f=>['flow-'+f.id,f.name,'Build draft, validate trigger and exclusions, capture evidence.','Planned']),
    ['sync','Verify cloud synchronization','Connect only the allowlisted test account and inspect persisted results.','Blocked'],
    ['loom','Rehearse Loom','Demonstrate one complete journey and one data investigation.','Planned'],
    ['handoff','Claude handoff test','Retrieve customer, analyze KPI, save experiment, verify result.','Planned'],
    ['package','Package reusable e-commerce system','After real account validation: skill, install steps, scope and proof limits.','Planned'],
  ].map(([id,title,detail,status])=>({id,title,detail,status,evidence:''}));
  return {version:1,seeded_at:now.toISOString(),products,rows,customers,tasks};
}
