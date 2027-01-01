## Objetivo

Espalhar um mesmo evento para vários sistemas sem que um dependa do outro. Um pedido publicado no SNS chega a duas filas do SQS. Uma delas é processada por uma função e, quando a mensagem falha de novo, vai para uma fila de erros em vez de se perder.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.

## Etapa: Criar as filas

A fila de erros (DLQ) recebe a mensagem depois de 2 tentativas. O tempo de visibilidade esconde a mensagem enquanto alguém trabalha nela. A AWS recomenda que ele seja de pelo menos 6 vezes o tempo limite da função.

### Console

1. Abra o **SQS** e crie a fila **Standard** `lab-estoque-erros`.
2. Crie a fila **Standard** `lab-estoque` com **Visibility timeout** de 30 segundos.
3. Ainda na criação dela, ative **Dead-letter queue**, escolha `lab-estoque-erros` e coloque **Maximum receives** em `2`.
4. Crie a fila **Standard** `lab-cobranca`.

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export SQS_ARN="arn:aws:sqs:us-east-1:$ACCOUNT_ID"

export ERROS_URL=$(aws sqs create-queue --queue-name lab-estoque-erros \
  --query QueueUrl --output text)

cat > estoque.json <<EOF
{
  "VisibilityTimeout": "30",
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"$SQS_ARN:lab-estoque-erros\",\"maxReceiveCount\":\"2\"}"
}
EOF
export ESTOQUE_URL=$(aws sqs create-queue --queue-name lab-estoque \
  --attributes file://estoque.json --query QueueUrl --output text)
export COBRANCA_URL=$(aws sqs create-queue --queue-name lab-cobranca \
  --query QueueUrl --output text)
```

### Conferir

As três filas existem, e `lab-estoque` mostra `lab-estoque-erros` na aba **Dead-letter queue**.

## Etapa: Criar o tópico e assinar as filas

A fila de cobrança usa um filtro: só recebe pedidos já pagos. Quem publica não precisa saber disso.

### Console

1. Abra o **SNS** e crie o tópico **Standard** `lab-pedidos`.
2. No **SQS**, abra `lab-estoque`, clique em **Subscribe to Amazon SNS topic** e escolha o tópico. O console ajusta a política da fila.
3. Faça o mesmo com `lab-cobranca`.
4. No **SNS**, abra cada assinatura, clique em **Edit** e ative **Raw message delivery**.
5. Na assinatura de `lab-cobranca`, em **Subscription filter policy**, cole `{"situacao": ["pago"]}` com o escopo **Message attributes**.

### CLI

```bash
export TOPICO=$(aws sns create-topic --name lab-pedidos --query TopicArn --output text)

for FILA in lab-estoque lab-cobranca; do
  POLITICA=$(jq -nc --arg fila "$SQS_ARN:$FILA" --arg topico "$TOPICO" '{
    Version: "2012-10-17",
    Statement: [{
      Effect: "Allow",
      Principal: { Service: "sns.amazonaws.com" },
      Action: "sqs:SendMessage",
      Resource: $fila,
      Condition: { ArnEquals: { "aws:SourceArn": $topico } }
    }]
  }')
  URL_FILA=$(aws sqs get-queue-url --queue-name "$FILA" --query QueueUrl --output text)
  aws sqs set-queue-attributes --queue-url "$URL_FILA" \
    --attributes "$(jq -nc --arg p "$POLITICA" '{Policy: $p}')"
done

aws sns subscribe --topic-arn "$TOPICO" --protocol sqs \
  --notification-endpoint "$SQS_ARN:lab-estoque" \
  --attributes RawMessageDelivery=true

cat > assinatura.json <<EOF
{ "RawMessageDelivery": "true", "FilterPolicy": "{\"situacao\":[\"pago\"]}" }
EOF
aws sns subscribe --topic-arn "$TOPICO" --protocol sqs \
  --notification-endpoint "$SQS_ARN:lab-cobranca" \
  --attributes file://assinatura.json
```

### Conferir

O tópico `lab-pedidos` tem duas assinaturas confirmadas.

## Etapa: Processar a fila de estoque

O Lambda busca as mensagens na fila. Se a função termina sem erro, a mensagem é apagada. Se dá erro, ela volta para a fila depois do tempo de visibilidade.

### Console

1. No **IAM**, crie uma role para o serviço **Lambda** com a política `AWSLambdaSQSQueueExecutionRole` e o nome `lab-estoque-role`.
2. No **Lambda**, crie a função `lab-estoque` com **Python 3.14** e essa role.
3. Cole o código Python da aba CLI e clique em **Deploy**.
4. Clique em **Add trigger**, escolha **SQS**, a fila `lab-estoque` e **Batch size** igual a `1`.

### CLI

```bash
cat > lambda_function.py <<'EOF'
import json


def lambda_handler(event, context):
    for registro in event["Records"]:
        pedido = json.loads(registro["body"])
        if pedido["quantidade"] <= 0:
            raise ValueError(f"Quantidade inválida no pedido {pedido['id']}")
        print(f"Estoque separado para o pedido {pedido['id']}")
EOF
zip -q estoque.zip lambda_function.py

aws iam create-role --role-name lab-estoque-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam attach-role-policy --role-name lab-estoque-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaSQSQueueExecutionRole

sleep 10 # a role leva alguns segundos para valer
aws lambda create-function --function-name lab-estoque \
  --runtime python3.14 --handler lambda_function.lambda_handler \
  --role "arn:aws:iam::$ACCOUNT_ID:role/lab-estoque-role" \
  --timeout 5 --zip-file fileb://estoque.zip
aws lambda wait function-active-v2 --function-name lab-estoque

export GATILHO=$(aws lambda create-event-source-mapping --function-name lab-estoque \
  --event-source-arn "$SQS_ARN:lab-estoque" --batch-size 1 \
  --query UUID --output text)
```

### Conferir

O gatilho do SQS aparece como **Enabled** na função.

## Etapa: Publicar pedidos e provocar um erro

O primeiro pedido é válido e está pago. O segundo tem quantidade zero, então a função falha de propósito.

### Console

1. No tópico `lab-pedidos`, clique em **Publish message**.
2. Use o corpo `{"id": "A1", "quantidade": 2}` e crie o atributo `situacao`, tipo **String**, valor `pago`.
3. Publique outra mensagem com o corpo `{"id": "B2", "quantidade": 0}` e o atributo `situacao` com valor `pendente`.
4. Espere uns 2 minutos.
5. No **SQS**, veja **Messages available** em `lab-cobranca` e em `lab-estoque-erros`.

### CLI

```bash
aws sns publish --topic-arn "$TOPICO" \
  --message '{"id": "A1", "quantidade": 2}' \
  --message-attributes '{"situacao": {"DataType": "String", "StringValue": "pago"}}'
aws sns publish --topic-arn "$TOPICO" \
  --message '{"id": "B2", "quantidade": 0}' \
  --message-attributes '{"situacao": {"DataType": "String", "StringValue": "pendente"}}'

sleep 100
aws logs tail /aws/lambda/lab-estoque --since 5m

echo "Fila de cobrança:"
aws sqs receive-message --queue-url "$COBRANCA_URL" --wait-time-seconds 10 \
  --query 'Messages[].Body' --output text
echo "Fila de erros:"
aws sqs receive-message --queue-url "$ERROS_URL" --wait-time-seconds 10 \
  --query 'Messages[].Body' --output text
```

### Conferir

A cobrança recebeu só o pedido `A1`. O pedido `B2` falhou duas vezes e está na fila de erros, pronto para ser investigado.

## Limpeza

Remova o gatilho primeiro: enquanto ele existe, o Lambda continua consultando a fila.

### Console

1. No **Lambda**, apague o gatilho do SQS e depois a função `lab-estoque`.
2. No **SNS**, apague as duas assinaturas e o tópico `lab-pedidos`.
3. No **SQS**, apague as três filas.
4. No **IAM**, apague a role `lab-estoque-role`.
5. No **CloudWatch**, apague o grupo de logs `/aws/lambda/lab-estoque`.

### CLI

```bash
aws lambda delete-event-source-mapping --uuid "$GATILHO"
aws lambda delete-function --function-name lab-estoque

for ASSINATURA in $(aws sns list-subscriptions-by-topic --topic-arn "$TOPICO" \
  --query 'Subscriptions[].SubscriptionArn' --output text); do
  aws sns unsubscribe --subscription-arn "$ASSINATURA"
done
aws sns delete-topic --topic-arn "$TOPICO"

for FILA in "$ESTOQUE_URL" "$COBRANCA_URL" "$ERROS_URL"; do
  aws sqs delete-queue --queue-url "$FILA"
done
aws iam detach-role-policy --role-name lab-estoque-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaSQSQueueExecutionRole
aws iam delete-role --role-name lab-estoque-role
aws logs delete-log-group --log-group-name /aws/lambda/lab-estoque
```

## Fontes

- [Enviar mensagens do SNS para filas do SQS](https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html)
- [Filas de mensagens não entregues no SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)
- [Usar o Lambda com o SQS](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html)
