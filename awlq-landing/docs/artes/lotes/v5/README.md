# AWS Quest — artes V5 e conquistas V2

37 artes: 23 elementos V5 (6 transições, 10 cenários, 7 elementos de interface) e 14 conquistas.

## Pastas

- `awlq-landing/public/art/v5/`: 46 PNGs, com os nomes solicitados, variante base e `@2x`.
- `achievements/`: 14 conquistas de 1024 × 1024; variantes de 512 × 512 em `achievements/512/`.
- `originais-nativos/`: 37 arquivos originais preservados na maior resolução retornada pela geração.
- `catalogo.html`: abra no navegador para visualizar todas as artes, com transparência e links para os originais.
- `manifesto.json`: dimensões solicitadas, dimensões nativas, dimensões entregues, alfa, referência e hash de cada exportação.
- `prompts-usados.json` e `documentos/`: instruções utilizadas e os dois documentos de escopo.

## Resolução aprovada pelo usuário

A geração retornou resolução inferior às dimensões grandes solicitadas. O usuário escolheu entregar na maior resolução nativa disponível, sem ampliar. Nenhuma imagem foi ampliada. Os originais nativos estão preservados integralmente. As exportações V5 foram reduzidas/ajustadas às proporções de uso; a variante `@2x` tem exatamente o dobro das dimensões da variante base, mas NÃO significa que ela atinge o tamanho absoluto inicialmente solicitado. Consulte o manifesto antes de integrar em telas grandes.

As conquistas atendem 1024 × 1024 e 512 × 512. Os oito elementos da grade `cloud-small-set` estão organizados em 4 colunas e 2 linhas; cada célula possui largura igual a 1/4 e altura igual a 1/2 da imagem. A grade é uma coleção estática, não uma sequência de animação.

## Referências e integração

Os mundos utilizam as referências do pacote V3; arena, CTA e footer utilizam V4. O pacote V4 disponível não continha `hero-sky`; foi usado o arquivo de mesmo nome do pacote original, com céu azul, sol no canto superior direito e faixa creme inferior. O manifesto registra os caminhos das referências.

As áreas de texto das placas foram deixadas sem letras para receber HTML. As variantes hover/pressed do botão devem ser feitas em CSS, conforme o documento. O balão é um elemento separado; a identidade do Nimbo não foi redesenhada.

Os arquivos estão organizados para revisão e integração posterior. Nenhum código do aplicativo ou registro de produção foi alterado e nenhuma imagem foi publicada no Storage do projeto.

A exportação de névoa usa opacidade máxima de 28% para funcionar como sobreposição sutil. O cartão de depoimento foi gerado com fundo de recorte e convertido para alfa apenas no exterior; seu centro é opaco.
