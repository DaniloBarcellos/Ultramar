## Resumo
Ultramar, o app que democratiza artes visuais no Brasil e é rentável para o artista.

## O Problema Detalhado - O Artista
Ultramar resolve dois problemas, um para o artista e outro para o consumidor.

O artista brasileiro independente no Brasil encontra muita dificuldade em monetizar suas artes e viver delas. Uma das opções é ser criador de conteúdo em redes sociais, como YouTube, TikTok e Instagram. Entretanto, existem diversas desvantagens dessas plataformas:
# :hammer: Desvantagens do YouTube, TikTok e Instagram
- a arte do artista (uma pintura, por exemplo), não é suficiente, principalmente no YouTube e no TikTok, onde ele deve se expor, mostrar o processo da pintura e criar conteúdos audiovisuais. Ou seja, uma pintura ou um desenho não basta, é necessário criar um vídeo; aqui, a arte não é um fim, mas um apoio para o conteúdo.
- o Instagram não remunera. Nenhum artista ganha dinheiro ao publicar no Instagram; essas redes são usadas como vitrine para venda de outros produtos (como roupas, acessórios e cursos online).
- a cada 1000 visualizações de anúncios em vídeos longos (mais de 8 minutos) no YouTube, o artista recebe cerca de 6,00, representando um baixo valor comparado a Ultramar (detalhes descritos em Impacto Financeiro). Antes de monetizar, porém, o criador deve ter 1000 inscritos e 4000 horas assistidas nos últimos 12 meses. Monetizar um canal pode levar de 6 a 12 meses.
-  o TikTok paga menos do que o YouTube.

Existem outras opções de monetização, em especial, a criação de livros (HQs, graphic novels, livros ilustrados e livros infantis), e a melhor opção para isso é publicar na Amazon. Entretanto, publicar um livro físico, por exemplo, é caro no Brasil (imprimir 250 HQs em preto e branco de 56 páginas custa mais de 4.000,00, conforme preços da printi), e exige uma comunidade digital forte nas redes sociais ou um bom marketing (o que, geralmente, é um desafio para artistas). O que resta, para muitos, é a publicação de um e-book.

Algumas desvantagens dessa plataforma:
# :hammer: Desvantagens do Kindle Unlimited
- exige bom marketing ou comunidade forte para promover vendas (dificuldade comum entre artistas).
- o artista precisa se enquadrar no formato livro; uma exposição de fotografia, pinturas em tela, artes tutoriais e desenhos interativos não possuem muito espaço na plataforma.
- forte concorrência com grandes editoras e autores já consagrados no mercado, havendo pouco espaço para autores brasileiros independentes. 46,7% das vendas são mangás, 35% vendas de gibis infantis e 5% para super-heróis (conforme BookInfo).
- o autor possui dois sistemas de monetização: ou fica com 35% do valor da venda ou 70%. No segundo caso, é obrigatório incluir a obra no KDP Select. Pessoas que assinam o Kindle Unlimited possuem acesso a todas as obras no KDP Select, e o autor recebe cerca de 0,02 (2 centavos) por página lida.

Ou seja, o cenário atual traz dificuldades de visibilidade e monetização para artistas, desestimulando a economia criativa e o consumo de autores nacionais no país.




# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
