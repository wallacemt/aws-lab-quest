## Objetivo

Colocar uma aplicação no ar em duas zonas de disponibilidade, com os servidores fora do alcance da internet. O balanceador recebe os visitantes e o Auto Scaling repõe um servidor quando ele falha.

## Pré-requisitos

- Uma conta AWS e um usuário com permissão de administrador.
- Os nomes de botões seguem o console em inglês, na região **us-east-1**. Os comandos foram escritos para o **AWS CloudShell**.
- Se a sessão do CloudShell reiniciar, rode de novo as linhas que definem variáveis.
- **Este lab cobra por hora** enquanto o balanceador e os servidores existirem. Reserve tempo para ir até a limpeza.

## Etapa: Criar a rede

São quatro sub-redes: uma pública e uma privada em cada zona. O que torna uma sub-rede pública é a rota para o internet gateway, não o nome.

A aplicação deste lab usa só o que já vem no Amazon Linux, então os servidores não precisam de NAT gateway. Isso reduz o custo.

### Console

1. Abra a **VPC**, clique em **Create VPC** e escolha **VPC and more**.
2. Use o nome `lab-rede` e o bloco `10.0.0.0/16`.
3. Escolha 2 zonas de disponibilidade, 2 sub-redes públicas e 2 privadas.
4. Em **NAT gateways** e em **VPC endpoints**, escolha **None**.
5. Clique em **Create VPC**.

### CLI

```bash
export VPC_ID=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 \
  --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=lab-rede}]' \
  --query Vpc.VpcId --output text)

criar_subrede() {
  aws ec2 create-subnet --vpc-id "$VPC_ID" --cidr-block "$1" --availability-zone "$2" \
    --tag-specifications "ResourceType=subnet,Tags=[{Key=Name,Value=$3}]" \
    --query Subnet.SubnetId --output text
}
export PUB_A=$(criar_subrede 10.0.0.0/24 us-east-1a lab-publica-a)
export PUB_B=$(criar_subrede 10.0.1.0/24 us-east-1b lab-publica-b)
export PRIV_A=$(criar_subrede 10.0.10.0/24 us-east-1a lab-privada-a)
export PRIV_B=$(criar_subrede 10.0.11.0/24 us-east-1b lab-privada-b)

export IGW_ID=$(aws ec2 create-internet-gateway \
  --query InternetGateway.InternetGatewayId --output text)
aws ec2 attach-internet-gateway --internet-gateway-id "$IGW_ID" --vpc-id "$VPC_ID"

export ROTAS=$(aws ec2 create-route-table --vpc-id "$VPC_ID" \
  --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id "$ROTAS" \
  --destination-cidr-block 0.0.0.0/0 --gateway-id "$IGW_ID"
aws ec2 associate-route-table --route-table-id "$ROTAS" --subnet-id "$PUB_A"
aws ec2 associate-route-table --route-table-id "$ROTAS" --subnet-id "$PUB_B"
```

### Conferir

No mapa de recursos da VPC, só as sub-redes públicas têm rota para o internet gateway.

## Etapa: Definir quem fala com quem

O grupo dos servidores não libera um endereço, e sim o grupo do balanceador. Assim a regra continua certa quando os servidores mudam.

### Console

1. Em **Security groups**, crie `lab-balanceador` na VPC `lab-rede`, com entrada **HTTP** a partir de `0.0.0.0/0`.
2. Crie `lab-servidores` na mesma VPC, com entrada **HTTP** e a origem apontando para o grupo `lab-balanceador`.

### CLI

```bash
export SG_ALB=$(aws ec2 create-security-group --group-name lab-balanceador \
  --description "Entrada publica" --vpc-id "$VPC_ID" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id "$SG_ALB" \
  --protocol tcp --port 80 --cidr 0.0.0.0/0

export SG_APP=$(aws ec2 create-security-group --group-name lab-servidores \
  --description "So o balanceador entra" --vpc-id "$VPC_ID" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id "$SG_APP" \
  --protocol tcp --port 80 --source-group "$SG_ALB"
```

### Conferir

A regra de entrada de `lab-servidores` mostra o grupo do balanceador como origem.

## Etapa: Criar o modelo dos servidores

O modelo de lançamento guarda a receita de um servidor. O script abaixo cria uma página que mostra qual instância respondeu e exige a versão 2 do serviço de metadados, mais segura.

### Console

