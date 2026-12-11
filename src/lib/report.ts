import {
  DISCIPLINES,
  SEVERITIES,
  type FindingRecord,
  type ProjectRecord,
} from "./catalog";

export interface SecurityMetrics {
  total: number;
  projectCount: number;
  openCount: number;
  resolvedCount: number;
  remediationRate: number;
  bySeverity: Record<string, number>;
  byStatus: Record<string, number>;
  byDiscipline: Record<string, number>;
  byOwasp: Record<string, number>;
  openCriticalHigh: FindingRecord[];
  postureGrade: "A" | "B" | "C" | "D" | "F";
  postureLabel: string;
}

export function computeMetrics(
  projects: ProjectRecord[],
  findings: FindingRecord[],
): SecurityMetrics {
  const total = findings.length;
  const bySeverity: Record<string, number> = {};
  for (const s of SEVERITIES) bySeverity[s.id] = 0;

  const byStatus: Record<string, number> = {};
  const byDiscipline: Record<string, number> = {};
  for (const d of DISCIPLINES) byDiscipline[d] = 0;

  const byOwasp: Record<string, number> = {};
  let openCount = 0;
  let resolvedCount = 0;

  for (const f of findings) {
    bySeverity[f.severity] = (bySeverity[f.severity] || 0) + 1;
    byStatus[f.status] = (byStatus[f.status] || 0) + 1;
    if (f.discipline) {
      byDiscipline[f.discipline] = (byDiscipline[f.discipline] || 0) + 1;
    }

    const owaspShort = (f.owasp || "Outros").split(" - ")[0];
    byOwasp[owaspShort] = (byOwasp[owaspShort] || 0) + 1;

    if (f.status === "Corrigido" || f.status === "Risco Aceito") {
      resolvedCount++;
    } else {
      openCount++;
    }
  }

  const remediationRate =
    total === 0 ? 100 : Math.round((resolvedCount / total) * 100);
  const openCriticalHigh = findings.filter(
    (f) =>
      (f.severity === "Crítica" || f.severity === "Alta") &&
      f.status !== "Corrigido" &&
      f.status !== "Risco Aceito",
  );

  let postureGrade: SecurityMetrics["postureGrade"] = "A";
  let postureLabel = "Postura Segura";
  if (openCriticalHigh.some((f) => f.severity === "Crítica")) {
    postureGrade = openCriticalHigh.length >= 3 ? "F" : "D";
    postureLabel = "Risco Crítico Exposto";
  } else if (openCriticalHigh.length >= 2) {
    postureGrade = "C";
    postureLabel = "Atenção Necessária";
  } else if (openCount > 0) {
    postureGrade = "B";
    postureLabel = "Postura Moderada";
  }

  return {
    total,
    projectCount: projects.length,
    openCount,
    resolvedCount,
    remediationRate,
    bySeverity,
    byStatus,
    byDiscipline,
    byOwasp,
    openCriticalHigh,
    postureGrade,
    postureLabel,
  };
}

export function generateExecutiveSummary(
  projects: ProjectRecord[],
  findings: FindingRecord[],
): string[] {
  const m = computeMetrics(projects, findings);
  if (m.total === 0) {
    return "Nenhum achado registrado até o momento. Cadastre um projeto e registre vulnerabilidades para gerar o diagnóstico automático.";
  }

  const critOpen = m.openCriticalHigh.filter(
    (f) => f.severity === "Crítica",
  ).length;
  const highOpen = m.openCriticalHigh.filter(
    (f) => f.severity === "Alta",
  ).length;

  const topOwasp = Object.entries(m.byOwasp)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k, v]) => `${k} (${v})`)
    .join(" e ");

  const lines = [
    `Foram consolidados ${m.total} achados de segurança distribuídos em ${m.projectCount} projeto(s)/ativo(s), com taxa de remediação atual de ${m.remediationRate}% (${m.resolvedCount} resolvido(s) e ${m.openCount} pendente(s)).`,
  ];

  if (critOpen > 0 || highOpen > 0) {
    lines.push(
      `Atenção prioritária: há ${critOpen} achado(s) Crítico(s) e ${highOpen} Alto(s) ainda abertos, classificando a postura atual como "${m.postureLabel}" (Conceito ${m.postureGrade}).`,
    );
  } else {
    lines.push(
      `Nenhum achado Crítico ou Alto encontra-se pendente no momento, resultando em postura "${m.postureLabel}" (Conceito ${m.postureGrade}).`,
    );
  }

  if (topOwasp) {
    lines.push(`As categorias OWASP mais recorrentes são: ${topOwasp}.`);
  }

  return lines;
}

