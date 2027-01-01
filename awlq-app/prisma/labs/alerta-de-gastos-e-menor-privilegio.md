## Objetivo

Antes de criar qualquer recurso, você vai proteger a conta. O lab cria um orçamento que avisa por e-mail quando o gasto sobe e uma role do IAM que só consegue ler um bucket. No fim, você testa a role e vê o acesso negado acontecer.

## Pré-requisitos

- Uma conta AWS e um usuário do IAM ou do IAM Identity Center com permissão de administrador. Não use o usuário raiz: ele não consegue assumir roles.
- Um e-mail que você consiga abrir.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**, que já vem com a AWS CLI.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.

## Etapa: Criar o orçamento mensal

Um orçamento não bloqueia gastos. Ele só avisa, e o aviso pode atrasar algumas horas, porque os dados de custo não são atualizados na hora.

### Console

1. Abra **Billing and Cost Management** e escolha **Budgets**.
2. Clique em **Create budget** e selecione **Use a template (simplified)**.
3. Escolha **Monthly cost budget**.
4. Use o nome `lab-orcamento-mensal`, o valor `5` e o seu e-mail.
5. Clique em **Create budget**.

### CLI

Troque o e-mail antes de rodar.

```bash
export EMAIL="voce@exemplo.com"
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

cat > orcamento.json <<EOF
{
  "BudgetName": "lab-orcamento-mensal",
  "BudgetLimit": { "Amount": "5", "Unit": "USD" },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}
EOF

cat > avisos.json <<EOF
[
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [{ "SubscriptionType": "EMAIL", "Address": "$EMAIL" }]
  }
]
EOF

aws budgets create-budget \
  --account-id "$ACCOUNT_ID" \
  --budget file://orcamento.json \
  --notifications-with-subscribers file://avisos.json
```

### Conferir

O orçamento `lab-orcamento-mensal` aparece na lista de **Budgets**, com limite de US$ 5.

## Etapa: Criar o bucket de teste

O bucket serve de alvo para a permissão. O nome precisa ser único no mundo todo, por isso leva o número da sua conta.

### Console

1. Abra o **S3** e clique em **Create bucket**.
2. Use o nome `lab-leitura-` seguido do número da sua conta.
3. Mantenha **Block all public access** ligado e clique em **Create bucket**.
4. Crie no computador um arquivo `aviso.txt` com qualquer texto e envie com **Upload**.

### CLI

```bash
export BUCKET="lab-leitura-$ACCOUNT_ID"
aws s3 mb "s3://$BUCKET" --region us-east-1
echo "Somente leitura" > aviso.txt
aws s3 cp aviso.txt "s3://$BUCKET/"
```

### Conferir

O arquivo `aviso.txt` aparece dentro do bucket.

## Etapa: Criar a role com menor privilégio

A política libera só duas ações, em um único bucket. Tudo o que não está escrito nela é negado.

`s3:ListBucket` vale para o bucket e `s3:GetObject` vale para os objetos, por isso os dois ARNs são diferentes.

### Console

1. Abra o **IAM**, vá em **Roles** e clique em **Create role**.
2. Escolha **AWS account** e depois **This account**. Clique em **Next**.
3. Não marque nenhuma política e avance.
4. Use o nome `lab-leitor` e clique em **Create role**.
5. Abra a role criada, clique em **Add permissions** e em **Create inline policy**.
6. Na aba **JSON**, cole a política abaixo, trocando `SEU-BUCKET` pelo nome do seu bucket.
7. Dê o nome `ler-um-bucket` e clique em **Create policy**.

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

```bash
cat > confianca.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::$ACCOUNT_ID:root" },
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

aws iam create-role --role-name lab-leitor \
  --assume-role-policy-document file://confianca.json
aws iam put-role-policy --role-name lab-leitor \
  --policy-name ler-um-bucket --policy-document file://leitura.json
```

### Conferir

A role `lab-leitor` tem só a política `ler-um-bucket`.

## Etapa: Testar o que é permitido e o que é negado

Assumir uma role troca a sua identidade por credenciais temporárias. Enquanto elas valem, suas permissões de administrador não contam.

### Console

1. No menu com o nome do usuário, escolha **Switch role**.
2. Informe o número da sua conta e a role `lab-leitor`.
3. Abra o endereço `https://s3.console.aws.amazon.com/s3/buckets/SEU-BUCKET`, com o nome do seu bucket, e baixe o `aviso.txt`.
4. Tente enviar outro arquivo. O console mostra **Access Denied**.
5. No mesmo menu, escolha **Switch back**.

### CLI

O teste roda entre parênteses para que as credenciais temporárias não fiquem na sua sessão.

```bash
(
  read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN <<< "$(
    aws sts assume-role \
      --role-arn "arn:aws:iam::$ACCOUNT_ID:role/lab-leitor" \
      --role-session-name teste \
      --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' \
      --output text
  )"
  export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN

  aws s3 ls "s3://$BUCKET"
  aws s3 cp aviso.txt "s3://$BUCKET/outro.txt"
)
```

### Conferir

A leitura funciona e o envio falha com `AccessDenied`. Esse erro é o resultado esperado.

## Limpeza

O orçamento é gratuito e vale a pena manter. Se quiser continuar recebendo os avisos, apague só o bucket e a role.

### Console

1. No **S3**, selecione o bucket, clique em **Empty** e depois em **Delete**.
2. No **IAM**, em **Roles**, apague a role `lab-leitor`.
3. Opcional: em **Budgets**, apague `lab-orcamento-mensal`.

### CLI

```bash
aws s3 rb "s3://$BUCKET" --force
aws iam delete-role-policy --role-name lab-leitor --policy-name ler-um-bucket
aws iam delete-role --role-name lab-leitor

# Opcional: apaga também o orçamento
aws budgets delete-budget --account-id "$ACCOUNT_ID" --budget-name lab-orcamento-mensal
```

## Fontes

- [Criar um orçamento](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-create.html)
- [Boas práticas de segurança no IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [Trocar de role no console](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use_switch-role-console.html)
