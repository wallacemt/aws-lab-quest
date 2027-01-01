## Objetivo

Fazer um modelo responder com base nos seus documentos e citar de onde tirou a resposta. Essa técnica se chama RAG: antes de responder, o sistema busca os trechos mais parecidos com a pergunta.

## Pré-requisitos

- Uma conta AWS e um usuário do IAM com permissão de administrador. O usuário raiz não consegue criar bases de conhecimento.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.
- O lab usa o **S3 Vectors**, que cobra por uso. Outros bancos de vetores podem cobrar por hora mesmo parados.

## Etapa: Enviar os documentos

Os textos falam de uma empresa inventada. Assim fica claro que a resposta veio dos documentos, e não do que o modelo já sabia.

### Console

1. No **S3**, crie o bucket `lab-documentos-` seguido do número da sua conta.
2. Crie no computador os dois arquivos da aba CLI e envie para o bucket.

### CLI

```bash
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export DOCS="lab-documentos-$ACCOUNT_ID"
aws s3 mb "s3://$DOCS" --region us-east-1

cat > trocas.txt <<'EOF'
Política de trocas da Padaria Nuvem
O cliente pode trocar um bolo em até 2 horas depois da retirada, com o cupom.
Pães não têm troca. Encomendas canceladas com 3 dias de antecedência recebem reembolso total.
EOF
cat > entregas.txt <<'EOF'
Entregas da Padaria Nuvem
As entregas saem de terça a sábado, das 7h às 11h.
A taxa é de R$ 9 até 5 km. Pedidos acima de R$ 120 têm entrega grátis.
EOF
aws s3 cp trocas.txt "s3://$DOCS/"
aws s3 cp entregas.txt "s3://$DOCS/"
```

### Conferir

O bucket tem os arquivos `trocas.txt` e `entregas.txt`.

## Etapa: Criar o índice de vetores

Um modelo de embeddings transforma texto em uma lista de números. Textos com sentido parecido ficam próximos. O índice precisa ter a mesma dimensão do modelo: o Titan Text Embeddings V2 usa 1024.

### Console

1. O console cria o índice para você na próxima etapa, com a opção **Quick create a new vector store**.
2. Para conhecer o recurso, abra o **S3** e veja **Vector buckets** no menu.

### CLI

As duas chaves não filtráveis guardam o texto do trecho e os dados de controle do Bedrock.

```bash
export VETORES="lab-vetores-$ACCOUNT_ID"
aws s3vectors create-vector-bucket --vector-bucket-name "$VETORES"
aws s3vectors create-index --vector-bucket-name "$VETORES" --index-name documentos \
  --data-type float32 --dimension 1024 --distance-metric cosine \
  --metadata-configuration \
  'nonFilterableMetadataKeys=AMAZON_BEDROCK_TEXT,AMAZON_BEDROCK_METADATA'

export INDICE_ARN="arn:aws:s3vectors:us-east-1:$ACCOUNT_ID:bucket/$VETORES/index/documentos"
```

### Conferir

Na CLI, `aws s3vectors get-index --index-arn "$INDICE_ARN"` mostra a dimensão 1024.

## Etapa: Criar a base de conhecimento

A base liga os documentos, o modelo de embeddings e o índice.

### Console

1. No **Bedrock**, abra **Knowledge bases** e crie uma base com **vector store**.
2. Use o nome `lab-padaria` e deixe o Bedrock criar uma nova role.
3. Como fonte de dados, escolha **Amazon S3** e o bucket `lab-documentos-`.
4. Escolha o modelo **Titan Text Embeddings V2**.
5. Em **Vector store**, escolha **Quick create a new vector store** e **Amazon S3 Vectors**.
6. Revise e crie a base.

### CLI

Primeiro, a role que a base usa:

```bash
export EMBEDDINGS="arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v2:0"

cat > confianca.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "bedrock.amazonaws.com" },
      "Action": "sts:AssumeRole",
      "Condition": { "StringEquals": { "aws:SourceAccount": "$ACCOUNT_ID" } }
    }
  ]
}
EOF
cat > permissoes.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "bedrock:InvokeModel", "Resource": "$EMBEDDINGS" },
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::$DOCS" },
    { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::$DOCS/*" },
    {
      "Effect": "Allow",
      "Action": [
        "s3vectors:PutVectors",
        "s3vectors:GetVectors",
        "s3vectors:DeleteVectors",
        "s3vectors:QueryVectors",
        "s3vectors:GetIndex"
      ],
      "Resource": "$INDICE_ARN"
    }
  ]
}
EOF
aws iam create-role --role-name lab-padaria-role \
  --assume-role-policy-document file://confianca.json
aws iam put-role-policy --role-name lab-padaria-role \
  --policy-name base-de-conhecimento --policy-document file://permissoes.json
sleep 15 # a role leva alguns segundos para valer
```

Depois, a base e a fonte de dados:

