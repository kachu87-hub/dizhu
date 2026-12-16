const L=require('./lib.js');const fs=require('fs');
(async()=>{const {b,pg}=await L.open();
const r=await pg.evaluate(()=>{const it=(typeof catItems==='function'?catItems():catItems);const G={};CAT_GROUPS.forEach(g=>G[g.id||g.k||g.g||g]=g.name||g.label||g.t||JSON.stringify(g).slice(0,40));return {G:CAT_GROUPS.map(g=>JSON.stringify(g).slice(0,80)),it:it.map(x=>({g:x.g,name:x.name,sub:x.sub,mat:(x.mat||[]).join('、'),code:x.code}))}});
fs.writeFileSync('/tmp/man/cat.json',JSON.stringify(r,null,1));console.log(r.G.slice(0,5));await b.close();})();
