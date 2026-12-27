// Envoi, réduction et lecture des photos et logos
import { SUPA_KEY, SUPA_URL } from "./supabase.js";

// Players DB (Supabase only) 
// Structure: { id, name, game, league, role, team, avatar_url, avatar_file }
// avatar_url → priorité 1 : URL externe
// avatar_file → priorité 2 : nom de fichier dans Supabase Storage (bucket "avatars")
// Sinon → avatar par défaut (initiales)

export const AVATARS_BUCKET = SUPA_URL + "/storage/v1/object/public/avatars/";

export function getAvatarSrc(player) {
 if ((player&&player.photo_url)) return player.photo_url;
 if ((player&&player.avatar_url)) return player.avatar_url;
 if ((player&&player.avatar_file)) return AVATARS_BUCKET + encodeURIComponent(player.avatar_file);
 return null; // → afficher les initiales
}

// ── Player Supabase helpers ──────────────────────────────────────

export async function _playerFetch(path, opts={}) {
 const headers = {
  "apikey": SUPA_KEY,
  "Authorization": "Bearer " + SUPA_KEY,
  "Content-Type": "application/json",
  ...(opts.headers||{}),
 };
 const res = await fetch(SUPA_URL + "/rest/v1/" + path, {...opts, headers});
 if (!res.ok) {
  let err;
  try { err = await res.json(); } catch(e) { err = {message: await res.text()}; }
  throw new Error(err.message || JSON.stringify(err));
 }
 const text = await res.text();
 return text ? JSON.parse(text) : null;
}

export async function supaFetchPlayers() {
 const fields = "id,name,game,league,role,team,photo_url,avatar_url,avatar_file,team_logo_url";
 const limit = 1000;
 // 3 pages en parallèle (au lieu d'une après l'autre), puis la suite si besoin
 const page = off => _playerFetch(`players?select=${fields}&order=name.asc&limit=${limit}&offset=${off}`).catch(() => null);
 const first = await Promise.all([0, 1, 2].map(i => page(i * limit)));
 if (!first[0]) return first[0];
 let all = first.flatMap(b => b || []);
 let offset = 3 * limit;
 if ((first[2] || []).length === limit) {
  while (offset < 100000) {
   const batch = await page(offset);
   if (!batch || batch.length === 0) break;
   all = all.concat(batch);
   if (batch.length < limit) break;
   offset += limit;
  }
 }
 return all;
}

// Retire le fond blanc d'une image (remplissage depuis les bords : le blanc à l'intérieur du maillot est gardé)
export async function removeWhiteBgBlob(src){
 const blob=await (await fetch(src)).blob();
 const url=URL.createObjectURL(blob);
 try{
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});
  // réduit d'abord (max 360 px) : 10 à 50× moins de pixels à traiter et à envoyer
  const sc=Math.min(1,360/Math.max(img.naturalWidth,img.naturalHeight));
  const W=Math.max(1,Math.round(img.naturalWidth*sc)),H=Math.max(1,Math.round(img.naturalHeight*sc));const c=document.createElement("canvas");c.width=W;c.height=H;
  const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,W,H);const im=x.getImageData(0,0,W,H);const d=im.data;
  const white=i=>d[i+3]>0&&d[i]>232&&d[i+1]>232&&d[i+2]>232&&Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])<22;
  const seen=new Uint8Array(W*H);const st=[];
  for(let X=0;X<W;X++){st.push(X,(H-1)*W+X);}for(let Y=0;Y<H;Y++){st.push(Y*W,Y*W+W-1);}
  while(st.length){const q=st.pop();if(seen[q])continue;seen[q]=1;const i=q*4;if(!white(i))continue;d[i+3]=0;
   const X=q%W,Y=(q/W)|0;if(X>0)st.push(q-1);if(X<W-1)st.push(q+1);if(Y>0)st.push(q-W);if(Y<H-1)st.push(q+W);}
  // bords adoucis : pixels presque blancs voisins d'un pixel retiré → semi-transparents
  for(let q=0;q<W*H;q++){const i=q*4;if(d[i+3]===0||seen[q])continue;const l=(d[i]+d[i+1]+d[i+2])/3;if(l>215){const X=q%W,Y=(q/W)|0;
   if((X>0&&d[i-1]===0)||(X<W-1&&d[i+7]===0)||(Y>0&&d[i-W*4+3]===0)||(Y<H-1&&d[i+W*4+3]===0))d[i+3]=Math.round(255*(255-l)/40);}}
  x.putImageData(im,0,0);
  return await new Promise(res=>c.toBlob(b=>b?res(b):c.toBlob(res,"image/png"),"image/webp",0.86));
 }finally{URL.revokeObjectURL(url);}
}

