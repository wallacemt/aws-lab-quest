## Objetivo

Publicar um site com HTTPS e cache global sem deixar o bucket público. O CloudFront entrega as páginas e é o único que consegue ler o S3, graças ao controle de acesso à origem (OAC).

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.

## Etapa: Criar o bucket e enviar a página

O bucket fica privado. Não ligue a opção de hospedagem de site do S3: ela usa outro endereço, que não funciona com OAC.

### Console

1. Crie no computador um arquivo `index.html` com o conteúdo abaixo.
2. Abra o **S3** e clique em **Create bucket**.
3. Use o nome `lab-site-` seguido do número da sua conta e mantenha **Block all public access** ligado.
4. Abra o bucket, clique em **Upload** e envie o `index.html`.

```html
<!doctype html>
<html lang="pt-BR">
  <meta charset="utf-8" />
  <title>Meu site na nuvem</title>
  <h1>Servido pelo CloudFront</h1>
</html>
```

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export BUCKET="lab-site-$ACCOUNT_ID"

cat > index.html <<EOF
<!doctype html>
<html lang="pt-BR">
  <meta charset="utf-8" />
  <title>Meu site na nuvem</title>
  <h1>Servido pelo CloudFront</h1>
</html>
EOF

aws s3 mb "s3://$BUCKET" --region us-east-1
aws s3 cp index.html "s3://$BUCKET/"
```

### Conferir

Abra o endereço do objeto, `https://SEU-BUCKET.s3.amazonaws.com/index.html`. A resposta precisa ser **AccessDenied**: o arquivo existe, mas ninguém de fora lê direto.

## Etapa: Criar a distribuição do CloudFront

O OAC faz o CloudFront assinar cada pedido ao S3. O bucket confere essa assinatura antes de responder.

### Console

1. Abra o **CloudFront** e clique em **Create distribution**.
2. Use o nome `lab-site`, escolha **Single website or app** e avance.
3. Em **Origin type**, escolha **Amazon S3** e selecione o seu bucket em **Browse S3**.
4. Mantenha **Use recommended origin settings**, que já cria o OAC e a política do bucket.
5. Na etapa de segurança, não ative o WAF, para o lab não gerar custo extra. Revise e clique em **Create distribution**.
6. Em **General**, clique em **Edit** e preencha **Default root object** com `index.html`.

### CLI

```bash
export OAC_ID=$(aws cloudfront create-origin-access-control \
  --origin-access-control-config \
  Name=lab-site-oac,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3 \
  --query OriginAccessControl.Id --output text)

# Política de cache gerenciada pela AWS, recomendada para S3
export CACHE_ID=$(aws cloudfront list-cache-policies --type managed \
  --query "CachePolicyList.Items[?CachePolicy.CachePolicyConfig.Name=='Managed-CachingOptimized'].CachePolicy.Id" \
  --output text)

cat > distribuicao.json <<EOF
{
  "CallerReference": "lab-site-$(date +%s)",
  "Comment": "lab-site",
  "Enabled": true,
  "DefaultRootObject": "index.html",
  "Origins": {
    "Quantity": 1,
    "Items": [
      {
        "Id": "s3",
        "DomainName": "$BUCKET.s3.us-east-1.amazonaws.com",
        "S3OriginConfig": { "OriginAccessIdentity": "" },
        "OriginAccessControlId": "$OAC_ID"
      }
    ]
  },
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3",
    "ViewerProtocolPolicy": "redirect-to-https",
    "CachePolicyId": "$CACHE_ID",
    "Compress": true
  }
}
EOF

read -r DIST_ID DOMAIN <<< "$(aws cloudfront create-distribution \
  --distribution-config file://distribuicao.json \
  --query 'Distribution.[Id,DomainName]' --output text)"
export DIST_ID DOMAIN
echo "$DIST_ID $DOMAIN"
```

### Conferir

A distribuição aparece na lista. Ela leva alguns minutos para terminar a publicação.

## Etapa: Liberar o bucket só para a distribuição

A condição `AWS:SourceArn` é o que impede outra distribuição, até de outra conta, de ler o seu bucket.

### Console

1. No **S3**, abra o bucket e a aba **Permissions**.
2. Em **Bucket policy**, confirme que o console criou uma política com `cloudfront.amazonaws.com` e o ARN da sua distribuição.
3. Se ela não existir, abra a distribuição, vá em **Origins**, edite a origem e copie a política com **Copy policy**.

### CLI

```bash
cat > politica.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PermitirCloudFront",
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::$BUCKET/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::$ACCOUNT_ID:distribution/$DIST_ID"
        }
      }
    }
  ]
}
EOF

aws s3api put-bucket-policy --bucket "$BUCKET" --policy file://politica.json
aws cloudfront wait distribution-deployed --id "$DIST_ID"
curl -I "https://$DOMAIN"
```

### Conferir

O endereço `https://` da distribuição mostra a página. O endereço direto do S3 continua negado.

## Etapa: Ver o cache funcionando

O cabeçalho `x-cache` conta de onde veio a resposta. **Miss** veio do S3 e **Hit** veio do ponto de presença mais perto de você.

### Console

1. Abra o site, pressione **F12** e vá na aba **Network**.
2. Recarregue a página duas vezes e veja o cabeçalho `x-cache` da resposta.
3. Mude o texto do `index.html` e envie de novo para o bucket. O site ainda mostra o texto antigo.
4. Na distribuição, aba **Invalidations**, crie uma invalidação para `/index.html` e para `/`.

### CLI

```bash
curl -sI "https://$DOMAIN" | grep -i x-cache
curl -sI "https://$DOMAIN" | grep -i x-cache

sed -i 's/Servido pelo CloudFront/Versão 2/' index.html
aws s3 cp index.html "s3://$BUCKET/"

aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/" "/index.html"
```

### Conferir

Depois da invalidação, o site mostra o texto novo.

## Limpeza

A distribuição precisa ser desativada antes de ser apagada, e isso leva alguns minutos.

### Console

1. No **CloudFront**, selecione a distribuição e clique em **Disable**.
2. Quando a publicação terminar, selecione de novo e clique em **Delete**.
3. Em **Origin access**, apague o controle criado para o lab.
4. No **S3**, esvazie o bucket com **Empty** e apague com **Delete**.

### CLI

```bash
ETAG=$(aws cloudfront get-distribution-config --id "$DIST_ID" --query ETag --output text)
aws cloudfront get-distribution-config --id "$DIST_ID" --query DistributionConfig \
  | jq '.Enabled = false' > desativada.json
aws cloudfront update-distribution --id "$DIST_ID" \
  --if-match "$ETAG" --distribution-config file://desativada.json > /dev/null
aws cloudfront wait distribution-deployed --id "$DIST_ID"

ETAG=$(aws cloudfront get-distribution-config --id "$DIST_ID" --query ETag --output text)
aws cloudfront delete-distribution --id "$DIST_ID" --if-match "$ETAG"

ETAG=$(aws cloudfront get-origin-access-control --id "$OAC_ID" --query ETag --output text)
aws cloudfront delete-origin-access-control --id "$OAC_ID" --if-match "$ETAG"

aws s3 rb "s3://$BUCKET" --force
```

## Fontes

- [Primeiros passos com o CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GettingStarted.SimpleDistribution.html)
- [Primeiros passos pela AWS CLI](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/get-started-cli-tutorial.html)
- [Restringir o acesso à origem no S3](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
