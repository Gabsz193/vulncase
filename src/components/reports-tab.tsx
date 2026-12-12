"use client";

import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { type FindingRecord, type ProjectRecord } from "@/lib/catalog";
import { computeMetrics, generateExecutiveSummary } from "@/lib/report";
import { severityBadgeVariant } from "./finding-sheet";

interface ReportsTabProps {
  projects: ProjectRecord[];
  findings: FindingRecord[];
  projectMap: Record<string, ProjectRecord>;
  onDownloadMarkdown: (reportScope: string) => void;
}

export function ReportsTab({
  projects,
  findings,
  projectMap,
  onDownloadMarkdown,
}: ReportsTabProps) {
  const [reportScope, setReportScope] = useState("ALL");

  const reportProjects = useMemo(
    () =>
      reportScope === "ALL"
        ? projects
        : projects.filter((p) => p.id === reportScope),
    [projects, reportScope],
  );

  const reportFindings = useMemo(() => {
    const sevOrder: Record<string, number> = {
      Crítica: 0,
      Alta: 1,
      Média: 2,
      Baixa: 3,
      Informativa: 4,
    };
    const base =
      reportScope === "ALL"
        ? findings
        : findings.filter((f) => f.projectId === reportScope);
    return [...base].sort(
      (a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9),
    );
  }, [findings, reportScope]);

  const reportMetrics = useMemo(
    () => computeMetrics(reportProjects, reportFindings),
    [reportProjects, reportFindings],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Escopo:</span>
          <Select value={reportScope} onValueChange={setReportScope}>
            <SelectTrigger className="w-[240px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os projetos</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDownloadMarkdown(reportScope)}
          >
            <Download className="mr-1.5 h-4 w-4" />
            Exportar Markdown
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-4 w-4" />
            Imprimir / PDF
          </Button>
        </div>
      </div>

      <Card className="print:border-0 print:shadow-none gap-0">
        <CardHeader className="border-b">
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-xl">
                Relatório de Gestão de Vulnerabilidades
              </CardTitle>
              <CardDescription className="mt-1">
                Escopo:{" "}
                {reportScope === "ALL"
                  ? "Todos os projetos e ativos"
                  : projectMap[reportScope]?.name || reportScope}
              </CardDescription>
            </div>
            <Badge variant="outline" className="px-4 py-3 text-sm">
              Conceito {reportMetrics.postureGrade}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">1. Resumo Executivo</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {generateExecutiveSummary(reportProjects, reportFindings).map(
                (line, i) => (
                  <li key={i}>{line}</li>
                ),
              )}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Total de achados</p>
              <p className="text-2xl font-semibold">{reportMetrics.total}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Pendentes</p>
              <p className="text-2xl font-semibold">
                {reportMetrics.openCount}
              </p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Resolvidos</p>
              <p className="text-2xl font-semibold">
                {reportMetrics.resolvedCount}
              </p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Remediação</p>
              <p className="text-2xl font-semibold">
                {reportMetrics.remediationRate}%
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">
              2. Detalhamento Técnico ({reportFindings.length})
            </h3>
            {reportFindings.map((f) => (
              <div
                key={f.id}
                className="break-inside-avoid space-y-2 rounded-lg border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      {f.id}
                    </Badge>
                    <span className="text-sm font-semibold">{f.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={severityBadgeVariant(f.severity)}>
                      {f.severity}
                    </Badge>
                    <Badge variant="outline">{f.status}</Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Projeto: {projectMap[f.projectId]?.name || f.projectId} ·
                  Responsável: {f.assignee || "—"} · {f.owasp} · {f.cwe}
                  {f.cve ? ` · ${f.cve}` : ""}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Descrição: </span>
                  {f.description}
                </p>
                {f.evidence && (
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted p-2.5 font-mono text-xs">
                    {f.evidence}
                  </pre>
                )}
                <p className="text-sm">
                  <span className="font-medium">Recomendação: </span>
                  {f.remediation}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
