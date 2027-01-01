// Gerador gratuito de ilustrações contextuais via Pollinations Classic.
// Não exige API key, créditos ou variáveis de ambiente.
function reject(res,status,message){return res.status(status).json({error:message});}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reject(res,405,"Método não permitido.");}
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return reject(res,403,"Origem não autorizada.");}catch{return reject(res,403,"Origem inválida.");}}
 const body=req.body||{};
 const safe=(v,n)=>String(v||"").slice(0,n);
 const recent=Array.isArray(body.recent)?body.recent.slice(-5).map(x=>safe(x?.content,500)).join("\n") : "";
 const prompt=[
  "Create one cinematic illustration for a role-playing game scene. Generate the image only, no text.",
  "High quality atmospheric fantasy concept art, coherent composition, expressive lighting, detailed environment. No captions, interface, lettering or logos added by the prompt.",
  "Theme: "+safe(body.theme,100),
  "World: "+safe(body.world,500),
  "Protagonist: "+safe(body.hero,180),
  "Campaign continuity: "+safe(body.summary,700),
  "Current scene to depict: "+safe(body.scene,1400),
  "Recent context: "+recent,
  "Preserve established character appearance, clothing, geography, time, weather and objects. Depict only what has happened; do not invent new events.",
  body.adultMode?"Mature dark fantasy atmosphere is allowed; no explicit sexual content or nudity.":"Keep the image suitable for a general audience."
 ].join("\n\n").slice(0,5200);
 const seed=Date.now();
 const imageUrl="https://image.pollinations.ai/prompt/"+encodeURIComponent(prompt)+"?width=768&height=432&seed="+seed+"&nologo=true";
 return res.status(200).json({imageUrl,caption:"Ilustração contextual gratuita. O serviço pode aplicar marca d'água e limites de frequência.",provider:"Pollinations Classic",limits:"Uma imagem por 45 segundos por IP; resolução limitada a 768 × 768."});
}
