// Source-weighted CHIME/FRB Catalog 1 DM comparison, run node scripts/audit_source_weighted_dm.cjs.
// Input data/chime-catalog-1.json Git blob b0bea6d1c583c78889e3a92c9e2f47806602d43b; CHIME/FRB (2021), doi:10.3847/1538-4365/ac33ab.
// Literature checked 2026-12-22: CHIME Catalog 1 first repeater detection, DM distributions, selection.
// The paper already compares first-detected repeaters with apparent nonrepeaters. This is a
// bounded reproduction and weighting sensitivity audit, not a new population result.
// Group by repeater_of, otherwise unique TNS name; use first TOA or within-source median.
// Latitude cut uses first observed latitude for each source. Excess DM kept signed.
// Bootstrap resamples sources separately within each class; does NOT correct exposure, detection
// efficiency, foreground covariance or repeat misclassification. Event-level differences are
// descriptive, not independent bootstrap samples. Coding assistance; five checks executed.
function analyze(raw){
 function median(v){if(!v.length)return null;v=[...v].sort((a,b)=>a-b);const i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2}
 function quantile(v,p){const a=[...v].sort((a,b)=>a-b);return a[Math.floor(p*(a.length-1))]}
 function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
 const fields=["fitburst_dm","dm_excess_ne2001","dm_excess_ymw16"];
 const valid=raw.filter(x=>typeof x.tns_name==="string"&&Number.isFinite(x.toa)&&Number.isFinite(x.gb)&&fields.every(k=>Number.isFinite(x[k]))&&x.fitburst_dm>0);
 const groups=new Map();for(const p of valid){const key=p.repeater_of?"R:"+p.repeater_of:"S:"+p.tns_name;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 function sourceRows(mode){if(mode==="event")return valid.map(x=>({...x,id:x.tns_name,repeat:!!x.repeater_of,lat:Math.abs(x.gb)}));return [...groups].map(([id,rows])=>{const first=[...rows].sort((a,b)=>a.toa-b.toa)[0];const vals=Object.fromEntries(fields.map(k=>[k,mode==="first"?first[k]:median(rows.map(x=>x[k]))]));return {id,repeat:id.startsWith("R:"),lat:Math.abs(first.gb),n:rows.length,...vals}})}
 function stats(rows,cut,key,mode){
  const d=rows.filter(x=>x.lat>=cut),rep=d.filter(x=>x.repeat).map(x=>x[key]),single=d.filter(x=>!x.repeat).map(x=>x[key]);if(rep.length<3||single.length<3)return {cut,key,mode,nR:rep.length,nS:single.length,status:"insufficient"};
  const mr=median(rep),ms=median(single),rand=rng(20261222);const ci=mode==="event"?null:Array.from({length:2000},()=>median(rep.map(()=>rep[Math.floor(rand()*rep.length)]))-median(single.map(()=>single[Math.floor(rand()*single.length)])));
  return {cut,key,mode,nR:rep.length,nS:single.length,medianR:mr,medianS:ms,difference:mr-ms,bootstrap95:ci?[quantile(ci,.025),quantile(ci,.975)]:null}
 }
 const results=[];for(const mode of ["event","first","median"])for(const cut of [0,10,20,30])for(const key of fields)results.push(stats(sourceRows(mode),cut,key,mode));
 const checks=[];function assert(ok,n){if(!ok)throw Error(n);checks.push(n)}
 assert(valid.length===535&&new Set(valid.map(x=>x.event_number)).size===535,"unique event records");
 assert(groups.size===492&&[...groups.keys()].filter(x=>x.startsWith("R:")).length===18,"source grouping count");
 assert(sourceRows("first").length===sourceRows("median").length,"one row per source");
 assert(results.filter(x=>x.mode==="event").every(x=>!x.bootstrap95),"no event-level independent bootstrap");
 assert(median([2,1,3,4])===2.5,"median even length");
 return {inputEvents:raw.length,validEvents:valid.length,sources:groups.size,repeaterSources:[...groups.keys()].filter(x=>x.startsWith("R:")).length,checks,results}
}
if(require.main===module)console.log(JSON.stringify(analyze(require("../data/chime-catalog-1.json")),null,2));
module.exports={analyze};
