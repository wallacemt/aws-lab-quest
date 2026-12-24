# Landing do AWS Quest

```bash
bun install
cp .env.example .env
bun run dev
```

## Dados do app

Deixe `VITE_API_URL` vazio para solicitar `/api/public/landing` na mesma origem. Em desenvolvimento, ajuste `VITE_DEV_API_TARGET` para o endereço HTTP que o Vite consegue alcançar, por exemplo `http://127.0.0.1:3001`. O padrão é `http://localhost:3000`. Reinicie o Vite após mudar a variável. `VITE_APP_URL` é a URL **pública** dos links do produto e serve de base para `/avaliar`.

A landing mostra uma faixa com a causa quando a API falha em desenvolvimento. As métricas, os níveis, as conquistas e os depoimentos vêm do app. Em produção, a indisponibilidade ativa o fallback sem a faixa.

O nginx encaminha o caminho exato para o serviço do app na rede `rt-network` do Compose. Confira o status e os campos do endpoint pelo mesmo endereço público que serve a página:

```bash
curl -fsS "${LANDING_URL%/}/api/public/landing"
```

Selos absolutos são carregados diretamente pelo navegador como imagens, inclusive os públicos do Supabase. A landing usa `referrerPolicy="no-referrer"` e mostra o código da certificação se a imagem falhar. O nginx da landing não define CSP para o HTML. Uma CSP de borda precisa permitir `img-src 'self' https://*.supabase.co` e os hosts públicos de imagem efetivamente usados. Quando `VITE_API_URL` aponta para outra origem, a política de CORS do app deve permitir a origem da landing.

## Arte V3

Coloque os PNGs em `public/art/v3/` usando os caminhos de [ASSETS-PROMPTS-V3.md](docs/artes/prompts/ASSETS-PROMPTS-V3.md). Informe a presença em `public/art/v3/manifest.json`, com caminhos relativos a `v3/`. Arquivos ausentes no manifesto continuam com a arte V2 ou com o tratamento CSS.

```json
{
  "version": 3,
  "assets": [
    { "arquivo": "header/hud-plate.png" },
    { "arquivo": "header/nav-icons.png", "exists": true },
    { "arquivo": "arena/minion-cloud.png", "exists": false }
  ]
}
```

`src/art.tsx` centraliza caminhos e geometrias previstas. Para atualizar a tabela de dimensões e as âncoras V2 após mudar os assets, rode `bun scripts/measure-anchors.mjs`.

## Verificação

```bash
bun scripts/check-sprites.mjs
bun test scripts/landing.test.ts
bun run build
```

Com Playwright disponível, use `PLAYWRIGHT_MODULE` com o caminho para `playwright-core/index.mjs` e execute `bun scripts/verify-browser.ts`. O script inicia e encerra a API mockada e o Vite. As portas padrão são 4176 e 4177. `FIREFOX_BINARY` e `CHROMIUM_BINARY` podem apontar para executáveis locais compatíveis com a versão do Playwright. O Chromium é usado na medição se `CHROMIUM_BINARY` for informado. As capturas ficam em `.captures/awlq-b3-*.png`. Depois da captura, rode `python3 scripts/check-frame-captures.py` com Pillow instalado para conferir a sequência de quadros.

Para executar com a compilação de produção e interceptação de rede, gere também o fixture visual com `bun build scripts/sprite-preview.tsx --target=browser --outfile=.captures/awlq-b3-sprite-preview.js` e use `B3_NO_LISTEN=1`. Esse modo usa o fallback silencioso da compilação de produção.

## Roteamento em produção

A landing e o app dividem o mesmo domínio. No Nginx Proxy Manager, o host aponta para `rt-awslq-app:3000` e o campo **Advanced** desvia estas rotas para a landing:

```nginx
location = / { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location = /robots.txt { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location = /sitemap.xml { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location ^~ /assets/ { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location ^~ /art/ { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location ^~ /brand/ { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location ^~ /fonts/ { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
location ^~ /cursor/ { set $server rt-awslq-landing; set $port 80; include conf.d/include/proxy.conf; }
```

Mantenha o `^~`. Com **Cache Assets** ativo, o NPM usa um `location` por regex para `.js`, `.css`, `.webp` e fontes, que venceria um prefixo simples e enviaria os arquivos ao app. Pelo mesmo motivo, não use a aba **Custom locations**. O container `rt-awslq-landing` precisa estar na rede `rt-network`.
