// npm run art:fotos -- <pasta> <slug>=<rosto|cabeca|corpo|roupa|tronco|quadril|geral> ...: fotografa os modelos sem abrir o Chrome, com o
// jogo no ar na 5000. ETAPA=corpo fotografa a prévia (--rascunho ou --corpo).
const {app,BrowserWindow}=require('electron');const fs=require('node:fs');
const q=(o,a,d)=>({ossos:[o],acima:a,distancia:d,subir:0});
const C={tronco:[['parado',0,0],['parado',0,60],['parado',0,180],['pronto',0,0],['pronto',0,60],['pronto',0,240]].map(f=>[...f,q('spine_03',.1,2.6)]),
quadril:[['parado',0,0],['parado',0,120],['parado',0,180],['pronto',0,0],['pronto',0,60],['pronto',0,240]].map(f=>[...f,q('spine_01',.05,3)]),
rosto:[['parado',0,0],['parado',0,40],['parado',0,90]].map(f=>[...f,q('head',.1,1.7)]),
corpo:[0,90].map(g=>['parado',0,g,'corpo']),
roupa:[...[0,180].map(g=>['parado',0,g,q('spine_03',.02,1.45)]),...[0,180].map(g=>['parado',0,g,q('pelvis',-.1,1.45)]),['pronto',0,200,q('pelvis',-.05,1.3)],['pronto',0,250,q('pelvis',-.05,1.3)]],
cabeca:[['parado',0,0],['parado',0,40]].map(f=>[...f,q('head',.13,1.5)]),
geral:[...[0,40,90,180].map(g=>['parado',0,g,'corpo']),['parado',0,0,q('head',.13,2.3)],['parado',0,40,q('head',.13,2.3)],['parado',0,90,q('head',.13,2.3)],['pronto',0,325,'corpo']]};
app.whenReady().then(async()=>{const [pasta,...l]=process.argv.slice(process.argv.findIndex(a=>a.endsWith('fotos-3d.cjs'))+1);
const w=new BrowserWindow({show:false,width:1300,height:900,webPreferences:{offscreen:true}});
for(const x of l){const [slug,c]=x.split('=');try{await w.loadURL(`http://localhost:5000/design-system/personagens-3d?slug=${slug}&folha=corpo${process.env.ETAPA?"&etapa="+process.env.ETAPA:""}`);
await w.webContents.executeJavaScript(`(async()=>{for(let i=0;i<60&&!window.folha;i++)await new Promise(r=>setTimeout(r,500));document.querySelector('aside').style.display='none';document.querySelector('[role=img]').parentElement.style.cssText='position:fixed;inset:0;z-index:50;background:#a5a8b2';await new Promise(r=>setTimeout(r,500));await folha(${JSON.stringify(C[c])},${c==='geral'?4:c==='cabeca'||c==='corpo'?2:3});await new Promise(r=>setTimeout(r,700))})()`);
fs.writeFileSync(`${pasta}/${slug}-${c}.jpg`,(await w.webContents.capturePage()).toJPEG(88));console.log('foto',slug,c)}catch(e){console.log('ERRO',slug,e.message)}}app.quit()});
