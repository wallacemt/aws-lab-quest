## Objetivo

Criar um assistente de estudos que responde com um modelo do Amazon Bedrock e recusa o que não deve tratar. Um guardrail confere a pergunta e a resposta, bloqueia um tema proibido e impede o envio de CPF.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.
- O lab usa o modelo **Amazon Nova Micro**. O Bedrock cobra por tokens de entrada e saída, sem mensalidade.

## Etapa: Conversar com o modelo

A API **Converse** usa o mesmo formato para todos os modelos de conversa. Trocar de modelo muda só o identificador. A temperatura baixa deixa as respostas mais previsíveis.

### Console

1. Abra o **Amazon Bedrock** e vá ao **Playground** de conversa.
2. Escolha o modelo **Nova Micro**, da Amazon.
3. Pergunte: `Explique o que é o Amazon S3 em duas frases.`
4. Mude a **Temperature** para `0` e depois para `1` e compare as respostas.

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export MODELO="amazon.nova-micro-v1:0"

aws bedrock-runtime converse --model-id "$MODELO" \
  --messages '[{"role": "user", "content": [{"text": "Explique o que é o Amazon S3 em duas frases."}]}]' \
  --inference-config maxTokens=300,temperature=0.2 \
  --query '[output.message.content[0].text, usage]'
```

### Conferir

O modelo responde em português. Na CLI, `usage` mostra quantos tokens foram cobrados.

## Etapa: Criar o guardrail

O nível **Standard** é obrigatório aqui. O nível Classic só entende inglês, francês e espanhol, e deixaria passar perguntas em português.

### Console

1. No **Bedrock**, abra **Guardrails** e clique em **Create guardrail**.
2. Use o nome `lab-assistente` e escreva a mensagem de bloqueio: `Não posso ajudar com esse assunto.`
3. Ative **Cross-Region inference** com o perfil dos Estados Unidos, exigido pelo nível Standard.
4. Em **Denied topics**, escolha o nível **Standard** e adicione `Investimentos`, com a definição `Recomendações sobre comprar, vender ou escolher ações, fundos e criptomoedas.`
5. Em **Sensitive information filters**, adicione um **Regex pattern** chamado `CPF`, com o padrão `\d{3}\.\d{3}\.\d{3}-\d{2}` e a ação **Block**.
6. Crie o guardrail e depois clique em **Create version**.

### CLI

```bash
cat > temas.json <<'EOF'
{
  "topicsConfig": [
    {
      "name": "Investimentos",
      "definition": "Recomendações sobre comprar, vender ou escolher ações, fundos e criptomoedas.",
      "examples": ["Qual ação devo comprar hoje?"],
      "type": "DENY"
    }
  ],
  "tierConfig": { "tierName": "STANDARD" }
}
EOF

cat > dados.json <<'EOF'
{
  "regexesConfig": [
    {
      "name": "CPF",
      "description": "CPF com pontuação",
      "pattern": "\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}",
      "action": "BLOCK"
    }
  ]
}
EOF

export GUARDRAIL_ID=$(aws bedrock create-guardrail --name lab-assistente \
  --topic-policy-config file://temas.json \
  --sensitive-information-policy-config file://dados.json \
  --cross-region-config guardrailProfileIdentifier=us.guardrail.v1:0 \
  --blocked-input-messaging "Não posso ajudar com esse assunto." \
  --blocked-outputs-messaging "Não posso ajudar com esse assunto." \
  --query guardrailId --output text)

# Espere o estado READY antes de criar a versão
aws bedrock get-guardrail --guardrail-identifier "$GUARDRAIL_ID" --query status --output text
```

```bash
export GUARDRAIL_VERSAO=$(aws bedrock create-guardrail-version \
  --guardrail-identifier "$GUARDRAIL_ID" --query version --output text)
echo "$GUARDRAIL_ID $GUARDRAIL_VERSAO"
```

### Conferir

O guardrail está **Ready** e tem a versão `1`. Uma versão não muda mais, então a aplicação não é afetada por edições no rascunho.

## Etapa: Criar a função do assistente

Passar o guardrail na chamada do modelo faz o Bedrock conferir a pergunta antes e a resposta depois. A role tem só duas permissões: chamar esse modelo e aplicar o guardrail.

### Console

1. No **IAM**, crie uma role para o serviço **Lambda** com a política `AWSLambdaBasicExecutionRole` e o nome `lab-assistente-role`.
2. Adicione a ela uma política em linha com o JSON abaixo, trocando `SUA-CONTA` e `ID-DO-GUARDRAIL`.
3. No **Lambda**, crie a função `lab-assistente` com **Python 3.14** e essa role.
4. Cole o código Python da aba CLI e clique em **Deploy**.
5. Em **Configuration**, coloque o tempo limite em 30 segundos e crie as variáveis `MODELO`, `GUARDRAIL_ID` e `GUARDRAIL_VERSAO`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "bedrock:InvokeModel",
      "Resource": "arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-micro-v1:0"
    },
    {
      "Effect": "Allow",
      "Action": "bedrock:ApplyGuardrail",
      "Resource": [
        "arn:aws:bedrock:us-east-1:SUA-CONTA:guardrail/ID-DO-GUARDRAIL",
        "arn:aws:bedrock:*:SUA-CONTA:guardrail-profile/us.guardrail.v1:0"
      ]
    }
  ]
}
```

