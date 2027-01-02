// Gerador contextual de imagens para A Última Vela.
// Usa Pollinations Classic sem chave, com contexto narrativo condensado.
function reject(res,status,message){return res.status(status).json({error:message});}
function clean(value,max){
 return String(value||"")
  .replace(/https?:\/\/\S+/gi," ")
  .replace(/[<>]/g," ")
  .replace(/\s+/g," ")
  .trim()
  .slice(0,max);
}
function visualText(value,max){
 let s=clean(value,1800);
 s=s.replace(/[“”"][^“”"]{0,500}[“”"]/g," ");
 s=s.replace(/\b(aspirina|remédio|remedio|medicamento|gripe|doença|doenca|meu nome é|meu nome e|olá|ola|oi|por favor)\b/gi," ");
 return s.replace(/\s+/g," ").trim().slice(0,max);
}
function recentVisualContext(items){
 if(!Array.isArray(items))return "";
 return items.slice(-6).map(x=>{
  const role=x?.role==="user"?"Player action":"Scene narration";
  return role+": "+visualText(x?.content,260);
 }).filter(x=>!x.endsWith(": ")).join("\n");
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reject(res,405,"Método não permitido.");}
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return reject(res,403,"Origem não autorizada.");}catch{return reject(res,403,"Origem inválida.");}}
 const body=req.body||{};
 const theme=clean(body.theme,70)||"fantasy adventure";
 const world=visualText(body.world,220);
 const hero=visualText(body.hero,180);
 const summary=visualText(body.summary,280);
 const scene=visualText(body.scene,700);
 const context=recentVisualContext(body.recent);
 const styles={
  cinematic:"cinematic realistic fantasy concept art, film still composition, natural materials, atmospheric volumetric lighting, detailed environment",
  illustration:"premium storybook digital illustration, painterly textures, expressive shapes, rich but balanced colors",
  anime:"high quality anime background art, carefully composed characters, detailed environment, cinematic lighting",
  pixel:"high quality  pixel art game background, deliberate pixel clusters, coherent palette, crisp 16-bit game art"
 };
 const style=styles[body.style]||styles.cinematic;
 const prompt=[
  style+".",
  "Create ONE landscape illustration for a role-playing game. Depict a single clear moment, not a collage.",
  "GENRE: "+theme+".",
  world?"WORLD AND LOCATION: "+world+".":"",
  hero?"MAIN PROTAGONIST: "+hero+". Keep this character consistent; do not redesign their established appearance.":"",
  summary?"CAMPAIGN CONTINUITY: "+summary+".":"",
  scene?"CURRENT SCENE (highest priority): "+scene+".":"",
  context?"RECENT EVENTS FOR CONTINUITY (use only details relevant to the current scene): "+context+".":"",
  "Composition: establish foreground, middle ground and background; show relevant characters and objects at believable scale; make the current action readable.",
  "Do not add plot events, extra characters, text, captions, speech bubbles, logos, UI, watermarks, gore, nudity or sexual content."
 ].filter(Boolean).join(" ").replace(/\s+/g," ").slice(0,2200);
 const seed=Math.floor(Date.now()/1000);
 const url="https://image.pollinations.ai/prompt/"+encodeURIComponent(prompt)+"?width=768&height=432&seed="+seed+"&nologo=true&enhance=true";
 try{
  const upstream=await fetch(url,{headers:{"Accept":"image/*"},signal:AbortSignal.timeout(55000)});
  const type=(upstream.headers.get("content-type")||"").toLowerCase();
  if(!upstream.ok){
   const retry=upstream.headers.get("retry-after");
   if(upstream.status===402||upstream.status===429)return reject(res,429,"O serviço gratuito atingiu o limite temporário. Aguarde "+(retry||"um pouco")+" e tente novamente.");
   return reject(res,502,"O gerador externo recusou ou não conseguiu processar a cena (HTTP "+upstream.status+"). Tente novamente.");
  }
  if(!type.startsWith("image/"))return reject(res,502,"O provedor não retornou um arquivo de imagem válido.");
  const bytes=Buffer.from(await upstream.arrayBuffer());
  if(bytes.length<5000)return reject(res,502,"O provedor retornou uma imagem incompleta.");
  return res.status(200).json({
   imageUrl:"data:"+type+";base64,"+bytes.toString("base64"),
   caption:"Ilustração baseada no mundo, protagonista e acontecimentos recentes da campanha.",
   provider:"Pollinations Classic",
   style:body.style||"cinematic"
  });
 }catch(error){
  console.error("image_provider_error",error?.message||error);
  return reject(res,502,"O serviço gratuito de imagens está indisponível no momento. Aguarde e tente novamente.");
 }
}