export function generateMarkdownReport(
  projects: ProjectRecord[],
  findings: FindingRecord[],
  filterProjectId = "ALL",
): string {
  const filteredProjects =
    filterProjectId === "ALL"
      ? projects
      : projects.filter((p) => p.id === filterProjectId);
  const filteredFindings =
    filterProjectId === "ALL"
      ? findings
      : findings.filter((f) => f.projectId === filterProjectId);

  const m = computeMetrics(filteredProjects, filteredFindings);
  const summary = generateExecutiveSummary(filteredProjects, filteredFindings);
  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const now = new Date().toLocaleString("pt-BR");

  let md = `# Relatório Técnico de Gestão de Vulnerabilidades — VulnCase\n\n`;
  md += `**Gerado em:** ${now}  \n`;
  md += `**Escopo:** ${filterProjectId === "ALL" ? "Todos os Projetos/Ativos" : filteredProjects[0]?.name || filterProjectId}  \n`;
  md += `**Postura de Segurança:** Conceito **${m.postureGrade}** (${m.postureLabel})\n\n`;

  md += `## 1. Resumo Executivo\n\n${summary}\n\n`;

  md += `### Indicadores Principais\n\n`;
  md += `| Métrica | Valor |\n|---|---|\n`;
  md += `| Projetos / Ativos Monitorados | ${m.projectCount} |\n`;
  md += `| Total de Achados | ${m.total} |\n`;
  md += `| Achados Abertos / Pendentes | ${m.openCount} |\n`;
  md += `| Achados Corrigidos / Aceitos | ${m.resolvedCount} |\n`;
  md += `| Taxa de Remediação | ${m.remediationRate}% |\n`;
  md += `| Críticos / Altos Pendentes | ${m.openCriticalHigh.length} |\n\n`;

  md += `### Distribuição por Severidade\n\n`;
  for (const s of SEVERITIES) {
    md += `- **${s.label}:** ${m.bySeverity[s.id] || 0}\n`;
  }

  md += `\n### Relação com as Disciplinas do Módulo (ICC330)\n\n`;
  for (const d of DISCIPLINES) {
    md += `- **${d}:** ${m.byDiscipline[d] || 0} achado(s)\n`;
  }

  md += `\n## 2. Projetos e Ativos Avaliados\n\n`;
  for (const p of filteredProjects) {
    md += `- **${p.name}** (${p.type} · Ambiente: ${p.environment} · Criticidade: ${p.criticality}) — Alvo: \`${p.target}\` | Responsável: ${p.owner}\n`;
  }

  md += `\n## 3. Detalhamento dos Achados\n\n`;
  const sevOrder: Record<string, number> = {
    Crítica: 0,
    Alta: 1,
    Média: 2,
    Baixa: 3,
    Informativa: 4,
  };
  const sorted = [...filteredFindings].sort(
    (a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9),
  );

  for (const f of sorted) {
    const proj = projectMap[f.projectId];
    md += `### [${f.id}] ${f.title}\n\n`;
    md += `- **Projeto/Ativo:** ${proj ? proj.name : f.projectId}\n`;
    md += `- **Severidade:** ${f.severity} | **Status:** ${f.status} | **Responsável:** ${f.assignee || "Não atribuído"}\n`;
    md += `- **Disciplina:** ${f.discipline || "—"}\n`;
    md += `- **Classificação:** ${f.owasp || "—"} | ${f.cwe || "—"}${f.cve ? ` | ${f.cve}` : ""}\n`;
    if (f.endpoint) md += `- **Alvo/Endpoint:** \`${f.endpoint}\`\n`;
    md += `\n**Descrição:**\n${f.description}\n\n`;
    if (f.impact) md += `**Impacto:**\n${f.impact}\n\n`;
    if (f.evidence)
      md += `**Evidência / PoC:**\n\`\`\`\n${f.evidence}\n\`\`\`\n\n`;
    md += `**Recomendação de Correção:**\n${f.remediation}\n\n---\n\n`;
  }

  return md;
}
