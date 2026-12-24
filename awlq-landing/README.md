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

## Artes

`public/art/v9/` contém as cenas, sprites e nuvens da cidade. `public/art/v5/` guarda só as conquistas e os níveis em 512 px. O [DESIGN.md](../DESIGN.md) descreve a direção visual e [docs/artes](../docs/artes/) reúne os briefings usados para gerar as imagens.

## Verificação

```bash
bun run lint
bun test scripts/landing.test.ts
bun run build
```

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
