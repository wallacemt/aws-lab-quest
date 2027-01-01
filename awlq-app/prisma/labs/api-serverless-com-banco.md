## Objetivo

Montar uma API que grava, lista e apaga itens em um banco, sem cuidar de nenhum servidor. O API Gateway recebe o pedido, o Lambda executa a regra e o DynamoDB guarda os dados.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.
- A API deste lab fica aberta na internet, sem login. Não grave dados reais e faça a limpeza no fim.

## Etapa: Criar a tabela

No modo sob demanda você paga por leitura e gravação, sem reservar capacidade. A chave de partição identifica cada item.

### Console

1. Abra o **DynamoDB** e clique em **Create table**.
2. Use o nome `lab-itens` e a chave de partição `id`, do tipo **String**.
3. Mantenha **Default settings** e clique em **Create table**.

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

aws dynamodb create-table --table-name lab-itens \
  --attribute-definitions AttributeName=id,AttributeType=S \
  --key-schema AttributeName=id,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
aws dynamodb wait table-exists --table-name lab-itens
```

### Conferir

A tabela `lab-itens` está **Active**.

## Etapa: Criar a função com a regra

A permissão cobre só as três operações usadas, só nesta tabela.

### Console

1. No **IAM**, crie uma role para o serviço **Lambda** com a política `AWSLambdaBasicExecutionRole` e o nome `lab-api-role`.
2. Adicione a ela uma política em linha com o JSON abaixo, trocando `SUA-CONTA`.
3. No **Lambda**, crie a função `lab-api` com **Python 3.14** e a role `lab-api-role`.
4. Cole o código Python da aba CLI e clique em **Deploy**.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem", "dynamodb:Scan", "dynamodb:DeleteItem"],
      "Resource": "arn:aws:dynamodb:us-east-1:SUA-CONTA:table/lab-itens"
    }
  ]
}
```

### CLI

Primeiro, o código:

```bash
cat > lambda_function.py <<'EOF'
import json

import boto3

tabela = boto3.resource("dynamodb").Table("lab-itens")


def responder(status, corpo):
    return {
        "statusCode": status,
        "headers": {"content-type": "application/json"},
        "body": json.dumps(corpo, ensure_ascii=False),
    }


def lambda_handler(event, context):
    rota = event["routeKey"]
    if rota == "GET /itens":
        return responder(200, tabela.scan(Limit=50)["Items"])
    if rota == "PUT /itens/{id}":
        try:
            nome = json.loads(event.get("body") or "{}")["nome"]
        except (json.JSONDecodeError, KeyError, TypeError):
            return responder(400, {"erro": "Envie um JSON com o campo nome."})
        item = {"id": event["pathParameters"]["id"], "nome": str(nome)}
        tabela.put_item(Item=item)
        return responder(200, item)
    if rota == "DELETE /itens/{id}":
        tabela.delete_item(Key={"id": event["pathParameters"]["id"]})
        return responder(200, {"apagado": event["pathParameters"]["id"]})
    return responder(404, {"erro": "Rota não encontrada."})
EOF
zip -q api.zip lambda_function.py
```

Depois, a permissão e a função:

```bash
aws iam create-role --role-name lab-api-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam attach-role-policy --role-name lab-api-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

cat > tabela.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem", "dynamodb:Scan", "dynamodb:DeleteItem"],
      "Resource": "arn:aws:dynamodb:us-east-1:$ACCOUNT_ID:table/lab-itens"
    }
  ]
}
EOF
aws iam put-role-policy --role-name lab-api-role \
  --policy-name acesso-a-tabela --policy-document file://tabela.json

sleep 10 # a role leva alguns segundos para valer
aws lambda create-function --function-name lab-api \
  --runtime python3.14 --handler lambda_function.lambda_handler \
  --role "arn:aws:iam::$ACCOUNT_ID:role/lab-api-role" \
  --zip-file fileb://api.zip
```

### Conferir

A função `lab-api` está **Active** e usa `lab-api-role`.

## Etapa: Publicar as rotas

A HTTP API é mais simples e mais barata que a REST API. A REST API entra quando você precisa de chaves de API, limites por cliente ou validação de pedidos.

### Console

1. Abra o **API Gateway**, clique em **Create API** e escolha **HTTP API**.
2. Use o nome `lab-api`, adicione a integração **Lambda** com a função `lab-api` e avance.
3. Crie as rotas `GET /itens`, `PUT /itens/{id}` e `DELETE /itens/{id}`, todas com essa integração.
4. Mantenha o estágio `$default` com publicação automática e clique em **Create**.
5. Copie o **Invoke URL**.

### CLI

```bash
export FUNCAO="arn:aws:lambda:us-east-1:$ACCOUNT_ID:function:lab-api"
export API_ID=$(aws apigatewayv2 create-api --name lab-api \
  --protocol-type HTTP --query ApiId --output text)
export INTEGRACAO=$(aws apigatewayv2 create-integration --api-id "$API_ID" \
  --integration-type AWS_PROXY --integration-uri "$FUNCAO" \
  --payload-format-version 2.0 --query IntegrationId --output text)

for ROTA in "GET /itens" "PUT /itens/{id}" "DELETE /itens/{id}"; do
  aws apigatewayv2 create-route --api-id "$API_ID" \
    --route-key "$ROTA" --target "integrations/$INTEGRACAO"
done
aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy

aws lambda add-permission --function-name lab-api \
  --statement-id api-invoca --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:us-east-1:$ACCOUNT_ID:$API_ID/*"

export URL="https://$API_ID.execute-api.us-east-1.amazonaws.com"
echo "$URL"
```

### Conferir

As três rotas aparecem na API, cada uma ligada à função `lab-api`.

## Etapa: Testar a API

### Console

O navegador só faz pedidos `GET` pela barra de endereço. Para os outros, abra o **CloudShell** e use os comandos da aba CLI, com o seu **Invoke URL**.

1. Abra o **Invoke URL** com `/itens` no final. A lista começa vazia.
2. Depois de gravar um item pelo CloudShell, recarregue a página.
3. No **DynamoDB**, abra a tabela e clique em **Explore table items**.

### CLI

```bash
curl -s -X PUT "$URL/itens/1" \
  -H "content-type: application/json" -d '{"nome": "Primeiro item"}'
echo
curl -s "$URL/itens"
echo
curl -s -X PUT "$URL/itens/2" \
  -H "content-type: application/json" -d 'isto não é JSON'
echo
curl -s -X DELETE "$URL/itens/1"
```

### Conferir

O item gravado aparece na lista e some depois do `DELETE`. O pedido com texto inválido recebe a mensagem de erro, sem derrubar a função.

## Limpeza

### Console

1. No **API Gateway**, apague a API `lab-api`.
2. No **Lambda**, apague a função `lab-api`.
3. No **DynamoDB**, apague a tabela `lab-itens`.
4. No **IAM**, apague a role `lab-api-role`.
5. No **CloudWatch**, apague o grupo de logs `/aws/lambda/lab-api`.

### CLI

```bash
aws apigatewayv2 delete-api --api-id "$API_ID"
aws lambda delete-function --function-name lab-api
aws dynamodb delete-table --table-name lab-itens
aws iam delete-role-policy --role-name lab-api-role --policy-name acesso-a-tabela
aws iam detach-role-policy --role-name lab-api-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name lab-api-role
aws logs delete-log-group --log-group-name /aws/lambda/lab-api
```

## Fontes

- [API HTTP com Lambda e DynamoDB](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-dynamo-db.html)
- [Escolher entre REST API e HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-vs-rest.html)
