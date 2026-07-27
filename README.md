# Inventory Management Web

Interface React para visualizar e testar os fluxos do projeto `inventory-management-api`.

Nesta etapa a aplicação não realiza chamadas HTTP. Produtos, movimentações, caixas, vendas e fechamentos são persistidos no `localStorage` do navegador por meio de uma camada local que reproduz as principais regras do backend.

## Funcionalidades locais

- cadastro, edição e ativação/inativação de produtos;
- consulta de produto no PDV por SKU ou GTIN;
- entradas e saídas de estoque persistidas;
- abertura de apenas um caixa por vez;
- venda vinculada obrigatoriamente ao caixa aberto;
- baixa de estoque e movimentação automática ao vender;
- fechamento consolidado por PIX, dinheiro, débito e crédito;
- histórico de vendas e fechamentos;
- Dashboard sincronizado com os dados persistidos.

## Executar

```bash
npm install
npm run dev
```

Validações disponíveis:

```bash
npm run lint
npm run build
```

Os dados ficam armazenados somente no navegador e podem ser apagados ao limpar os dados do site.

## Plano de evolução do sistema

Este roteiro foi criado a partir do estado atual do projeto `inventory-management-api`.
A ideia é evoluir o sistema em etapas pequenas, sem adicionar tecnologias avançadas antes de a base estar estável.

### O que o backend já possui

- cadastro, consulta, edição e alteração de status de produtos;
- consulta de produtos por SKU ou GTIN;
- registro e histórico paginado de movimentações de estoque;
- entrada e saída de estoque;
- registro de vendas com vários itens;
- pagamentos em dinheiro, PIX, débito e crédito;
- cálculo de total e troco;
- baixa automática do estoque após uma venda;
- abertura de apenas um caixa por vez;
- vínculo das vendas ao caixa aberto;
- fechamento e histórico de caixas;
- DTOs para entrada e saída de dados;
- validações com Jakarta Validation;
- tratamento centralizado de várias exceções;
- persistência com PostgreSQL e JPA;
- versionamento do banco de dados com Flyway.

Isso significa que as principais regras de negócio já existem. O trabalho restante é principalmente deixar a aplicação mais segura, confiável, documentada e fácil de conectar ao front.

### Níveis usados no roteiro

- **Muito fácil:** alteração pequena e isolada.
- **Fácil:** exige algumas classes, mas utiliza conceitos que já existem no projeto.
- **Intermediário:** deve ser dividido em vários commits pequenos.
- **Opcional:** pode ser estudado depois que o sistema principal estiver funcionando.

## Etapa 1 — Corrigir e estabilizar a base

Faça esta etapa antes de adicionar Spring Security.

### 1. Testar as migrations em um banco vazio

**Nível:** Fácil

A migration `V4_update_name_column_sale_createdAt.sql` tenta renomear a coluna `create_at`, mas a migration `V2` já cria essa coluna como `created_at`.

Passos:

1. Crie um banco PostgreSQL vazio somente para teste.
2. Configure `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`.
3. Inicie a API e deixe o Flyway executar todas as migrations.
4. Corrija a `V4` caso a criação do banco pare nesse ponto.
5. Repita o teste até todas as migrations funcionarem do início ao fim.

Se essas migrations já foram usadas em outro banco importante, faça um backup antes de alterar qualquer arquivo do Flyway.

**Concluído quando:** outra pessoa consegue criar um banco vazio e iniciar o projeto sem corrigir SQL manualmente.

### 2. Melhorar as validações dos DTOs

**Nível:** Muito fácil

Passos:

1. Troque o `@Min` aplicado ao GTIN por uma validação própria para texto, como `@Size` e `@Pattern`.
2. Valide o preço com `@Positive`.
3. Garanta que quantidades nunca sejam nulas, iguais a zero ou negativas.
4. Defina se a observação da movimentação é obrigatória.
5. Se ela for opcional, não execute `toUpperCase()` quando o valor for nulo.
6. Aplique validações equivalentes no DTO de atualização de produto.

**Concluído quando:** dados inválidos retornam erro `400` e não causam erro interno `500`.

### 3. Padronizar os erros de validação

**Nível:** Fácil

O `GlobalExceptionHandler` já trata várias regras de negócio. O próximo passo é tratar também erros comuns do Spring.

Adicione tratamento para:

- campos inválidos enviados ao `@Valid`;
- JSON malformado;
- enum inexistente;
- parâmetro de URL com tipo incorreto;
- erro inesperado, sem devolver detalhes internos da aplicação.

Uma resposta pode seguir este formato:

```json
{
  "timestamp": "2026-07-23T10:00:00",
  "status": 400,
  "error": "Bad Request",
  "message": "O campo price deve ser maior que zero",
  "path": "/products"
}
```

