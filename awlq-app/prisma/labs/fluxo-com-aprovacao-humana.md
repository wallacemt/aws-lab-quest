## Objetivo

Criar um fluxo que para e espera uma pessoa decidir. O Step Functions envia o pedido por e-mail e fica parado, sem cobrar pela espera, até receber a resposta ou o prazo acabar.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Um e-mail que você consiga abrir.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.

## Etapa: Criar o canal de aviso

### Console

1. No **SNS**, crie o tópico **Standard** `lab-aprovacao`.
2. Crie uma assinatura do tipo **Email** com o seu endereço.
3. Abra o e-mail recebido e clique em **Confirm subscription**.

### CLI

Troque o e-mail antes de rodar.

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export EMAIL="voce@exemplo.com"
export TOPICO=$(aws sns create-topic --name lab-aprovacao --query TopicArn --output text)
aws sns subscribe --topic-arn "$TOPICO" --protocol email --notification-endpoint "$EMAIL"
```

### Conferir

A assinatura aparece como **Confirmed**. Sem a confirmação, o e-mail do pedido não chega.

## Etapa: Desenhar o fluxo

O final `.waitForTaskToken` faz o fluxo parar nesse passo. O token identifica qual execução está esperando, e quem tiver o token pode responder por ela. O prazo de 1 hora evita que uma execução esquecida fique aberta por até um ano.

### Console

1. No **IAM**, crie uma role para o serviço **Step Functions** com o nome `lab-fluxo-role`.
2. Adicione uma política em linha que permita `sns:Publish` no ARN do tópico.
3. No **Step Functions**, crie uma máquina de estados **Standard** chamada `lab-fluxo`.
4. Abra a aba **Code**, cole a definição da aba CLI com o ARN do seu tópico e selecione a role `lab-fluxo-role`.

### CLI

```bash
cat > fluxo.json <<EOF
{
  "StartAt": "Pedir aprovação",
  "States": {
    "Pedir aprovação": {
      "Type": "Task",
      "Resource": "arn:aws:states:::sns:publish.waitForTaskToken",
      "TimeoutSeconds": 3600,
      "Parameters": {
        "TopicArn": "$TOPICO",
        "Subject": "Compra esperando aprovacao",
        "Message": {
          "pedido.\$": "\$.pedido",
          "valor.\$": "\$.valor",
          "token.\$": "\$\$.Task.Token"
        }
      },
      "Catch": [{ "ErrorEquals": ["States.Timeout"], "Next": "Prazo encerrado" }],
      "Next": "Qual foi a decisão?"
    },
    "Qual foi a decisão?": {
      "Type": "Choice",
      "Choices": [
        { "Variable": "\$.decisao", "StringEquals": "aprovar", "Next": "Compra aprovada" }
      ],
      "Default": "Compra recusada"
    },
    "Compra aprovada": { "Type": "Succeed" },
    "Compra recusada": { "Type": "Fail", "Error": "Recusada", "Cause": "Quem aprova disse não." },
    "Prazo encerrado": { "Type": "Fail", "Error": "Prazo", "Cause": "Ninguém respondeu em 1 hora." }
  }
}
EOF

aws iam create-role --role-name lab-fluxo-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "states.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam put-role-policy --role-name lab-fluxo-role --policy-name publicar-aviso \
  --policy-document "{
    \"Version\": \"2012-10-17\",
    \"Statement\": [
      { \"Effect\": \"Allow\", \"Action\": \"sns:Publish\", \"Resource\": \"$TOPICO\" }
    ]
  }"

sleep 10 # a role leva alguns segundos para valer
export FLUXO=$(aws stepfunctions create-state-machine --name lab-fluxo \
  --definition file://fluxo.json \
  --role-arn "arn:aws:iam::$ACCOUNT_ID:role/lab-fluxo-role" \
  --query stateMachineArn --output text)
```

### Conferir

O desenho do fluxo mostra três finais possíveis: aprovada, recusada e prazo encerrado.

## Etapa: Criar a função que responde

Quem aprova não precisa de acesso ao fluxo inteiro. A função só consegue responder pedidos dessa máquina de estados e só aceita duas decisões.

### Console

1. No **IAM**, crie uma role para o serviço **Lambda** com a política `AWSLambdaBasicExecutionRole` e o nome `lab-resposta-role`.
2. Adicione uma política em linha que permita `states:SendTaskSuccess` no ARN da máquina `lab-fluxo`.
3. No **Lambda**, crie a função `lab-resposta` com **Python 3.14** e essa role.
4. Cole o código Python da aba CLI e clique em **Deploy**.

### CLI

```bash
cat > lambda_function.py <<'EOF'
import json