```bash
export KB_ID=$(aws bedrock-agent create-knowledge-base --name lab-padaria \
  --role-arn "arn:aws:iam::$ACCOUNT_ID:role/lab-padaria-role" \
  --knowledge-base-configuration "{
    \"type\": \"VECTOR\",
    \"vectorKnowledgeBaseConfiguration\": { \"embeddingModelArn\": \"$EMBEDDINGS\" }
  }" \
  --storage-configuration "{
    \"type\": \"S3_VECTORS\",
    \"s3VectorsConfiguration\": { \"indexArn\": \"$INDICE_ARN\" }
  }" \
  --query knowledgeBase.knowledgeBaseId --output text)

export FONTE_ID=$(aws bedrock-agent create-data-source --knowledge-base-id "$KB_ID" \
  --name documentos --data-source-configuration "{
    \"type\": \"S3\",
    \"s3Configuration\": { \"bucketArn\": \"arn:aws:s3:::$DOCS\" }
  }" \
  --query dataSource.dataSourceId --output text)
echo "$KB_ID $FONTE_ID"
```

### Conferir

A base `lab-padaria` aparece como **Available**. Na CLI, o comando mostra os dois identificadores.

## Etapa: Sincronizar os documentos

A sincronização lê os arquivos, divide em trechos, calcula os vetores e grava no índice. Ela não é automática: repita sempre que os documentos mudarem.

### Console

1. Abra a base e selecione a fonte de dados.
2. Clique em **Sync** e espere terminar.

### CLI

```bash
JOB_ID=$(aws bedrock-agent start-ingestion-job --knowledge-base-id "$KB_ID" \
  --data-source-id "$FONTE_ID" --query ingestionJob.ingestionJobId --output text)
sleep 30
aws bedrock-agent get-ingestion-job --knowledge-base-id "$KB_ID" \
  --data-source-id "$FONTE_ID" --ingestion-job-id "$JOB_ID" \
  --query 'ingestionJob.[status,statistics]'
```

### Conferir

O estado é `COMPLETE`, com 2 documentos indexados. Se ainda for `IN_PROGRESS`, espere e consulte de novo.

## Etapa: Perguntar e ver as fontes

Primeiro veja só a busca, sem resposta escrita. Quando uma resposta sai errada, esse teste mostra se o problema está na busca ou no modelo.

### Console

1. Na base, clique em **Test knowledge base**.
2. Escolha a opção que só busca e pergunte: `Posso trocar um bolo?`
3. Mude para a opção que busca e responde, com o modelo **Nova Micro**.
4. Pergunte de novo e abra os detalhes das fontes citadas.

### CLI

```bash
aws bedrock-agent-runtime retrieve --knowledge-base-id "$KB_ID" \
  --retrieval-query '{"text": "Posso trocar um bolo?"}' \
  --query 'retrievalResults[].[score,content.text]'

for PERGUNTA in "Posso trocar um bolo?" "Qual o valor do frete para 3 km?" "Vocês vendem café?"; do
  aws bedrock-agent-runtime retrieve-and-generate \
    --input "$(jq -nc --arg t "$PERGUNTA" '{text: $t}')" \
    --retrieve-and-generate-configuration "{
      \"type\": \"KNOWLEDGE_BASE\",
      \"knowledgeBaseConfiguration\": {
        \"knowledgeBaseId\": \"$KB_ID\",
        \"modelArn\": \"arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-micro-v1:0\"
      }
    }" \
    --query '[output.text, citations[].retrievedReferences[].location.s3Location.uri]'
done
```

### Conferir

As duas primeiras respostas usam os documentos e citam o arquivo certo. A terceira precisa dizer que não encontrou a informação, já que nenhum documento fala de café.

## Limpeza

Apague a base antes do índice, para que ela consiga remover os vetores.

### Console

1. No **Bedrock**, apague a base `lab-padaria`.
2. No **S3**, em **Vector buckets**, apague o índice e o bucket de vetores criados para ela.
3. Esvazie e apague o bucket `lab-documentos-`.
4. No **IAM**, apague a role criada para a base.

### CLI

```bash
aws bedrock-agent delete-data-source --knowledge-base-id "$KB_ID" --data-source-id "$FONTE_ID"
sleep 20
aws bedrock-agent delete-knowledge-base --knowledge-base-id "$KB_ID"

aws s3vectors delete-index --index-arn "$INDICE_ARN"
aws s3vectors delete-vector-bucket --vector-bucket-name "$VETORES"
aws s3 rb "s3://$DOCS" --force
aws iam delete-role-policy --role-name lab-padaria-role --policy-name base-de-conhecimento
aws iam delete-role --role-name lab-padaria-role
```

## Fontes

- [Criar uma base de conhecimento](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base-create.html)
- [S3 Vectors com o Bedrock Knowledge Bases](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors-bedrock-kb.html)
- [Permissões da role da base](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-permissions.html)
