import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const bits = inflateSync(Buffer.from(read("shapes.txt"), "base64"));
if (bits.length !== 49152) throw Error("shape pool size");
const audit = new Function("bits", read("web/anatomy.js") + "\n" +
  read("web/lineage.js").split("let labF")[0] + `
const seen=new Set(),counts=[];
for(let family=0;family<6;family++){
 let total=0,checked=0,distinct=0;
 for(let i=0;i<65536;i++){
   if(!(bits[8192*family+(i>>3)]&(1<<(i&7))))continue;
   total++;
   if(checked>=8500)continue;
   checked++;
   const genes=unpack5(i).concat(0,0);
   const pixels=new Uint8Array(4080);
   showKin({fillRect(x,y){pixels[60*y+x]=1}},family,genes,-1,true);
   const words=new Uint16Array(255);
   for(let p=0;p<pixels.length;p++)if(pixels[p])words[p>>4]|=1<<(p&15);
   const key=String.fromCharCode(...words);
   if(!seen.has(key)){distinct++;seen.add(key)}
 }
 counts.push({family:kin[family],total,checked,distinct})
}
if(seen.size<50000)throw Error("silhouette regression "+seen.size)
return counts
`);
console.table(audit(bits));
