# DevOpsAcademy

Projeto integrador desenvolvido como trabalho de conclusão do curso de **DevOps**.

O **DevOpsAcademy** é uma plataforma colaborativa criada pela equipe para colocar em prática os principais conceitos, processos e ferramentas da cultura DevOps: colaboração entre profissionais, automação de tarefas, integração contínua, entrega contínua, infraestrutura como código, conteinerização e monitoramento.

## 🎯 Objetivo do projeto

O objetivo principal é desenvolver uma solução real em ambiente colaborativo, aplicando na prática os conhecimentos adquiridos durante o curso.

O projeto busca:

- Desenvolver habilidades de trabalho em equipe em um ambiente organizado por responsabilidades e fluxos de contribuição;
- Compreender o ciclo completo de desenvolvimento, integração, entrega e manutenção de software;
- Aplicar práticas de **Integração Contínua (CI)** e **Entrega Contínua (CD)**;
- Automatizar a construção, validação e implantação da aplicação;
- Utilizar conteinerização para padronizar os ambientes de desenvolvimento e produção;
- Integrar frontend, backend, banco de dados e infraestrutura em uma única solução;
- Estimular o uso de boas práticas de versionamento, segurança, documentação e monitoramento;
- Demonstrar o aprendizado técnico adquirido durante o curso por meio de um projeto prático de conclusão.

## 👥 Equipe

Este projeto foi desenvolvido em grupo por:

| Integrante      | Função no projeto    |
| --------------- | -------------------- |
| Pedro Ezequiel  | Líder da equipe      |
| Lívia Christina | Integrante da equipe |
| Luan Estrela    | Integrante da equipe |
| Daniel          | Integrante da equipe |
| João Gabriel    | Integrante da equipe |
| Elder Fabiano   | Integrante da equipe |
| Jamilly         | Integrante da equipe |

A liderança do projeto está sob a responsabilidade de **Pedro Ezequiel**. A equipe trabalha de forma colaborativa, compartilhando conhecimentos e participando da evolução do frontend, backend, banco de dados, infraestrutura e automações.

## 💡 Sobre a solução

A plataforma tem como finalidade centralizar o gerenciamento de aplicações e seus processos de implantação. Ela integra uma interface web com uma API e um banco de dados, permitindo o cadastro de aplicações, o gerenciamento de variáveis de ambiente, o acompanhamento de implantações e auditorias e a realização de operações relacionadas ao ciclo de deploy.

## 🛠️ Tecnologias utilizadas

- **Frontend:** Next.js, React e Tailwind CSS
- **Backend:** NestJS e TypeScript
- **Banco de dados:** PostgreSQL
- **ORM:** Prisma
- **Conteinerização:** Docker e Docker Compose
- **Versionamento:** Git e GitHub
- **Integração e entrega:** GitHub Actions
- **Documentação da API:** Swagger/OpenAPI
- **Testes:** Vitest
- **Monitoramento:** Prometheus e Grafana

## 🗂️ Estrutura do projeto

```text
DevOpsAcademy/
├── backend/          # API, regras de negócio e acesso ao banco
├── frontend/         # Interface web da plataforma
├── infra/            # Recursos e configurações de infraestrutura
├── docs/             # Documentação geral do projeto
├── docker-compose.yaml
└── README.md
```

## 🚀 Executando o projeto

### Pré-requisitos

- Git
- Docker
- Docker Compose
- Node.js

### Subindo os serviços com Docker

Na raiz do projeto, execute:

```bash
docker compose --env-file backend/.env up --build
```

Os principais serviços ficam disponíveis em:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`
- Documentação da API: `http://localhost:3001/docs`

### Desenvolvimento local

Backend:

```bash
cd backend
npm install
npm run start:dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```
# Terraform (opcional)

Estrutura base para a infraestrutura na Railway. Ainda não cria recursos.

1. Copie `terraform.tfvars.example` para `terraform.tfvars`
2. Preencha `railway_token` com o seu token
3. Rode `terraform init` e `terraform validate`

Nunca faça commit do `terraform.tfvars` nem dos arquivos de state.

## 🧪 Qualidade e colaboração

O projeto adota práticas voltadas à qualidade e à organização do trabalho, incluindo:

- Desenvolvimento em branches;
- Revisão por Pull Request;
- Commits organizados;
- Execução de testes automatizados;
- Validação por pipeline de CI;
- Separação das responsabilidades entre frontend, backend, banco e infraestrutura;
- Documentação dos processos e das decisões técnicas.

Mais detalhes sobre o fluxo de branches e integração contínua estão disponíveis em [BRANCHES-E-CI.md](BRANCHES-E-CI.md).

## 📚 Contexto acadêmico

Este projeto foi desenvolvido como trabalho de **final de curso do curso de DevOps**. Além de exercitar tecnologias específicas, a atividade representa um estudo completo de trabalho em equipe, comunicação técnica, organização de projetos e aplicação prática da cultura DevOps.

## 📖 Documentação adicional

- [Guia de arquitetura e contribuição](guia_de_arquitetura_e_contribui_o.md)
- [Próximos passos](docs/PROXIMOS-PASSOS.md)
- [Documentação do backend](backend/README.md)