// Photo / logo : réduit à 360 px max et converti en WebP avant l'envoi (≈ 15-40 ko au lieu de 0,5-3 Mo)
export async function shrinkImage(file,max=360){
 try{if(!file||!/^image\//.test(file.type||"")||/svg|gif/.test(file.type))return file;
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});
   const sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));if(sc>=1&&file.size<120000)return file;
   const c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.naturalWidth*sc));c.height=Math.max(1,Math.round(img.naturalHeight*sc));
   const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);
   const b=await new Promise(res=>c.toBlob(res,"image/webp",0.86));
   if(!b||b.size>=file.size)return file;
   return new File([b],(file.name||"img").replace(/\.[a-z0-9]+$/i,"")+".webp",{type:"image/webp"});
  }finally{URL.revokeObjectURL(url);}
 }catch(e){return file;}
}
export async function supaUploadPhoto(file, folder) {
 // Upload image to Supabase Storage and return permanent public URL
 file = await shrinkImage(file);
 const ext = (file.type==='image/webp'?'webp':(file.name||'').split('.').pop()) || 'png';
 const fileName = folder + '/' + Date.now() + '_' + Math.random().toString(36).slice(2) + '.' + ext;
 const res = await fetch(SUPA_URL + '/storage/v1/object/photos/' + fileName, {
  method: 'POST',
  headers: {
   'apikey': SUPA_KEY,
   'Authorization': 'Bearer ' + SUPA_KEY,
   'Content-Type': file.type || 'image/png',
   'x-upsert': 'true',
   'cache-control': 'public, max-age=31536000, immutable',
  },
  body: file,
 });
 if (!res.ok) throw new Error('Upload failed: ' + await res.text());
 return SUPA_URL + '/storage/v1/object/public/photos/' + fileName;
}