**Concluído quando:** todos os endpoints devolvem erros com o mesmo formato.

### 4. Padronizar os endpoints do caixa

**Nível:** Fácil

Hoje a abertura e o fechamento usam caminhos diferentes, e o endpoint de fechamento recebe um `id` que não é utilizado pelo serviço.

Passos:

1. Escolha um único padrão, por exemplo `/cash-registers`.
2. Defina claramente se o fechamento recebe o ID do caixa ou fecha sempre o caixa atual.
3. Adicione `GET /cash-registers/current` para consultar o caixa aberto.
4. Adicione `GET /cash-registers/{id}` para consultar um caixa específico.
5. Defina se um caixa sem vendas pode ou não ser fechado.
6. Inclua `cashRegisterId` na resposta de uma venda.

**Concluído quando:** o front consegue descobrir o caixa atual sem tentar abrir um novo caixa.

### 5. Configurar CORS

**Nível:** Muito fácil

Durante o desenvolvimento, permita chamadas apenas do endereço do front, normalmente:

```text
http://localhost:5173
```

Não use liberação para qualquer origem junto com credenciais.

**Concluído quando:** o navegador consegue chamar a API sem bloquear a requisição por CORS.

## Etapa 2 — Adicionar testes aos poucos

**Nível:** Fácil a intermediário

O projeto possui somente o teste de carregamento do contexto. Não tente testar tudo de uma vez.

Ordem sugerida:

1. Teste os métodos da entidade `Product`, como entrada e saída de estoque.
2. Teste `ProductService` usando Mockito.
3. Teste `StockMovementService`.
4. Teste uma venda com estoque suficiente.
5. Teste uma venda sem estoque.
6. Teste a abertura de dois caixas ao mesmo tempo.
7. Teste o fechamento do caixa.
8. Depois disso, crie testes de controller com MockMvc.

Comece com três cenários para cada regra:

- caminho de sucesso;
- dado inválido;
- recurso não encontrado ou conflito.

Não é necessário começar com Testcontainers. Ele pode ser estudado depois que os testes unitários estiverem claros.

**Concluído quando:** as principais regras podem ser alteradas com segurança e `mvn test` detecta regressões.

## Etapa 3 — Documentação e logs

### 1. Documentação automática com Swagger

**Nível:** Fácil

Passos:

1. Adicione a dependência do Springdoc OpenAPI compatível com a versão do Spring Boot.
2. Inicie o projeto e abra o Swagger UI.
3. Organize os endpoints por grupos: Produtos, Estoque, Vendas e Caixa.
4. Documente os códigos `200`, `201`, `400`, `404` e `409`.
5. Adicione exemplos de requisição aos DTOs principais.
6. Quando implementar JWT, adicione o botão `Authorize` ao Swagger.

**Concluído quando:** é possível entender e testar a API pelo navegador sem abrir os controllers.

### 2. Documentação escrita da API

**Nível:** Muito fácil

No README do backend, documente:

- objetivo do projeto;
- tecnologias utilizadas;
- requisitos: JDK 21 e PostgreSQL;
- variáveis `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`;
- como iniciar a aplicação;
- como executar os testes;
- endereço do Swagger;
- fluxo completo: abrir caixa, movimentar estoque, vender e fechar caixa.

Swagger explica cada endpoint. O README explica como instalar e usar o projeto.

### 3. Logs importantes

**Nível:** Fácil

Use o SLF4J que já faz parte do ecossistema Spring.

Registre logs para:

- produto criado ou atualizado;
- movimentação de estoque realizada;
- caixa aberto e fechado;
- venda concluída;
- tentativa de operação inválida;
- erro inesperado.

Não registre:

- senhas;
- token JWT completo;
- dados sensíveis;
- corpo inteiro de todas as requisições.

Use `INFO` para operações normais, `WARN` para regras rejeitadas e `ERROR` para falhas inesperadas.

**Concluído quando:** é possível acompanhar um fluxo de venda pelo terminal sem usar vários `System.out.println`.

## Etapa 4 — Funcionalidades simples que deixam o sistema mais completo

Implemente uma funcionalidade por vez.

### Prioridade alta

- busca de produtos por nome, SKU ou GTIN;
- filtro de produtos por status e categoria;
- filtro de movimentações por produto, tipo e período;
- filtro de vendas por período e forma de pagamento;
- endpoint de produtos com estoque baixo;
- resumo do caixa atual por forma de pagamento;
- totais do Dashboard: quantidade de produtos, estoque total e vendas do dia.

### Prioridade média

- histórico de caixas por período;
- relatório simples de produtos mais vendidos;
- relatório de faturamento diário;
- cadastro de categorias no banco, caso as categorias deixem de ser fixas;
- cancelamento de venda com devolução automática ao estoque.