1. No **EC2**, em **Launch templates**, clique em **Create launch template**.
2. Use o nome `lab-modelo`, a imagem **Amazon Linux 2023** de 64 bits (x86) e o tipo `t3.micro`.
3. Não inclua par de chaves nem sub-rede. Selecione o grupo `lab-servidores`.
4. Em **Advanced details**, coloque **Metadata version** em **V2 only** e cole o script em **User data**.

```bash
#!/bin/bash
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token \
  -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
ID=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" \
  http://169.254.169.254/latest/meta-data/instance-id)
mkdir -p /srv/site && cd /srv/site
echo "<h1>Respondido por $ID</h1>" > index.html
nohup python3 -m http.server 80 > /var/log/site.log 2>&1 &
```

### CLI

```bash
cat > inicio.sh <<'EOF'
#!/bin/bash
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token \
  -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
ID=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" \
  http://169.254.169.254/latest/meta-data/instance-id)
mkdir -p /srv/site && cd /srv/site
echo "<h1>Respondido por $ID</h1>" > index.html
nohup python3 -m http.server 80 > /var/log/site.log 2>&1 &
EOF

export AMI=$(aws ssm get-parameter \
  --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
  --query Parameter.Value --output text)

cat > modelo.json <<EOF
{
  "ImageId": "$AMI",
  "InstanceType": "t3.micro",
  "SecurityGroupIds": ["$SG_APP"],
  "MetadataOptions": { "HttpTokens": "required" },
  "UserData": "$(base64 -w0 inicio.sh)"
}
EOF
aws ec2 create-launch-template --launch-template-name lab-modelo \
  --launch-template-data file://modelo.json
```

### Conferir

O modelo `lab-modelo` aparece com a versão 1.

## Etapa: Criar o balanceador

O balanceador fica nas sub-redes públicas e entrega os pedidos ao grupo de destino, que testa a saúde de cada servidor.

### Console

1. No **EC2**, em **Target groups**, crie `lab-destino` do tipo **Instances**, **HTTP** na porta 80, na VPC `lab-rede`. Não registre nenhuma instância.
2. Em **Load balancers**, crie um **Application Load Balancer** chamado `lab-balanceador`, do tipo **Internet-facing**.
3. Selecione a VPC `lab-rede`, as duas sub-redes públicas e só o grupo de segurança `lab-balanceador`.
4. No **Listener** HTTP da porta 80, escolha `lab-destino`.

### CLI

```bash
export TG_ARN=$(aws elbv2 create-target-group --name lab-destino \
  --protocol HTTP --port 80 --vpc-id "$VPC_ID" \
  --health-check-interval-seconds 10 --healthy-threshold-count 2 \
  --query 'TargetGroups[0].TargetGroupArn' --output text)
export ALB_ARN=$(aws elbv2 create-load-balancer --name lab-balanceador \
  --subnets "$PUB_A" "$PUB_B" --security-groups "$SG_ALB" \
  --query 'LoadBalancers[0].LoadBalancerArn' --output text)
aws elbv2 create-listener --load-balancer-arn "$ALB_ARN" --protocol HTTP --port 80 \
  --default-actions "Type=forward,TargetGroupArn=$TG_ARN"
aws elbv2 wait load-balancer-available --load-balancer-arns "$ALB_ARN"
```

### Conferir

O balanceador está **Active**. O endereço dele ainda responde com erro 503, porque não há servidores.

## Etapa: Ligar o Auto Scaling

Com a verificação de saúde do tipo **ELB**, o grupo troca também o servidor que está ligado mas parou de responder. A regra de escala mantém a CPU média perto de 50%.

### Console

1. No **EC2**, em **Auto Scaling groups**, crie `lab-grupo` com o modelo `lab-modelo`.
2. Escolha a VPC `lab-rede` e as duas sub-redes **privadas**.
3. Em **Load balancing**, ligue ao grupo de destino `lab-destino` e ative a verificação de saúde do **Elastic Load Balancing**.
4. Use capacidade desejada 2, mínima 2 e máxima 4.
5. Ative **Target tracking scaling policy** com CPU média em 50.

### CLI