export async function supaUploadPhotoFromUrl(url, folder) {
 if(!url||url.includes('/storage/v1/object/public/'))return url;
 const name = Date.now()+'_'+Math.random().toString(36).slice(2);

 // Method 1: Edge Function (server-side, no CORS)
 try{
  const r = await fetch(SUPA_URL+'/functions/v1/rehost-image', {
   method:'POST',
   headers:{'apikey':SUPA_KEY,'Authorization':'Bearer '+SUPA_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({url,name,folder})
  });
  if(r.ok){const d=await r.json();if(d.url)return d.url;}
 }catch(e){}

 // Method 2: Direct fetch with CORS
 try{
  const r = await fetch(url,{mode:'cors'});
  if(r.ok){
   const blob = await r.blob();
   const file = new File([blob],'photo.'+((blob.type||'').split('/')[1]||'png'),{type:blob.type||'image/png'});
   return await supaUploadPhoto(file,folder);
  }
 }catch(e){}

 // Method 3: Canvas crossOrigin (last resort)
 return new Promise((resolve)=>{
  const img=new Image();img.crossOrigin='anonymous';
  img.onload=async()=>{
   try{
    const c=document.createElement('canvas');c.width=img.naturalWidth||200;c.height=img.naturalHeight||200;
    c.getContext('2d').drawImage(img,0,0);
    c.toBlob(async(blob)=>{
     if(!blob)return resolve(url);
     try{resolve(await supaUploadPhoto(new File([blob],'photo.png',{type:'image/png'}),folder));}
     catch(e){resolve(url);}
    },'image/png');
   }catch(e){resolve(url);}
  };
  img.onerror=()=>resolve(url);
  img.src=url;
 });
}


export async function supaUpsertPlayer(data) {
 const name = (data.name || "").trim(); // Keep original case
 const nameLower = name.toLowerCase();
 const game = data.game || "LoL";
 if (!name) throw new Error("Nom du joueur requis");

 const payload = {
  name: name, // original case preserved
  game,
  league: data.league || "",
  role:   data.role   || "",
  team:   data.team   || "",
  photo_url:   data.photo_url  || data.avatar_url || null,
  avatar_url:  data.avatar_url || null,
  avatar_file: data.avatar_file || null,
 };
 if(data.team_logo_url !== undefined) payload.team_logo_url = data.team_logo_url || null;

 if (data.id) {
  // Update existing row by id — PATCH never sends id in body
  try {
   const rows = await _playerFetch(
    `players?id=eq.${encodeURIComponent(data.id)}`,
    { method: "PATCH", headers: { "Prefer": "return=representation" }, body: JSON.stringify(payload) }
   );
   return Array.isArray(rows) ? rows[0] : rows;
  } catch(e) {
   if (e.message.includes("23505")) {
    // Duplicate (name,game) with different id → delete the duplicate, then retry
    await fetch(
     SUPA_URL + `/rest/v1/players?name=eq.${encodeURIComponent(name)}&game=eq.${encodeURIComponent(game)}&id=neq.${encodeURIComponent(data.id)}`,
     { method: "DELETE", headers: { "apikey": SUPA_KEY, "Authorization": "Bearer " + SUPA_KEY } }
    ).catch(() => {});
    const rows = await _playerFetch(
     `players?id=eq.${encodeURIComponent(data.id)}`,
     { method: "PATCH", headers: { "Prefer": "return=representation" }, body: JSON.stringify(payload) }
    );
    return Array.isArray(rows) ? rows[0] : rows;
   }
   throw e;
  }
 } else {
  // New player — POST without id (marqué « créé depuis le site » si la colonne origin existe : players_origine.sql)
  try {
   let rows;
   try { rows = await _playerFetch("players", { method: "POST", headers: { "Prefer": "return=representation" }, body: JSON.stringify({...payload, origin: "site"}) }); }
   catch(e0) { if (!/origin|PGRST204|column/i.test(String(e0 && e0.message))) throw e0;
    rows = await _playerFetch("players", { method: "POST", headers: { "Prefer": "return=representation" }, body: JSON.stringify(payload) }); }
   return Array.isArray(rows) ? rows[0] : rows;
  } catch(e) {
   if (e.message.includes("23505")) {
    // Already exists — update it instead
    const rows = await _playerFetch(
     `players?name=eq.${encodeURIComponent(name)}&game=eq.${encodeURIComponent(game)}`,
     { method: "PATCH", headers: { "Prefer": "return=representation" }, body: JSON.stringify(payload) }
    );
    return Array.isArray(rows) ? rows[0] : rows;
   }
   throw e;
  }
 }
}

export async function supaDeletePlayer(id) {
 if (!id) return;
 await _playerFetch(
  `players?id=eq.${encodeURIComponent(id)}`,
  { method: "DELETE" }
 ).catch(e => { console.warn("supaDeletePlayer failed:", e.message); });
}

export async function supaUpdateMediaRow(rowId, data) { /* remplacé par la synchro cloud */ }
// Lignes media_store → {mediaStore, customClubs, settings…}. Les logos sont stockés UN PAR LIGNE ("logo:<clé>").
export function parseMediaRows(rows){const m={};const logos={};let perRow=false;
 (rows||[]).forEach(r=>{let v;try{v=JSON.parse(r.value);}catch(e){return;}
  if(String(r.key).startsWith("logo:")){perRow=true;if(v)logos[r.key.slice(5)]=v;}else if(!String(r.key).startsWith("backup:"))m[r.key]=v;});
 if(perRow)m.mediaStore=logos;else if(m.mediaStore)m.__legacyMedia=true;
 return m;}
// Global mediaStore ref for LeagueLogo (updated by App)
export let _GLOBAL_MEDIA_STORE={};
export let _CUSTOM_CLUBS={};


// Image → petite data-URL (secours si l'upload Supabase Storage échoue)
export function blobToSmallDataUrl(blob,max=128){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob);const im=new Image();
 im.onload=()=>{const r=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));
  c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/png"));};
 im.onerror=e=>{URL.revokeObjectURL(u);rej(new Error("image illisible"));};im.src=u;});}
export function checkImage(url){return new Promise(res=>{if(!url)return res(false);const im=new Image();const t=setTimeout(()=>res(false),8000);im.onload=()=>{clearTimeout(t);res(im.naturalWidth>0);};im.onerror=()=>{clearTimeout(t);res(false);};im.src=url;});}
export function definir__GLOBAL_MEDIA_STORE(v){_GLOBAL_MEDIA_STORE=v;return v;}
export function definir__CUSTOM_CLUBS(v){_CUSTOM_CLUBS=v;return v;}
