# CHANGELOG\n\n## 2027-01-02 — Estados persistentes de objetos 2.6\n\n- Adicionado registro persistente de estados confirmados de objetos e mecanismos da campanha.\n- O mestre pode emitir um marcador estruturado invisível apenas quando uma mudança realmente ocorre; tentativas sem sucesso não alteram o registro.\n- Estados confirmados são incluídos no contexto enviado à IA e reaparecem no painel visual após salvar, carregar ou importar a campanha.\n- Compatibilidade com campanhas antigas: o novo registro é inicializado vazio sem apagar dados existentes.\n\n\n## 2027-01-02 — Cena interativa 2.5\n\n- Personagens conhecidos na cena agora podem ser selecionados para iniciar uma interação contextual com o mestre de IA.\n- Elementos concretos mencionados na cena (como portas, baús, mesas, livros, altares, passagens e máquinas) aparecem como alvos clicáveis.\n- Os alvos são extraídos apenas de elementos mencionados no texto da cena ou descrição do mundo; não criam objetos ou resultados por conta própria.\n- Interações continuam sendo resolvidas pelo mestre, respeitando inventário, contexto e liberdade de ação.\n\n\n## 2027-01-02 — Camada de interação com o mundo 2.4\n\n- Adicionado painel de ações rápidas para observar arredores, examinar cenas, procurar caminhos, verificar condição e revisar objetivos.\n- Adicionada área de inventário conhecido com atalhos para tentar usar itens registrados na campanha.\n- Os atalhos enviam intenções ao mestre de IA e não substituem a entrada de texto livre.\n- O painel é reconstruído a partir dos dados existentes da campanha; nenhum save ou inventário é apagado.\n

## 2027-01-02 — Evolução de contexto, ações e narrativa 2.2

- Adicionado seletor de rumo por etapa: objetivo, exploração, investigação, relações, conflito, preparação, construção, surpresa ou fluxo natural.
- A direção escolhida é salva na campanha e orienta a IA sem restringir ações livres.
- Ampliada a biblioteca de temas com fantasia sombria, alta fantasia, wuxia, steampunk, faroeste, piratas, mitologia, drama escolar sobrenatural, suspense policial, distopia, horror cósmico e aventura leve.
- Incluídas diretrizes narrativas específicas por tema.
- Reforçada a descrição sensorial contextual: visão, audição, olfato, tato e paladar quando pertinente.
- Melhorada a resolução de ações compostas, intenção, método, alvo, preparo, custos e consequências.
- Expandido o classificador local de intenções para ações sociais, investigação sensorial, movimento, tarefas cotidianas e magia.
- Compatibilidade aditiva: saves anteriores recebem rumo natural por padrão; dados existentes permanecem preservados.

## 2027-01-02 — Evolução narrativa e visual 2.1

- Ampliados os estilos de jogo: cinematográfico, sandbox e mistério, além dos focos anteriores.
- Reforçadas as regras do mestre para causalidade, continuidade, geografia, relações, agendas de NPCs e mundo vivo.
- Expandida a memória local do motor com consequências persistentes, rumores não verificados e lembranças associadas a NPCs.
- Preservada a compatibilidade aditiva dos saves existentes; os novos campos são inicializados sem apagar dados anteriores.
- Refinada a direção de arte, hierarquia visual, responsividade e legibilidade da interface.
- Atualizada a página inicial para explicar melhor a proposta do RPG.
- Mantida a narrativa madura e sutil, sem botão de modo adulto e sem descrição sexual explícita.

## Observações
- A geração de imagens continua sujeita à disponibilidade e aos limites do provedor gratuito.
- A atualização do motor de memória é uma camada de continuidade narrativa; não representa simulação autônoma em tempo real.
- A publicação só será considerada concluída após o deployment de produção ficar READY.