```bash
aws autoscaling create-auto-scaling-group --auto-scaling-group-name lab-grupo \
  --launch-template 'LaunchTemplateName=lab-modelo,Version=$Latest' \
  --min-size 2 --desired-capacity 2 --max-size 4 \
  --vpc-zone-identifier "$PRIV_A,$PRIV_B" \
  --target-group-arns "$TG_ARN" \
  --health-check-type ELB --health-check-grace-period 90

aws autoscaling put-scaling-policy --auto-scaling-group-name lab-grupo \
  --policy-name cpu-em-50 --policy-type TargetTrackingScaling \
  --target-tracking-configuration '{
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ASGAverageCPUUtilization"
    },
    "TargetValue": 50
  }'

aws elbv2 wait target-in-service --target-group-arn "$TG_ARN"
export ALB_DNS=$(aws elbv2 describe-load-balancers --load-balancer-arns "$ALB_ARN" \
  --query 'LoadBalancers[0].DNSName' --output text)
for i in 1 2 3 4; do curl -s "http://$ALB_DNS"; done
```

### Conferir

O grupo de destino mostra 2 servidores **Healthy**. Recarregando o endereço do balanceador, o identificador da instância alterna.

## Etapa: Derrubar um servidor de propósito

### Console

1. Em **Instances**, selecione uma das instâncias do grupo e escolha **Terminate**.
2. Continue recarregando o endereço do balanceador.
3. No grupo `lab-grupo`, aba **Activity**, veja a nova instância sendo criada.

### CLI

```bash
VITIMA=$(aws autoscaling describe-auto-scaling-groups \
  --auto-scaling-group-names lab-grupo \
  --query 'AutoScalingGroups[0].Instances[0].InstanceId' --output text)
aws ec2 terminate-instances --instance-ids "$VITIMA"

for i in $(seq 1 12); do curl -s -m 5 "http://$ALB_DNS"; sleep 10; done

aws autoscaling describe-scaling-activities --auto-scaling-group-name lab-grupo \
  --max-items 4 --query 'Activities[].[StartTime,Description]' --output table
```

### Conferir

O site continua respondendo pelo outro servidor, talvez com uma ou duas falhas no começo. Em poucos minutos o grupo volta a ter 2 instâncias.

## Limpeza

Siga a ordem: a VPC só pode ser apagada quando nada mais a usa.

### Console

1. Apague o Auto Scaling group `lab-grupo` e espere as instâncias terminarem.
2. Apague o balanceador `lab-balanceador` e depois o grupo de destino `lab-destino`.
3. Apague o modelo `lab-modelo`.
4. Espere alguns minutos e apague a VPC `lab-rede`. O console remove junto as sub-redes, as rotas, os grupos de segurança e o internet gateway.

### CLI

```bash
aws autoscaling delete-auto-scaling-group --auto-scaling-group-name lab-grupo --force-delete
aws elbv2 delete-load-balancer --load-balancer-arn "$ALB_ARN"
aws elbv2 wait load-balancers-deleted --load-balancer-arns "$ALB_ARN"
aws elbv2 delete-target-group --target-group-arn "$TG_ARN"
aws ec2 delete-launch-template --launch-template-name lab-modelo

INSTANCIAS=$(aws ec2 describe-instances \
  --filters "Name=vpc-id,Values=$VPC_ID" "Name=instance-state-name,Values=running,shutting-down" \
  --query 'Reservations[].Instances[].InstanceId' --output text)
[ -n "$INSTANCIAS" ] && aws ec2 wait instance-terminated --instance-ids $INSTANCIAS
```

Espere uns 2 minutos, para o balanceador soltar as interfaces de rede, e apague a rede:

```bash
aws ec2 delete-security-group --group-id "$SG_APP"
aws ec2 delete-security-group --group-id "$SG_ALB"
for SUBREDE in "$PUB_A" "$PUB_B" "$PRIV_A" "$PRIV_B"; do
  aws ec2 delete-subnet --subnet-id "$SUBREDE"
done
aws ec2 delete-route-table --route-table-id "$ROTAS"
aws ec2 detach-internet-gateway --internet-gateway-id "$IGW_ID" --vpc-id "$VPC_ID"
aws ec2 delete-internet-gateway --internet-gateway-id "$IGW_ID"
aws ec2 delete-vpc --vpc-id "$VPC_ID"
```

## Fontes

- [Auto Scaling com balanceador](https://docs.aws.amazon.com/autoscaling/ec2/userguide/tutorial-ec2-auto-scaling-load-balancer.html)
- [Servidores em sub-redes privadas](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-example-private-subnets-nat.html)
- [Serviço de metadados da instância](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configuring-instance-metadata-service.html)
