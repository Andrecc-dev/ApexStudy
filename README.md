# ApexStudy

Plataforma pessoal para organizar a rotina de estudos e acompanhar o progresso. A interface foi criada em português e prioriza o uso em celulares e computadores.

## Recursos

- **Rotina de estudos:** cronograma semanal, ocorrências concluídas por data e cronômetro de foco ajustável.
- **Banco de questões:** registro de blocos de questões e diagnóstico de aproveitamento por matéria.
- **Simulados:** modelos oficiais e personalizados, registro de resultados e histórico.
- **Revisões:** agendamento de tópicos, anotações, links, imagens e acompanhamento das revisões pendentes.
- **Gráficos:** evolução do estudo e desempenho em questões e simulados, com filtros mensal e histórico total.
- **Preferências:** temas escuro, claro e alto contraste, além de escala de fonte ajustável.
- **Instalação PWA:** instalação pelo navegador compatível e cache do shell da aplicação para abertura offline.

## Tecnologias

- React 19 e JavaScript (ES modules)
- Vite 8
- Recharts para gráficos
- Lucide React para ícones
- CSS com variáveis de tema e estilos compartilhados, além de estilos locais de componentes
- `localStorage` para dados e preferências do usuário
- Manifesto e service worker para instalação e cache PWA

Os dados de estudo ficam no armazenamento local do navegador. A aplicação não tem conta, servidor de sincronização ou cópia automática entre dispositivos. Quando o acesso ao armazenamento falha, o app avisa; dados pendentes podem ser exportados pela interface.

## Requisitos

Instale uma versão do Node.js compatível com Vite 8 e o npm.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Verificações e build

```bash
npm run lint
npm run build
npm run preview
```

O service worker é registrado no build de produção. Para instalação PWA em hospedagem, sirva o site por HTTPS; `localhost` é aceito durante o desenvolvimento. O botão de instalação apresenta instruções para navegadores sem prompt automático.

## Organização do código

```text
src/
  components/   telas e componentes da interface
  data/         matérias, cores e acervo de provas
  hooks/        comportamentos compartilhados da interface
  utils/        datas, armazenamento, preferências e regras de domínio
public/
  images/       marcas e ícones da aplicação
  manifest.webmanifest
  sw.js
```

`public/images/ApexStudy.png` é a arte quadrada de origem dos ícones PWA nos tamanhos instaláveis. `LogoOficial.png` é a marca horizontal usada no cabeçalho e na Sidebar.