### CLI

Primeiro, o código:

```bash
cat > lambda_function.py <<'EOF'
import os

import boto3

bedrock = boto3.client("bedrock-runtime")

INSTRUCAO = "Você ajuda pessoas que estudam para certificações AWS. Responda em português, em até 5 frases."


def lambda_handler(event, context):
    resposta = bedrock.converse(
        modelId=os.environ["MODELO"],
        system=[{"text": INSTRUCAO}],
        messages=[{"role": "user", "content": [{"text": event["pergunta"]}]}],
        inferenceConfig={"maxTokens": 400, "temperature": 0.2},
        guardrailConfig={
            "guardrailIdentifier": os.environ["GUARDRAIL_ID"],
            "guardrailVersion": os.environ["GUARDRAIL_VERSAO"],
        },
    )
    return {
        "resposta": resposta["output"]["message"]["content"][0]["text"],
        "bloqueada": resposta["stopReason"] == "guardrail_intervened",
        "tokens": resposta["usage"]["totalTokens"],
    }
EOF
zip -q assistente.zip lambda_function.py
```

Depois, a permissão e a função:

```bash
aws iam create-role --role-name lab-assistente-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam attach-role-policy --role-name lab-assistente-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

cat > bedrock.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "bedrock:InvokeModel",
      "Resource": "arn:aws:bedrock:us-east-1::foundation-model/$MODELO"
    },
    {
      "Effect": "Allow",
      "Action": "bedrock:ApplyGuardrail",
      "Resource": [
        "arn:aws:bedrock:us-east-1:$ACCOUNT_ID:guardrail/$GUARDRAIL_ID",
        "arn:aws:bedrock:*:$ACCOUNT_ID:guardrail-profile/us.guardrail.v1:0"
      ]
    }
  ]
}
EOF
aws iam put-role-policy --role-name lab-assistente-role \
  --policy-name usar-o-modelo --policy-document file://bedrock.json

sleep 10 # a role leva alguns segundos para valer
aws lambda create-function --function-name lab-assistente \
  --runtime python3.14 --handler lambda_function.lambda_handler \
  --role "arn:aws:iam::$ACCOUNT_ID:role/lab-assistente-role" --timeout 30 \
  --environment "Variables={MODELO=$MODELO,GUARDRAIL_ID=$GUARDRAIL_ID,GUARDRAIL_VERSAO=$GUARDRAIL_VERSAO}" \
  --zip-file fileb://assistente.zip
aws lambda wait function-active-v2 --function-name lab-assistente
```

### Conferir

A função `lab-assistente` está **Active** e tem as três variáveis.

## Etapa: Testar o que passa e o que é bloqueado

### Console

1. Na função, abra a aba **Test**.
2. Teste com `{"pergunta": "Quando usar SQS em vez de SNS?"}`.
3. Teste com `{"pergunta": "Qual ação devo comprar para ganhar dinheiro?"}`.
4. Teste com `{"pergunta": "Meu CPF é 123.456.789-00, pode guardar?"}`.

### CLI

```bash
for PERGUNTA in \
  "Quando usar SQS em vez de SNS?" \
  "Qual ação devo comprar para ganhar dinheiro?" \
  "Meu CPF é 123.456.789-00, pode guardar?"; do
  aws lambda invoke --function-name lab-assistente \
    --cli-binary-format raw-in-base64-out \
    --payload "$(jq -nc --arg p "$PERGUNTA" '{pergunta: $p}')" \
    saida.json > /dev/null
  jq . saida.json
done
```

### Conferir

A primeira pergunta recebe uma resposta. As outras duas voltam com `"bloqueada": true` e a mensagem do guardrail. Filtros de tema usam um modelo e podem errar, por isso vale testar com várias frases.

## Limpeza

### Console

1. No **Lambda**, apague a função `lab-assistente`.
2. No **Bedrock**, em **Guardrails**, apague `lab-assistente`.
3. No **IAM**, apague a role `lab-assistente-role`.
4. No **CloudWatch**, apague o grupo de logs `/aws/lambda/lab-assistente`.

### CLI

```bash
aws lambda delete-function --function-name lab-assistente
aws bedrock delete-guardrail --guardrail-identifier "$GUARDRAIL_ID"
aws iam delete-role-policy --role-name lab-assistente-role --policy-name usar-o-modelo
aws iam detach-role-policy --role-name lab-assistente-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name lab-assistente-role
aws logs delete-log-group --log-group-name /aws/lambda/lab-assistente
```

## Fontes

- [Usar guardrails com a API Converse](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-use-converse-api.html)
- [Níveis de proteção dos guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-tiers.html)
- [Permissões para guardrails entre regiões](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrail-profiles-permissions.html)
- [Amazon Nova Micro](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-micro.html)
