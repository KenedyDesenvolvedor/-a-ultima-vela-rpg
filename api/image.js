// Gerador gratuito de ilustrações contextuais via Pollinations Classic.
// Não exige API key nem créditos. Mantém o prompt visual curto para reduzir recusas.
function reject(res,status,message){return res.status(status).json({error:message});}
function clean(value,max){return String(value||"").replace(/https?:\\/\\/\\S+/gi," ").replace(/[<>]/g," ").replace(/\\s+/g," ").trim().slice(0,max);}
function visualScene(value){
 let s=clean(value,1800);
 // Não envie diálogos literais nem pedidos médicos/nomes próprios diretamente ao gerador.
 s=s.replace(/[“”\"'][^“”\"']{0,500}[“”\"']/g," ");
 s=s.replace(/\\b(aspirina|remédio|remedio|medicamento|gripe|doença|doenca|meu nome é|meu nome e|olá|ola|oi|por favor)\\b/gi," ");
 s=s.replace(/\\s+/g," ").trim();
 return s.slice(0,850);
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reject(res,405,"Método não permitido.");}
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return reject(res,403,"Origem não autorizada.");}catch{return reject(res,403,"Origem inválida.");}}
 const body=req.body||{};
 const theme=clean(body.theme,80),world=clean(body.world,220),scene=visualScene(body.scene),hero=clean(body.hero,80);
 const prompt=[
  "Cinematic video game concept art, one coherent scene, polished digital illustration, detailed environment, natural lighting, clear composition, landscape orientation.",
  "Genre: "+(theme||"adventure fantasy"),
  world?"Setting: "+world:"A richly detailed believable adventure setting.",
  hero?"Main character visual reference: "+hero:"A lone adventurer, shown naturally in the environment.",
  scene?"Visual moment: "+scene:"Show a quiet but intriguing moment in the current adventure.",
  "Show only non-graphic everyday adventure imagery. No text, letters, logos, UI, watermark, medical procedures, injury, nudity or sexual content."
 ].join(". ").slice(0,1800);
 const seed=Date.now();
 const imageUrl="https://image.pollinations.ai/prompt/"+encodeURIComponent(prompt)+"?width=768&height=432&seed="+seed+"&nologo=true&enhance=true";
 return res.status(200).json({imageUrl,caption:"Ilustração contextual gratuita; o serviço pode aplicar marca d'água e limites de frequência.",provider:"Pollinations Classic",limits:"Disponibilidade e frequência dependem do serviço externo."});
}
