## Objetivo

Permitir que uma pessoa da conta de desenvolvimento leia um bucket da conta de produção sem criar usuário nem senha lá. A conta de produção oferece uma role, e o acesso dura o tempo de uma sessão.

## Pré-requisitos

- **Duas contas AWS**, com um usuário administrador em cada uma. A conta de **produção** é dona do bucket e a de **desenvolvimento** pede o acesso.
- Na conta de desenvolvimento, use um usuário do IAM. O usuário raiz não consegue assumir roles.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell** de cada conta. Abra as duas em navegadores ou perfis diferentes.

## Etapa: Preparar o bucket na produção

### Console

1. Entre na conta de **produção** e anote o número dela.
2. No **S3**, crie o bucket `lab-producao-` seguido do número da conta, com **Block all public access** ligado.
3. Envie um arquivo `relatorio.txt` com qualquer texto.

### CLI

Rode na conta de **produção**:

```bash
export CONTA_PROD=$(aws sts get-caller-identity --query Account --output text)
export BUCKET="lab-producao-$CONTA_PROD"

aws s3 mb "s3://$BUCKET" --region us-east-1
echo "Relatório da produção" > relatorio.txt
aws s3 cp relatorio.txt "s3://$BUCKET/"
echo "Conta de produção: $CONTA_PROD"
```

### Conferir

O arquivo está no bucket, e só a conta de produção consegue ler.

## Etapa: Criar a role na produção

Uma role tem duas políticas com papéis diferentes. A de **confiança** diz quem pode assumir. A de **permissão** diz o que a sessão pode fazer.

### Console

1. Ainda na **produção**, abra **IAM**, **Roles** e **Create role**.
2. Escolha **AWS account**, **Another AWS account** e informe o número da conta de **desenvolvimento**.
3. Avance sem marcar políticas, use o nome `lab-leitor-producao` e crie a role.
4. Adicione uma política em linha com o JSON abaixo, trocando `SEU-BUCKET`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::SEU-BUCKET" },
    { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::SEU-BUCKET/*" }
  ]
}
```

### CLI

Rode na conta de **produção**, com o número da conta de desenvolvimento:

```bash
export CONTA_DEV="111122223333"

cat > confianca.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::$CONTA_DEV:root" },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF
cat > leitura.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::$BUCKET" },
    { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::$BUCKET/*" }
  ]
}
EOF

aws iam create-role --role-name lab-leitor-producao \
  --assume-role-policy-document file://confianca.json --max-session-duration 3600
aws iam put-role-policy --role-name lab-leitor-producao \
  --policy-name ler-relatorios --policy-document file://leitura.json
```

### Conferir

Na aba **Trust relationships**, a role mostra o número da conta de desenvolvimento. O final `:root` representa a conta inteira, não o usuário raiz.

## Etapa: Liberar um usuário no desenvolvimento

Entre contas, os dois lados precisam permitir. A produção já confia na conta. Agora o desenvolvimento escolhe qual usuário pode usar essa confiança.

### Console

1. Entre na conta de **desenvolvimento** e abra o **IAM**.
2. Crie o usuário `lab-dev`, sem acesso ao console e sem políticas.
3. Adicione a ele uma política em linha com o JSON abaixo, trocando `CONTA-PROD`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "sts:AssumeRole",
      "Resource": "arn:aws:iam::CONTA-PROD:role/lab-leitor-producao"
    }
  ]
}
```

### CLI

Rode na conta de **desenvolvimento**, com o número da conta de produção:

```bash
export CONTA_PROD="444455556666"
export BUCKET="lab-producao-$CONTA_PROD"
export ROLE_ARN="arn:aws:iam::$CONTA_PROD:role/lab-leitor-producao"

cat > assumir.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "sts:AssumeRole", "Resource": "$ROLE_ARN" }
  ]
}
EOF
aws iam create-user --user-name lab-dev
aws iam put-user-policy --user-name lab-dev \
  --policy-name assumir-leitor --policy-document file://assumir.json
```

### Conferir

O usuário `lab-dev` tem uma única permissão: assumir a role da produção.

## Etapa: Assumir a role e testar os limites

Você vai testar com o seu próprio usuário administrador, que também pode assumir a role. Assim não é preciso criar chaves de acesso para o `lab-dev`.

### Console

1. Na conta de **desenvolvimento**, no menu com o nome do usuário, escolha **Switch role**.
2. Informe o número da conta de produção e a role `lab-leitor-producao`.
3. Abra `https://s3.console.aws.amazon.com/s3/buckets/SEU-BUCKET` e baixe o `relatorio.txt`.
4. Tente enviar um arquivo: o console mostra **Access Denied**.
5. Escolha **Switch back**.

### CLI

Rode na conta de **desenvolvimento**:

```bash
echo "Sem a role:"
aws s3 ls "s3://$BUCKET"

(
  read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN <<< "$(
    aws sts assume-role --role-arn "$ROLE_ARN" --role-session-name lab \
      --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' --output text
  )"
  export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN

  echo "Com a role:"
  aws sts get-caller-identity
  aws s3 cp "s3://$BUCKET/relatorio.txt" -
  echo teste | aws s3 cp - "s3://$BUCKET/novo.txt"
)
```

Para conferir a permissão do `lab-dev` sem entrar com ele, use o simulador:

```bash
CONTA_DEV=$(aws sts get-caller-identity --query Account --output text)
aws iam simulate-principal-policy \
  --policy-source-arn "arn:aws:iam::$CONTA_DEV:user/lab-dev" \
  --action-names sts:AssumeRole --resource-arns "$ROLE_ARN" \
  --query 'EvaluationResults[].EvalDecision'
```

### Conferir

Sem a role, o acesso é negado. Com ela, a leitura funciona e o envio falha. O simulador responde `allowed` para o `lab-dev`.

## Etapa: Ver quem usou a role

### Console

1. Na conta de **produção**, abra o **CloudTrail** e o **Event history**.
2. Filtre por **Event name** igual a `AssumeRole`.
3. Abra o evento e veja a conta de origem e o nome da sessão. Ele pode levar alguns minutos para aparecer.

### CLI

Rode na conta de **produção**:

```bash
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=EventName,AttributeValue=AssumeRole \
  --max-items 5 --query 'Events[].CloudTrailEvent' --output json \
  | jq -r '.[] | fromjson | [.eventTime, .userIdentity.accountId, .requestParameters.roleArn] | @tsv'
```

### Conferir

O evento mostra a conta de desenvolvimento assumindo `lab-leitor-producao`.

## Limpeza

### Console

1. Na **produção**, apague a role `lab-leitor-producao`, esvazie o bucket e apague.
2. No **desenvolvimento**, apague o usuário `lab-dev`.

### CLI

Na conta de **produção**:

```bash
aws iam delete-role-policy --role-name lab-leitor-producao --policy-name ler-relatorios
aws iam delete-role --role-name lab-leitor-producao
aws s3 rb "s3://$BUCKET" --force
```

Na conta de **desenvolvimento**:

```bash
aws iam delete-user-policy --user-name lab-dev --policy-name assumir-leitor
aws iam delete-user --user-name lab-dev
```

## Fontes

- [Delegar acesso entre contas com roles do IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/tutorial_cross-account-with-roles.html)
- [Lógica de avaliação entre contas](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic-cross-account.html)
