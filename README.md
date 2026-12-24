# Smart CV

Plataforma local para buscar vagas, separar as que combinam com o seu perfil e preparar a candidatura com o seu currículo.

O repositório **não traz dados pessoais**. Quem clona ou faz fork começa com o perfil vazio. Nome, LinkedIn, currículo e candidaturas ficam só em `data/store.json`, na máquina de quem está usando. Essa pasta não entra no git.

## O que o app faz

1. Você preenche nome, e-mail, link do LinkedIn, cargos buscados, habilidades e currículo.
2. O Smart CV consulta fontes públicas de vagas e cadastra os anúncios sozinho.
3. Cada vaga recebe uma nota com base no cargo, nas habilidades, no remoto e na localização.
4. As melhores passam por quatro agentes: revisar a vaga, adaptar o conhecimento do currículo, montar um currículo flexível e decidir o envio.
5. Se a própria vaga publicar um e-mail e você configurar SMTP, o agente de envio manda o currículo. Nos outros casos, o app deixa o texto pronto e o link oficial para concluir a candidatura.

O LinkedIn não oferece, para um app local, importação de perfil nem candidatura automática na conta. Por isso o link é guardado e incluído no material, e o texto do currículo é colado ou enviado por você.

## Como rodar

Precisa de Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
```

## Privacidade para fork

- Não existe perfil de exemplo com dados reais.
- `.env`, `.env.local` e `data/` estão no `.gitignore`.
- Copie `.env.example` para `.env` só se quiser SMTP ou a LLM dos agentes. As chaves ficam na sua máquina.

## Agentes e LLM

LangChain e LangGraph não entram neste app. O fluxo é uma fila fixa: revisar, adaptar, montar, enviar. Um orquestrador pequeno, com JSON tipado, é mais simples de clonar, testar e rodar sem chave.

Com `OPENAI_API_KEY`, cada candidatura chama a LLM três vezes. `OPENAI_BASE_URL` aceita outra API compatível com OpenAI. Sem a chave, os agentes de análise ficam desligados e o currículo sai do modelo local.

O agente de envio não usa a LLM para escolher destinatário. Ele só envia quando a vaga publica um e-mail, o SMTP existe e a adaptação recomenda a candidatura. O app não entra em LinkedIn ou outro portal com senha.
- Apagar `data/store.json` zera o perfil, as vagas e as candidaturas desta instalação.

## Fontes de vagas

As buscas usam APIs públicas, sem chave:

- [Remotive](https://remotive.com)
- [Remote OK](https://remoteok.com)
- [Jobicy](https://jobicy.com)
- [Arbeitnow](https://www.arbeitnow.com)

Cada vaga mantém o link do anúncio original, como pedem essas fontes.

## Limite honesto da candidatura

A maior parte dos anúncios termina em um formulário do próprio site da vaga ou da empresa. O Smart CV não entra em LinkedIn, Gupy ou outro portal com a sua senha. Ele cadastra a vaga, escolhe as melhores, monta o currículo e registra a candidatura. O envio automático acontece quando há e-mail publicado na vaga e SMTP configurado.
