// Gerador gratuito contextual. Faz proxy para validar a resposta do provedor.
function reject(res,status,message){return res.status(status).json({error:message});}
function clean(value,max){
 return String(value||"").replace(/https?:\/\/\S+/gi," ").replace(/[<>]/g," ").replace(/\s+/g," ").trim().slice(0,max);
}
function visualScene(value){
 let s=clean(value,1600);
 s=s.replace(/[“”"][^“”"]{0,500}[“”"]/g," ");
 s=s.replace(/\b(aspirina|remédio|remedio|medicamento|gripe|doença|doenca|meu nome é|meu nome e|olá|ola|oi|por favor)\b/gi," ");
 return s.replace(/\s+/g," ").trim().slice(0,650);
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reject(res,405,"Método não permitido.");}
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return reject(res,403,"Origem não autorizada.");}catch{return reject(res,403,"Origem inválida.");}}
 const body=req.body||{};
 const scene=visualScene(body.scene);
 const setting=clean(body.world,140);
 const prompt=[
  "A single beautiful cinematic fantasy adventure game illustration, landscape composition, detailed digital painting, atmospheric natural lighting.",
  scene?"Depict this visual moment: "+scene:"A mysterious forest path at dusk, with a lone traveler in the distance.",
  setting?"Environment: "+setting:"",
  "Visual art only. No written words, speech bubbles, labels, symbols, logos, interface, violence, blood, nudity or sexual content."
 ].filter(Boolean).join(" ").slice(0,1100);
 const seed=Date.now();
 const url="https://image.pollinations.ai/prompt/"+encodeURIComponent(prompt)+"?width=768&height=432&seed="+seed+"&safe=true";
 try{
  const upstream=await fetch(url,{headers:{"Accept":"image/*"},signal:AbortSignal.timeout(55000)});
  const type=(upstream.headers.get("content-type")||"").toLowerCase();
  if(!upstream.ok){
   const retry=upstream.headers.get("retry-after");
   if(upstream.status===402||upstream.status===429)return reject(res,429,"O serviço gratuito atingiu o limite temporário. Aguarde "+(retry||"45 segundos")+" e tente novamente.");
   return reject(res,502,"O serviço gratuito de imagens recusou ou não conseguiu processar esta cena (HTTP "+upstream.status+"). Tente uma descrição visual mais simples.");
  }
  if(!type.startsWith("image/"))return reject(res,502,"O provedor não retornou uma imagem válida. Tente novamente mais tarde.");
  const bytes=Buffer.from(await upstream.arrayBuffer());
  if(bytes.length<5000)return reject(res,502,"O provedor retornou um arquivo de imagem incompleto.");
  const imageUrl="data:"+type+";base64,"+bytes.toString("base64");
  return res.status(200).json({imageUrl,caption:"Ilustração gerada a partir da cena da aventura.",provider:"Pollinations Classic"});
 }catch(error){
  console.error("image_provider_error",error?.message||error);
  return reject(res,502,"Não foi possível conectar ao gerador gratuito. Aguarde um pouco e tente novamente.");
 }
}
