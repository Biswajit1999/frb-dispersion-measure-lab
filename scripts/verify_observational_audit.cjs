// Coding-assisted verification of pinned observations and independent scientific invariants.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),cp=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..');const {inputBlob,...expected}=JSON.parse(fs.readFileSync(path.join(root,"research/source-weighted-dm-audit.json"),'utf8'));
const bytes=fs.readFileSync(path.join(root,"data/chime-catalog-1.json"));assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),inputBlob);
const actual=JSON.parse(cp.execFileSync(process.execPath,[path.join(root,"scripts/audit_source_weighted_dm.cjs")],{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024}));
function compare(a,b,k){if(typeof a==='number'){const tol=k.endsWith('.t0Hjd')?1e-5:1e-6*Math.max(1e-12,Math.abs(b),Math.abs(a));assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol,k+': '+a+' vs '+b);}else if(a&&typeof a==='object'){assert.deepEqual(Object.keys(a),Object.keys(b),k);for(const p of Object.keys(a))compare(a[p],b[p],k+'.'+p);}else assert.equal(a,b,k);}
compare(actual,expected,'result');
assert.equal(actual.validEvents,535);assert.equal(actual.sources,492);assert.equal(actual.repeaterSources,18);assert.equal(actual.results.length,36);for(const x of actual.results.filter(x=>x.cut===0)){assert.equal(x.nS,474);assert.equal(x.nR,x.mode==="event"?61:18);if(x.mode==="event")assert.equal(x.bootstrap95,null);else assert.ok(x.bootstrap95[0]<=x.bootstrap95[1]);}
console.log('Pinned observations and numerical replay passed');
