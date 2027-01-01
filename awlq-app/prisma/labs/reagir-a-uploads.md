## Objetivo

Fazer uma função rodar sozinha quando um arquivo chega ao S3. A função lê o texto enviado, conta linhas e palavras e grava um resumo em outro bucket. É a base de muitas rotinas de processamento de arquivos.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.

## Etapa: Criar os dois buckets

São dois buckets de propósito. Se a função gravasse no mesmo bucket que a dispara, cada resumo chamaria a função outra vez, sem parar.

### Console

1. Abra o **S3** e clique em **Create bucket**.
2. Crie `lab-entrada-` seguido do número da sua conta.
3. Repita para `lab-resumos-` seguido do número da sua conta.

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export ENTRADA="lab-entrada-$ACCOUNT_ID"
export RESUMOS="lab-resumos-$ACCOUNT_ID"

aws s3 mb "s3://$ENTRADA" --region us-east-1
aws s3 mb "s3://$RESUMOS" --region us-east-1
```

### Conferir

Os dois buckets aparecem na lista, na região us-east-1.

## Etapa: Criar a função do Lambda

A função recebe uma permissão para ler de um bucket e outra para gravar no outro. A política gerenciada `AWSLambdaBasicExecutionRole` cuida só dos logs.

### Console

1. No **IAM**, em **Roles**, crie uma role para o serviço **Lambda** com a política `AWSLambdaBasicExecutionRole` e o nome `lab-resumo-role`.
2. Abra a role criada, clique em **Add permissions**, **Create inline policy** e cole a política abaixo, com o número da sua conta.
3. No **Lambda**, clique em **Create function**, use o nome `lab-resumo` e o runtime **Python 3.14**.
4. Em **Permissions**, escolha **Use an existing role** e selecione `lab-resumo-role`.
5. Cole o código Python da aba CLI no editor e clique em **Deploy**.
6. Em **Configuration**, **Environment variables**, crie `RESUMOS` com o nome do bucket de resumos.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::lab-entrada-SUA-CONTA/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::lab-resumos-SUA-CONTA/*"
    }
  ]
}
```

### CLI

Primeiro, o código:

```bash
cat > lambda_function.py <<'EOF'
import json
import os
from urllib.parse import unquote_plus

import boto3

s3 = boto3.client("s3")


def lambda_handler(event, context):
    for record in event["Records"]:
        bucket = record["s3"]["bucket"]["name"]
        key = unquote_plus(record["s3"]["object"]["key"])
        texto = s3.get_object(Bucket=bucket, Key=key)["Body"].read().decode("utf-8")
        resumo = {
            "arquivo": key,
            "linhas": len(texto.splitlines()),
            "palavras": len(texto.split()),
        }
        s3.put_object(
            Bucket=os.environ["RESUMOS"],
            Key=f"{key}.json",
            Body=json.dumps(resumo, ensure_ascii=False),
            ContentType="application/json",
        )
        print(resumo)
EOF
zip -q funcao.zip lambda_function.py
```

Depois, a permissão e a função:

```bash
aws iam create-role --role-name lab-resumo-role --assume-role-policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "lambda.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}'
aws iam attach-role-policy --role-name lab-resumo-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

cat > acesso.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::$ENTRADA/*" },
    { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::$RESUMOS/*" }
  ]
}
EOF
aws iam put-role-policy --role-name lab-resumo-role \
  --policy-name acesso-aos-buckets --policy-document file://acesso.json

sleep 10 # a role leva alguns segundos para valer
aws lambda create-function --function-name lab-resumo \
  --runtime python3.14 --handler lambda_function.lambda_handler \
  --role "arn:aws:iam::$ACCOUNT_ID:role/lab-resumo-role" \
  --environment "Variables={RESUMOS=$RESUMOS}" \
  --zip-file fileb://funcao.zip
```

### Conferir

A função `lab-resumo` aparece como **Active**, com a variável `RESUMOS` preenchida.

## Etapa: Ligar o bucket à função

A ligação tem dois lados: o Lambda precisa autorizar o S3 a chamar a função, e o bucket precisa saber quando chamar. O console faz os dois de uma vez.

### Console

1. Na função, clique em **Add trigger** e escolha **S3**.
2. Selecione o bucket `lab-entrada-`.
3. Em **Event types**, mantenha **All object create events**.
4. Em **Suffix**, coloque `.txt`.
5. Marque o aviso sobre chamadas recursivas e clique em **Add**.

### CLI

```bash
aws lambda add-permission --function-name lab-resumo \
  --statement-id s3-invoca --action lambda:InvokeFunction \
  --principal s3.amazonaws.com \
  --source-arn "arn:aws:s3:::$ENTRADA" --source-account "$ACCOUNT_ID"

cat > gatilho.json <<EOF
{
  "LambdaFunctionConfigurations": [
    {
      "LambdaFunctionArn": "arn:aws:lambda:us-east-1:$ACCOUNT_ID:function:lab-resumo",
      "Events": ["s3:ObjectCreated:*"],
      "Filter": { "Key": { "FilterRules": [{ "Name": "suffix", "Value": ".txt" }] } }
    }
  ]
}
EOF
aws s3api put-bucket-notification-configuration \
  --bucket "$ENTRADA" --notification-configuration file://gatilho.json
```

### Conferir

O S3 aparece como gatilho no desenho da função, no topo da página.

## Etapa: Enviar um arquivo e ver o resultado

O S3 chama a função de forma assíncrona: o envio termina antes de o resumo ficar pronto.

### Console

1. Envie um arquivo `.txt` para o bucket `lab-entrada-`.
2. Espere alguns segundos e abra o bucket `lab-resumos-`.
3. Na função, aba **Monitor**, clique em **View CloudWatch logs** e abra o registro mais recente.

### CLI

```bash
printf 'primeira linha\nsegunda linha do teste\n' > teste.txt
aws s3 cp teste.txt "s3://$ENTRADA/"
sleep 8
aws s3 cp "s3://$RESUMOS/teste.txt.json" -
echo
aws logs tail /aws/lambda/lab-resumo --since 5m
```

### Conferir

O arquivo `teste.txt.json` existe. No exemplo da CLI, ele mostra 2 linhas e 6 palavras.

## Limpeza

### Console

1. No **Lambda**, apague a função `lab-resumo`.
2. No **S3**, esvazie e apague os dois buckets.
3. No **IAM**, apague a role `lab-resumo-role`.
4. No **CloudWatch**, em **Log groups**, apague `/aws/lambda/lab-resumo`.

### CLI

```bash
aws lambda delete-function --function-name lab-resumo
aws s3 rb "s3://$ENTRADA" --force
aws s3 rb "s3://$RESUMOS" --force
aws iam delete-role-policy --role-name lab-resumo-role --policy-name acesso-aos-buckets
aws iam detach-role-policy --role-name lab-resumo-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name lab-resumo-role
aws logs delete-log-group --log-group-name /aws/lambda/lab-resumo
```

## Fontes

- [Usar um gatilho do S3 para chamar uma função](https://docs.aws.amazon.com/lambda/latest/dg/with-s3-example.html)
- [Notificações de eventos do S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/EventNotifications.html)