O cancelamento de venda é o item mais trabalhoso dessa lista. Faça somente depois de ter testes para venda e estoque.

## Etapa 5 — Spring Security e login com JWT

**Nível:** Intermediário

Não implemente toda a segurança em um único commit. Use esta ordem:

### 1. Criar usuários e perfis

1. Crie a entidade `User`.
2. Use campos simples: `id`, `name`, `email`, `password`, `role` e `active`.
3. Crie uma migration do Flyway para a tabela de usuários.
4. Comece com apenas dois perfis:
   - `ADMIN`;
   - `OPERATOR`.

### 2. Proteger as senhas

1. Adicione um `PasswordEncoder`.
2. Use BCrypt.
3. Salve apenas a senha criptografada.
4. Nunca devolva a senha no DTO de resposta.

### 3. Criar o login

1. Crie `POST /auth/login`.
2. Receba e-mail e senha.
3. Valide as credenciais com o Spring Security.
4. Primeiro faça o login funcionar; depois adicione o JWT.

### 4. Gerar o JWT

1. Crie um serviço responsável somente por gerar e validar tokens.
2. Coloque no token apenas o identificador do usuário e o perfil.
3. Guarde o segredo em variável de ambiente.
4. Defina um tempo de expiração curto e compreensível.

### 5. Validar o token

1. Crie um filtro executado uma vez por requisição.
2. Leia o cabeçalho `Authorization`.
3. Aceite o formato `Bearer TOKEN`.
4. Valide o token.
5. Carregue o usuário autenticado no contexto do Spring Security.

### 6. Definir permissões

Comece com regras simples:

- login e Swagger: públicos;
- consultas: `ADMIN` e `OPERATOR`;
- vendas e movimentações: `ADMIN` e `OPERATOR`;
- criação de usuários e alterações administrativas: somente `ADMIN`.

### 7. Testar a segurança

Teste pelo menos:

- login correto;
- senha incorreta;
- requisição sem token;
- token inválido;
- token expirado;
- operador tentando acessar uma função de administrador.

**Concluído quando:** nenhum endpoint protegido aceita requisição sem um JWT válido.

## Etapa 6 — Conectar este front à API

Faça a integração tela por tela, mantendo o `localStorage` como referência até cada fluxo funcionar.

Ordem sugerida:

1. Crie a variável `VITE_API_URL`.
2. Crie uma pequena camada para centralizar as chamadas HTTP.
3. Integre primeiro a listagem de produtos.
4. Depois integre cadastro e edição de produtos.
5. Integre as movimentações de estoque.
6. Integre abertura e consulta do caixa atual.
7. Integre o PDV e o histórico de vendas.
8. Integre o fechamento do caixa.
9. Implemente login e armazenamento do token por último.
10. Adicione estados de carregamento, sucesso e erro em todas as telas.

**Concluído quando:** atualizar a página não depende mais do `localStorage` para recuperar os dados do negócio.

## Etapa 7 — Melhorias opcionais

Deixe estes itens para depois que API, testes, documentação e segurança estiverem funcionando:

- perfis separados para desenvolvimento e produção;
- Docker Compose para API e PostgreSQL;
- endpoint de saúde com Spring Boot Actuator;
- pipeline simples no GitHub Actions para executar os testes;
- deploy do backend e do banco;
- renovação de token;
- recuperação de senha.

## O que não precisa ser adicionado agora

Estas tecnologias aumentariam bastante a dificuldade sem resolver uma necessidade atual do projeto:

- microsserviços;
- Kafka ou RabbitMQ;
- Kubernetes;
- Redis;
- Elasticsearch;
- login social com OAuth;
- vários níveis complexos de permissão;
- observabilidade com várias ferramentas externas.

Um monólito Spring Boot bem organizado, testado e documentado já é um excelente projeto para buscar a primeira vaga.

## Próximos cinco commits sugeridos

1. `fix(database): corrigir execução das migrations em banco vazio`
2. `fix(validation): melhorar validações e respostas de erro`
3. `feat(cash-register): consultar caixa atual e padronizar endpoints`
4. `test(product): adicionar primeiros testes unitários`
5. `docs(api): adicionar Swagger, logs básicos e README do backend`

Depois desses commits, comece a segurança dividindo usuários, login, JWT e permissões em commits separados.

## Quando considerar o sistema completo

Para a primeira versão, o sistema estará completo quando:

- o banco puder ser criado do zero;
- as principais regras tiverem testes;
- os erros seguirem um padrão;
- a API estiver documentada;
- os fluxos importantes tiverem logs;
- usuários conseguirem entrar com login e JWT;
- as permissões básicas estiverem funcionando;
- o front consumir a API;
- produtos, estoque, caixa e vendas funcionarem do início ao fim.
