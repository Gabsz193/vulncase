export interface OwaspCategoryGuide {
  code: string;
  key: string; // matches OWASP_TOP_10 values in catalog.ts
  title: string;
  summary: string;
  defaultCwe: string;
  cwes: string[];
  practices: string[];
}

export const OWASP_TOP_10_GUIDE: OwaspCategoryGuide[] = [
  {
    code: "A01:2021",
    key: "A01:2021 - Broken Access Control",
    title: "Broken Access Control",
    summary:
      "Falhas na restrição do que usuários autenticados podem acessar ou executar, permitindo escalação de privilégios ou acesso a dados de terceiros (IDOR).",
    defaultCwe: "CWE-639 - Authorization Bypass Through User-Controlled Key (IDOR)",
    cwes: ["CWE-639", "CWE-284", "CWE-285", "CWE-352"],
    practices: [
      "Negar acesso por padrão (deny by default) em todas as rotas protegidas.",
      "Validar ownership do recurso no servidor (nunca confiar apenas no ID enviado pelo cliente).",
      "Aplicar RBAC/ABAC centralizado em middleware e desabilitar listagem de diretórios.",
    ],
  },
  {
    code: "A02:2021",
    key: "A02:2021 - Cryptographic Failures",
    title: "Cryptographic Failures",
    summary:
      "Exposição de dados sensíveis em trânsito ou em repouso devido à ausência de criptografia, algoritmos fracos ou gerenciamento inadequado de chaves.",
    defaultCwe: "CWE-312 - Cleartext Storage of Sensitive Information",
    cwes: ["CWE-312", "CWE-319", "CWE-327", "CWE-798"],
    practices: [
      "Forçar HTTPS/TLS 1.2+ com HSTS (Strict-Transport-Security) em toda a aplicação.",
      "Armazenar senhas exclusivamente com Argon2id, scrypt ou bcrypt com salt único.",
      "Nunca versionar segredos ou chaves de API no código-fonte (usar variáveis de ambiente/KMS).",
    ],
  },
  {
    code: "A03:2021",
    key: "A03:2021 - Injection",
    title: "Injection (SQLi, XSS, Command)",
    summary:
      "Dados não confiáveis são enviados a um interpretador como parte de um comando ou consulta, permitindo execução arbitrária de SQL, scripts ou comandos de SO.",
    defaultCwe: "CWE-89 - SQL Injection",
    cwes: ["CWE-89", "CWE-79", "CWE-78"],
    practices: [
      "Usar exclusivamente queries parametrizadas / ORM tipado (ex.: Prisma ORM).",
      "Validar entradas no servidor com allowlists e escapar saídas conforme o contexto (JSX/DOMPurify).",
      "Aplicar Content-Security-Policy (CSP) restritivo para mitigar impacto de XSS.",
    ],
  },
  {
    code: "A04:2021",
    key: "A04:2021 - Insecure Design",
    title: "Insecure Design",
    summary:
      "Ausência ou ineficácia de controles de segurança desde a fase de concepção, arquitetura e modelagem de ameaças (Secure SDLC).",
    defaultCwe: "CWE-200 - Exposure of Sensitive Information",
    cwes: ["CWE-209", "CWE-256", "CWE-501"],
    practices: [
      "Executar modelagem de ameaças (STRIDE) antes de implementar fluxos críticos.",
      "Definir limites de taxa (rate limiting), limites de payload e segregação por tenant.",
      "Escrever testes unitários e de integração cobrindo casos de abuso (abuse cases).",
    ],
  },
  {
    code: "A05:2021",
    key: "A05:2021 - Security Misconfiguration",
    title: "Security Misconfiguration",
    summary:
      "Configurações padrão inseguras, cabeçalhos HTTP ausentes, stack traces expostos em produção ou serviços/portas desnecessários abertos.",
    defaultCwe: "CWE-16 - Security Misconfiguration",
    cwes: ["CWE-16", "CWE-611", "CWE-2"],
    practices: [
      "Configurar cabeçalhos HTTP de segurança: CSP, HSTS, X-Frame-Options, X-Content-Type-Options e Referrer-Policy.",
      "Remover contas padrão, endpoints de debug e banners com versão de servidor.",
      "Automatizar hardening via Infraestrutura como Código e imagens Docker mínimas.",
    ],
  },
  {
    code: "A06:2021",
    key: "A06:2021 - Vulnerable and Outdated Components",
    title: "Vulnerable and Outdated Components",
    summary:
      "Uso de bibliotecas, frameworks ou imagens de container com vulnerabilidades conhecidas (CVEs) sem processo contínuo de atualização.",
    defaultCwe: "CWE-16 - Security Misconfiguration",
    cwes: ["CWE-1104", "CWE-937"],
    practices: [
      "Executar auditoria contínua de dependências (npm audit, Dependabot, Trivy) na CI/CD.",
      "Manter inventário (SBOM) e fixar versões via lockfiles (package-lock.json).",
      "Remover pacotes não utilizados e atualizar imagens base Docker regularmente.",
    ],
  },
  {
    code: "A07:2021",
    key: "A07:2021 - Identification and Authentication Failures",
    title: "Identification and Authentication Failures",
    summary:
      "Fraquezas na confirmação da identidade do usuário, gestão de sessões ou proteção contra força bruta e credential stuffing.",
    defaultCwe: "CWE-287 - Improper Authentication",
    cwes: ["CWE-287", "CWE-306", "CWE-522"],
    practices: [
      "Exigir política de senhas fortes, suporte a MFA e bloqueio/rate limiting em rotas de login.",
      "Emitir cookies de sessão com HttpOnly, Secure e SameSite=Strict/Lax.",
      "Invalidar tokens/sessões no logout e rotacionar chaves de assinatura periodicamente.",
    ],
  },
  {
    code: "A08:2021",
    key: "A08:2021 - Software and Data Integrity Failures",
    title: "Software and Data Integrity Failures",
    summary:
      "Código, pipelines CI/CD ou dados desserializados sem verificação de integridade ou assinatura confiável.",
    defaultCwe: "CWE-352 - Cross-Site Request Forgery (CSRF)",
    cwes: ["CWE-502", "CWE-829", "CWE-494"],
    practices: [
      "Verificar integridade de artefatos e bloquear desserialização insegura de dados não confiáveis.",
      "Proteger pipelines CI/CD com revisão obrigatória (PR reviews) e controle de acesso restrito.",
      "Validar schemas de entrada estritamente em APIs e webhooks.",
    ],
  },
  {
    code: "A09:2021",
    key: "A09:2021 - Security Logging and Monitoring Failures",
    title: "Security Logging and Monitoring Failures",
    summary:
      "Falta de logs de auditoria suficientes para detectar incidentes — ou vazamento de dados sensíveis (PII/tokens) em arquivos de log.",
    defaultCwe: "CWE-532 - Insertion of Sensitive Information into Log File",
    cwes: ["CWE-532", "CWE-778", "CWE-223"],
    practices: [
      "Registrar eventos críticos (login, falhas de acesso, alterações de permissão) com timestamp e ator.",
      "Nunca logar senhas, tokens JWT, chaves de API ou CPF em texto puro.",
      "Centralizar logs e configurar alertas para padrões anômalos de erro ou abuso.",
    ],
  },
  {
    code: "A10:2021",
    key: "A10:2021 - Server-Side Request Forgery (SSRF)",
    title: "Server-Side Request Forgery (SSRF)",
    summary:
      "A aplicação busca recursos remotos usando uma URL fornecida pelo usuário sem validar o destino, permitindo acesso a serviços internos ou metadados de nuvem.",
    defaultCwe: "CWE-918 - Server-Side Request Forgery (SSRF)",
    cwes: ["CWE-918"],
    practices: [
      "Validar e sanitizar URLs com allowlist de domínios, esquemas (somente https) e portas.",
      "Bloquear resolução para faixas privadas (127.0.0.0/8, 10.0.0.0/8, 169.254.169.254).",
      "Desabilitar redirecionamentos HTTP automáticos em requisições server-side.",
    ],
  },
];

export const VULNCASE_SELF_HARDENING = [
  {
    control: "Headers HTTP de Segurança (A05)",
    detail:
      "CSP, HSTS, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy e Permissions-Policy configurados em next.config.ts.",
  },
  {
    control: "Prevenção contra SQL Injection (A03)",
    detail:
      "Acesso ao PostgreSQL 16 via Prisma ORM v7 (@prisma/adapter-pg) com consultas 100% parametrizadas.",
  },
  {
    control: "Proteção contra XSS (A03)",
    detail:
      "Renderização segura via React JSX sem dangerouslySetInnerHTML e CSP restritivo.",
  },
  {
    control: "Validação de Entrada em APIs (A08)",
    detail:
      "Validação server-side estrita com esquemas Zod v4 (tipos, enums, normalização e integridade referencial) nas rotas /api/projects, /api/findings e /api/state.",
  },
];
