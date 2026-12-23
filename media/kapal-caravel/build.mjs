import{build}from'esbuild';import fs from'fs';
const r=await build({entryPoints:['app.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'none'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const F=[['alegreya','Alegreya',700,'normal'],['alegreya-sans','Alegreya Sans',400,'normal'],['alegreya-sans','Alegreya Sans',400,'italic'],['alegreya-sans','Alegreya Sans',500,'normal'],['alegreya-sans','Alegreya Sans',700,'normal']];
const css=F.map(([p,n,w,s])=>`@font-face{font-family:"${n}";font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-${s}.woff2`).toString('base64')}) format("woff2")}`).join('');
const h=fs.readFileSync('page.html','utf8').replace('/*FONTS*/',()=>css).replace('/*APP*/',()=>js);
fs.writeFileSync('Caravel_3D.html',h.replace('<!DOCTYPE html>',()=>'<!DOCTYPE html>\n<!-- Memuat Three.js (MIT, (c) three.js authors) dan huruf Alegreya (SIL OFL 1.1). -->'));console.log((h.length/1024|0)+' KB');
