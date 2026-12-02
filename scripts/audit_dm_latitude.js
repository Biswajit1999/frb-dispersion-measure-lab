"use strict";
// Descriptive latitude-stratified audit of the retained CHIME catalogue.
function audit(data){
 const events=data.events;
 if(!Array.isArray(events)||events.length!==data.catalog.events||events.some(e=>!Number.isFinite(e.dm)||e.dm<=0||!Number.isFinite(e.galactic_latitude)||Math.abs(e.galactic_latitude)>90||typeof e.repeater!=="boolean"))throw new Error("Invalid catalogue");
 const median=a=>{const s=[...a].sort((a,b)=>a-b);const i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
 const stats=rows=>({n:rows.length,median_dm:rows.length?median(rows.map(e=>e.dm)):null,target_percentile:rows.length?100*rows.filter(e=>e.dm<=data.target.dm).length/rows.length:null});
 const bins=[[0,10],[10,30],[30,90.000001]].map(([lo,hi])=>{const rows=events.filter(e=>Math.abs(e.galactic_latitude)>=lo&&Math.abs(e.galactic_latitude)<hi);return {abs_b_min:lo,abs_b_max:Math.min(hi,90),all:stats(rows),repeater_records:stats(rows.filter(e=>e.repeater)),nonrepeater_records:stats(rows.filter(e=>!e.repeater))}});
 if(bins.reduce((s,b)=>s+b.all.n,0)!==events.length)throw new Error("Incomplete partition");
 return {source:"data/frb20180916b-analysis.json",source_catalog_sha256:data.provenance.source_sha256,target_dm:data.target.dm,target_b_deg:data.target.galactic_b_deg,full:stats(events),bins,scope:"Event-weighted descriptive comparisons, not independent-source statistics; survey selection, Galactic disk and repeating-source multiplicity are not corrected. No causal latitude or progenitor inference."};
}
module.exports = audit;
if (require.main === module) {
 const fs=require("node:fs"), path=require("node:path");
 const root=path.resolve(__dirname,"..");
 const data=JSON.parse(fs.readFileSync(path.join(root,"data/frb20180916b-analysis.json"),"utf8"));
 const result=audit(data);
 console.log(JSON.stringify(result,null,2));
}
