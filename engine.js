/* A Última Vela — AI Engine 2.0
 * Orquestração local e determinística: intenção, contexto relevante e simulação leve.
 * Compatível com saves antigos: os novos campos são adicionados sem substituir os existentes.
 */
(function(global){
 "use strict";
 const VERSION="2.2.0";
 const REF=[
  {keys:["expelliarmus"],name:"Expelliarmus",kind:"desarme",effect:"tentar desarmar o alvo; avaliar linha de visão, alcance, surpresa e resistência"},
  {keys:["lumos","nox"],name:"Lumos/Nox",kind:"luz",effect:"criar ou apagar uma fonte de luz; considerar visibilidade e exposição"},
  {keys:["alohomora"],name:"Alohomora",kind:"acesso",effect:"tentar destrancar uma fechadura; considerar mecanismo, proteção e dificuldade"},
  {keys:["accio"],name:"Accio",kind:"atração",effect:"atrair um objeto identificável; considerar distância, obstáculos, massa e ancoragem"},
  {keys:["stupefy"],name:"Stupefy",kind:"atordoamento",effect:"tentar atordoar; considerar defesa, resistência e duração"},
  {keys:["expecto patronum"],name:"Expecto Patronum",kind:"proteção",effect:"conjurar proteção contra ameaça compatível; considerar foco, domínio e natureza da ameaça"},
  {keys:["force push","empurrão da força","usar a força"],name:"A Força",kind:"telecinese",effect:"empurrar, atrair ou influenciar conforme a intenção; considerar massa, distância e concentração"},
  {keys:["pokebola","pokébola"],name:"Pokébola",kind:"captura",effect:"tentar capturar uma criatura; considerar estado, resistência e regras do mundo"}
 ];
 const INTENTS=[
  ["combat",/\b(ataco|atacar|golpeio|disparo|luto|combato|defendo|esquivo|bloqueio|contra.ataco)\b/],
  ["dialogue",/\b(falo|converso|pergunto|digo|negocio|convenço|ameaço|minto|persuado)\b/],
  ["investigation",/\b(investigo|examino|analiso|procuro|observo|rastreio|inspeciono|pesquiso)\b/],
  ["movement",/\b(vou|corro|caminho|entro|saio|subo|desço|viajo|fujo|sigo|me aproximo)\b/],
  ["interaction",/\b(pego|uso|abro|fecho|ativo|desativo|equipo|entrego|coloco|construo|crio)\b/],
  ["magic",/\b(feitiço|magia|conjuro|lanço|invoco|encanto|expelliarmus|lumos|accio|alohomora|stupefy)\b/]
 ];
 const clamp=(v,n)=>String(v==null?"":v).slice(0,n);
 const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 function ensureState(game){
  if(!game||typeof game!=="object")return null;
  if(!game.engineState||typeof game.engineState!=="object")game.engineState={};
  const e=game.engineState;
  if(!Number.isFinite(e.worldTick))e.worldTick=Number(game.turn)||0;
  if(!Array.isArray(e.openThreads))e.openThreads=[];
  if(!Array.isArray(e.recentEvents))e.recentEvents=[];
  if(!e.lastIntent)e.lastIntent="unknown";
  if(!Array.isArray(e.worldClocks))e.worldClocks=[];
  if(!Array.isArray(e.npcMemories))e.npcMemories=[];
  if(!Array.isArray(e.consequences))e.consequences=[];
  if(!Array.isArray(e.knownRumors))e.knownRumors=[];
  e.version=VERSION;
  return e;
 }
 function references(action){
  const a=norm(action);
  return REF.filter(r=>r.keys.some(k=>a.includes(norm(k)))).map(r=>({name:r.name,kind:r.kind,effect:r.effect}));
 }
 function classify(action){
  const a=norm(action);
  const matched=INTENTS.filter(([,rx])=>rx.test(a)).map(([name])=>name);
  const refs=references(action);
  if(refs.length&&!matched.includes("magic"))matched.unshift("magic");
  return {primary:matched[0]||"freeform",signals:matched,referenceCount:refs.length,references:refs};
 }
 function retrieve(game,action,limit=8){
  const a=norm(action),tokens=a.split(/[^a-z0-9]+/).filter(x=>x.length>3);
  const pools=[];
  const memory=game.engineState||{};
  for(const [type,items] of [["memory",memory.recentEvents],["consequence",memory.consequences],["rumor",memory.knownRumors],["npc-memory",memory.npcMemories]]){
   for(const item of (Array.isArray(items)?items:[])){const raw=typeof item==="string"?item:JSON.stringify(item);const n=norm(raw);const score=tokens.reduce((sum,t)=>sum+(n.includes(t)?1:0),0);if(score>0)pools.push({type,score,text:clamp(raw,240)});}
  }
  for(const [type,items] of [["fact",game.facts],["quest",game.quests],["place",game.places],["inventory",game.inventory],["npc",game.npcs]]){
   for(const item of (Array.isArray(items)?items:[])){
    const raw=typeof item==="string"?item:JSON.stringify(item);
    const n=norm(raw);const score=tokens.reduce((sum,t)=>sum+(n.includes(t)?1:0),0);
    if(score>0)pools.push({type,score,text:clamp(raw,240)});
   }
  }
  return pools.sort((a,b)=>b.score-a.score).slice(0,limit);
 }
 function planTurn(game,action){
  const e=ensureState(game),intent=classify(action),retrieved=retrieve(game,action);
  e.lastIntent=intent.primary;
  return {version:VERSION,turn:(Number(game.turn)||0)+1,intent,retrieved,worldTick:e.worldTick,mode:game.mode||"livre",pace:game.pace||"equilibrado"};
 }
 function directorBrief(plan,game){
  const e=ensureState(game);
  const npcList=(Array.isArray(game.npcs)?game.npcs:[]).slice(-10).map(n=>{const item=typeof n==="string"?{name:n}:n||{};const memory=(e.npcMemories||[]).filter(m=>norm(m.name)===norm(item.name||item.nome)).slice(-3);return {name:clamp(item.name||item.nome,60),goal:clamp(item.goal||item.objective||item.objetivo,120),personality:clamp(item.personality||item.personalidade,100),relation:clamp(item.relation,100),last_seen:clamp(item.last_seen,100),memory};}).filter(n=>n.name);
  return [
   "DIRETOR DE JOGO — PLANO DO TURNO (Engine "+VERSION+")",
   "Intenção provável: "+plan.intent.primary+". Sinais: "+(plan.intent.signals.join(", ")||"ação livre")+".",
   plan.intent.references.length?"REFERÊNCIAS IDENTIFICADAS: "+plan.intent.references.map(r=>r.name+" — "+r.effect).join("; "):"Nenhuma referência conhecida identificada; interprete semanticamente sem inventar.",
   "Memórias relacionadas recuperadas: "+(plan.retrieved.length?JSON.stringify(plan.retrieved):"nenhuma correspondência direta; use o cânone consolidado."),
   "ESTADO DO MUNDO: relógio de simulação "+e.worldTick+"; não avance tempo sem relação com a ação.",
   "NPCs relevantes conhecidos e memória de relações: "+JSON.stringify(npcList),
   "Consequências persistentes: "+JSON.stringify(e.consequences.slice(-8)),
   "Relógios e mudanças graduais do mundo: "+JSON.stringify(e.worldClocks.slice(-8)),
   "Rumores conhecidos (não confundir com fatos): "+JSON.stringify(e.knownRumors.slice(-8)),
   "PROTOCOLO DE AÇÃO: identifique intenção, método, alvo, posição, ferramentas, preparo, tempo e risco. Resolva ações compostas em ordem, atualizando o estado entre etapas. Diferencie tentativa, sucesso parcial e resultado final; mantenha custos proporcionais e causais. Use sentidos e sinais ambientais para comunicar informação acionável, sem inventar detalhes incompatíveis com o cânone. A direção narrativa é uma ênfase, nunca uma restrição.\\nPROTOCOLO: resolva a intenção do jogador antes de mover o mundo. Diferencie tentativa de resultado. Faça NPCs reagirem apenas ao que sabem; eles têm objetivos próprios e podem agir fora de cena quando o tempo justificar. Não simule eventos aleatórios só para criar drama. Em combate, preserve posições e efeitos. Em ações encadeadas, resolva cada etapa na ordem e considere como a primeira altera a segunda. Não controle o protagonista. Se a ação tiver várias interpretações plausíveis, escolha a mais provável pelo contexto e não interrompa sem necessidade."
  ].join("\n");
 }
 function commitTurn(game,action,answer){
  const e=ensureState(game);
  e.worldTick=(Number(e.worldTick)||0)+1;
  e.recentEvents.push({tick:e.worldTick,intent:e.lastIntent,action:clamp(action,220),outcome:clamp(answer,420)});
  e.recentEvents=e.recentEvents.slice(-16);
  // Extrai sinais explícitos para uma memória compacta; não inventa estados do mundo.
  const outcomeText=String(answer||"");
  if(/\b(perdeu|quebrou|destruiu|prometeu|deve|ferido|ferida|descobriu|revelou|foi visto|foi vista|mudou de lado|foi expulso|foi expulsa)\b/i.test(outcomeText))e.consequences.push({tick:e.worldTick,summary:clamp(outcomeText,260)});
  e.consequences=e.consequences.slice(-24);
  if(/\b(boato|rumor|dizem que|ouvi dizer|há quem diga)\b/i.test(outcomeText))e.knownRumors.push({tick:e.worldTick,text:clamp(outcomeText,220),verified:false});
  e.knownRumors=e.knownRumors.slice(-20);
  const normalizedOutcome=norm(outcomeText);
  for(const npc of (Array.isArray(game.npcs)?game.npcs:[]).slice(-12)){
   const name=typeof npc==="string"?npc:(npc?.name||npc?.nome);
   if(!name||!normalizedOutcome.includes(norm(name)))continue;
   e.npcMemories.push({name:clamp(name,60),tick:e.worldTick,detail:clamp(outcomeText,220)});
  }
  e.npcMemories=e.npcMemories.slice(-40);
  // Existing save fields remain authoritative; this is an additive, compact simulation ledger.
  return e;
 }
 function memoryBrief(game){
  const e=ensureState(game);
  return {engineVersion:VERSION,worldTick:e.worldTick,lastIntent:e.lastIntent,openThreads:e.openThreads.slice(-8),recentEvents:e.recentEvents.slice(-6),worldClocks:e.worldClocks.slice(-6),npcMemories:e.npcMemories.slice(-12),consequences:e.consequences.slice(-8),knownRumors:e.knownRumors.slice(-8)};
 }
 function validateReply(text,action){
  const body=String(text||"").trim();
  return {ok:body.length>0,tooLong:body.length>9000,mentionsUnrequestedEnding:/\b(a aventura terminou|fim definitivo|historia chegou ao fim)\b/i.test(body)&&!/\b(você pediu|caso queira encerrar|se decidir terminar)\b/i.test(body),actionLength:String(action||"").length};
 }
 global.ALVEngine=Object.freeze({version:VERSION,ensureState,classify,references,retrieve,planTurn,directorBrief,commitTurn,memoryBrief,validateReply});
})(window);