import boto3

fluxos = boto3.client("stepfunctions")


def lambda_handler(event, context):
    decisao = event["decisao"]
    if decisao not in ("aprovar", "recusar"):
        raise ValueError("Use aprovar ou recusar.")
    fluxos.send_task_success(
        taskToken=event["token"],
        output=json.dumps({"decisao": decisao}),
    )
    return {"registrado": decisao}
EOF
zip -q resposta.zip lambda_function.py

aws iam create-role --role-name lab-resposta-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam attach-role-policy --role-name lab-resposta-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam put-role-policy --role-name lab-resposta-role --policy-name responder \
  --policy-document "{
    \"Version\": \"2012-10-17\",
    \"Statement\": [
      { \"Effect\": \"Allow\", \"Action\": \"states:SendTaskSuccess\", \"Resource\": \"$FLUXO\" }
    ]
  }"

sleep 10 # a role leva alguns segundos para valer
aws lambda create-function --function-name lab-resposta \
  --runtime python3.14 --handler lambda_function.lambda_handler \
  --role "arn:aws:iam::$ACCOUNT_ID:role/lab-resposta-role" \
  --zip-file fileb://resposta.zip
aws lambda wait function-active-v2 --function-name lab-resposta
```

### Conferir

A função `lab-resposta` está **Active**.

## Etapa: Pedir, esperar e decidir

### Console

1. Na máquina `lab-fluxo`, clique em **Start execution** com a entrada `{"pedido": "Notebook", "valor": 4500}`.
2. Veja o passo **Pedir aprovação** em andamento. O fluxo está parado.
3. Abra o e-mail e copie o valor de `token`.
4. Na função `lab-resposta`, aba **Test**, use `{"decisao": "aprovar", "token": "COLE-O-TOKEN"}`.
5. Volte à execução. Repita com outra execução e a decisão `recusar`.

### CLI

O token também fica no histórico da execução, o que evita copiar do e-mail:

```bash
pedir_e_responder() {
  EXECUCAO=$(aws stepfunctions start-execution --state-machine-arn "$FLUXO" \
    --input '{"pedido": "Notebook", "valor": 4500}' --query executionArn --output text)
  sleep 5
  TOKEN=$(aws stepfunctions get-execution-history --execution-arn "$EXECUCAO" \
    --query "events[?type=='TaskScheduled'].taskScheduledEventDetails.parameters | [0]" \
    --output text | jq -r '.Message.token')
  aws lambda invoke --function-name lab-resposta --cli-binary-format raw-in-base64-out \
    --payload "$(jq -nc --arg d "$1" --arg t "$TOKEN" '{decisao: $d, token: $t}')" \
    saida.json > /dev/null
  sleep 3
  aws stepfunctions describe-execution --execution-arn "$EXECUCAO" \
    --query '[status, error]' --output text
}

pedir_e_responder aprovar
pedir_e_responder recusar
```

### Conferir

A execução aprovada termina como `SUCCEEDED`. A recusada termina como `FAILED`, com o erro `Recusada`.

## Limpeza

### Console

1. No **Step Functions**, apague a máquina `lab-fluxo`.
2. No **Lambda**, apague a função `lab-resposta`.
3. No **SNS**, apague a assinatura e o tópico `lab-aprovacao`.
4. No **IAM**, apague as roles `lab-fluxo-role` e `lab-resposta-role`.
5. No **CloudWatch**, apague o grupo de logs `/aws/lambda/lab-resposta`.

### CLI

```bash
aws stepfunctions delete-state-machine --state-machine-arn "$FLUXO"
aws lambda delete-function --function-name lab-resposta
aws sns delete-topic --topic-arn "$TOPICO"

aws iam delete-role-policy --role-name lab-fluxo-role --policy-name publicar-aviso
aws iam delete-role --role-name lab-fluxo-role
aws iam delete-role-policy --role-name lab-resposta-role --policy-name responder
aws iam detach-role-policy --role-name lab-resposta-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name lab-resposta-role
aws logs delete-log-group --log-group-name /aws/lambda/lab-resposta
```

## Fontes

- [Fluxo que espera aprovação humana](https://docs.aws.amazon.com/step-functions/latest/dg/tutorial-human-approval.html)
- [Esperar por um retorno com token](https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html)
