// Geração opcional de ilustrações contextuais via modelo de imagem OpenRouter.
// Configure OPENROUTER_API_KEY e OPENROUTER_IMAGE_MODEL na Vercel.
function reject(res,status,message){return res.status(status).json({error:message});}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reject(res,405,"Método não permitido.");}
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return reject(res,403,"Origem não autorizada.");}catch{return reject(res,403,"Origem inválida.");}}
 const key=process.env.OPENROUTER_API_KEY,model=process.env.OPENROUTER_IMAGE_MODEL;
 if(!key)return reject(res,503,"Configure OPENROUTER_API_KEY nas variáveis de ambiente da Vercel.");
 if(!model)return reject(res,503,"O gerador visual ainda não foi configurado. Adicione OPENROUTER_IMAGE_MODEL com um modelo compatível com geração de imagens.");
 const body=req.body||{};
 const safe=(v,n)=>String(v||"").slice(0,n);
 const recent=Array.isArray(body.recent)?body.recent.slice(-8).map(x=>safe(x?.content,1100)).join("\\n") : "";
 const prompt=[
  "Crie uma única ilustração cinematográfica para a cena atual de um RPG. Gere a imagem, não explique nem escreva texto na imagem.",
  "Estilo visual: fantasia cinematográfica realista, arte conceitual de alta qualidade, composição legível, iluminação atmosférica e detalhes coerentes. Não inclua letras, legendas, marcas d'água ou interface.",
  "Tema: "+safe(body.theme,120),"Mundo: "+safe(body.world,900),"Protagonista: "+safe(body.hero,220),
  "Resumo canônico: "+safe(body.summary,1200),"Cena que deve ser ilustrada: "+safe(body.scene,2600),
  "Contexto recente: "+recent,
  "Mantenha continuidade de aparência, figurino, personagens, geografia, horário, clima e objetos já estabelecidos. Mostre o instante mais visualmente expressivo da cena sem inventar acontecimentos que não ocorreram.",
  body.adultMode?"A campanha pode ter atmosfera adulta e sombria, mas sem nudez explícita ou conteúdo sexual explícito.":"Mantenha conteúdo adequado ao público geral."
 ].join("\\n\\n");
 try{
  const upstream=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","HTTP-Referer":"https://a-ultima-vela-rpg-site.vercel.app/","X-OpenRouter-Title":"A Ultima Vela - Gerador de Cenas"},body:JSON.stringify({model,messages:[{role:"user",content:prompt}],modalities:["image","text"],stream:false}),signal:AbortSignal.timeout(55000)});
  const payload=await upstream.json().catch(()=>({}));
  if(!upstream.ok){console.error("Image provider error",upstream.status,payload?.error?.message||"");return reject(res,502,"O modelo de imagem não conseguiu gerar esta cena. Verifique OPENROUTER_IMAGE_MODEL e os créditos do provedor.");}
  const message=payload?.choices?.[0]?.message||{};
  let imageUrl=message.images?.[0]?.image_url?.url||message.images?.[0]?.url||"";
  if(!imageUrl&&Array.isArray(message.content)){const part=message.content.find(p=>p?.type==="image_url"||p?.image_url?.url);imageUrl=part?.image_url?.url||part?.url||"";}
  if(typeof imageUrl!=="string"||!/^https:\/\/|^data:image\//.test(imageUrl))return reject(res,502,"O modelo respondeu, mas não retornou uma imagem compatível. Tente outro modelo de imagem.");
  return res.status(200).json({imageUrl,caption:"Ilustração baseada na cena e no contexto recente da aventura.",model:payload.model||model});
 }catch(error){console.error("Image generation failed",error?.message||error);return reject(res,504,"Tempo limite ao gerar a imagem. Sua aventura continua salva; tente novamente.");}
}
