# Configurar a IA na nuvem — OpenRouter

O jogo usa uma função serverless em `/api/chat`. A chave nunca é enviada ao navegador nem armazenada no repositório.

## Configuração obrigatória na Vercel

1. Crie uma chave em https://openrouter.ai/settings/keys.
2. Defina um limite de gastos baixo para essa chave no painel OpenRouter.
3. No projeto Vercel **a-ultima-vela-rpg-site**, cadastre a variável **`OPENROUTER_API_KEY`** com a chave gerada e marque Production. Marque Preview também se quiser testar versões de prévia.
4. Opcional: crie `OPENROUTER_MODEL`. O padrão é `openrouter/auto`; pode informar um identificador de modelo disponível no catálogo OpenRouter.
5. Salve a variável. Uma nova implantação de produção precisa ser iniciada para que a função receba a configuração.

**Importante:** o backend lê exatamente `OPENROUTER_API_KEY`. Uma variável chamada `API_KEY_GAME` ou `API_KEY` não será reconhecida por esta versão do código.

## Observações

- A aventura e seu histórico continuam salvos no armazenamento local do navegador; a alteração não apaga nem migra saves.
- Exportar/importar JSON continua disponível.
- O jogo deixa de exigir WebGPU e download de modelos no dispositivo.
- A função aplica validação de entrada, limite de tamanho e uma limitação de frequência em memória por instância. Para tráfego público maior, adicione rate limiting persistente e autenticação.
- As chamadas à IA podem consumir créditos conforme o modelo e o uso. Configure limite de gastos no OpenRouter.
- A variável de ambiente não pode ser definida pelo commit do GitHub: ela precisa ser cadastrada no painel da Vercel.
