"use client";

import { useMemo } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  DISCIPLINES,
  SEVERITIES,
  STATUSES,
  type FindingRecord,
  type ProjectRecord,
} from "@/lib/catalog";
import { computeMetrics, generateExecutiveSummary } from "@/lib/report";
import { severityBadgeVariant } from "./finding-sheet";

interface DashboardTabProps {
  projects: ProjectRecord[];
  findings: FindingRecord[];
  projectMap: Record<string, ProjectRecord>;
  onViewAllFindings: () => void;
  onSelectFinding: (finding: FindingRecord) => void;
}

export function DashboardTab({
  projects,
  findings,
  projectMap,
  onViewAllFindings,
  onSelectFinding,
}: DashboardTabProps) {
  const metrics = useMemo(
    () => computeMetrics(projects, findings),
    [projects, findings],
  );

  const executiveSummary = useMemo(
    () => generateExecutiveSummary(projects, findings),
    [projects, findings],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Projetos / Ativos</CardDescription>
            <CardTitle className="text-3xl">{metrics.projectCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Escopo monitorado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de achados</CardDescription>
            <CardTitle className="text-3xl">{metrics.total}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {metrics.openCount} pendente(s) · {metrics.resolvedCount} resolvido(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Críticos e altos abertos</CardDescription>
            <CardTitle className="text-3xl">
              {metrics.openCriticalHigh.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Prioridade imediata de correção
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Taxa de remediação</CardDescription>
            <CardTitle className="text-3xl">{metrics.remediationRate}%</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={metrics.remediationRate} className="h-2" />
          </CardContent>
        </Card>
      </div>

      <Alert
        variant={
          metrics.postureGrade === "F" || metrics.postureGrade === "D"
            ? "destructive"
            : "default"
        }
      >
        {metrics.postureGrade === "F" || metrics.postureGrade === "D" ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        <AlertTitle className="flex items-center gap-2">
          <span>Resumo automático · {metrics.postureLabel}</span>
          <Badge variant="outline">Conceito {metrics.postureGrade}</Badge>
        </AlertTitle>
        <AlertDescription className="mt-1">
          <ul className="list-disc space-y-1 pl-2">
            {executiveSummary.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Achados por severidade</CardTitle>
            <CardDescription>Distribuição consolidada por criticidade</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {SEVERITIES.map((s) => {
              const count = metrics.bySeverity[s.id] || 0;
              const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0;
              return (
                <div key={s.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span>{s.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ciclo de remediação</CardTitle>
            <CardDescription>Status atual dos achados registrados</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {STATUSES.map((st) => {
              const count = metrics.byStatus[st] || 0;
              const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0;
              return (
                <div key={st} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span>{st}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count}
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Disciplinas do módulo</CardTitle>
            <CardDescription>
              Integração entre Redes, Web/Mobile e Código Seguro
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {DISCIPLINES.map((d) => {
              const count = metrics.byDiscipline[d] || 0;
              const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0;
              return (
                <div key={d} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate pr-2">{d}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count}
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top categorias OWASP</CardTitle>
            <CardDescription>Recorrência nos achados registrados</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {Object.entries(metrics.byOwasp)
              .sort((a, b) => b[1] - a[1])
              .map(([key, count]) => (
                <Badge key={key} variant="secondary" className="gap-1.5 py-1">
                  <span>{key}</span>
                  <span className="font-mono text-muted-foreground">{count}</span>
                </Badge>
              ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">
              Prioridade imediata (Críticos e Altos pendentes)
            </CardTitle>
            <CardDescription>
              Clique em um achado para inspecionar evidências ou atualizar o status
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onViewAllFindings}>
            Ver todos
          </Button>
        </CardHeader>
        <CardContent>
          {metrics.openCriticalHigh.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum achado Crítico ou Alto pendente no momento.
            </p>
          ) : (
            <div className="divide-y rounded-md border">
              {metrics.openCriticalHigh.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFinding(f)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 p-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="shrink-0 font-mono text-xs">
                        {f.id}
                      </Badge>
                      <span className="truncate text-sm font-medium">{f.title}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {projectMap[f.projectId]?.name || f.projectId} · Responsável:{" "}
                      {f.assignee || "Não atribuído"} · {f.owasp}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={severityBadgeVariant(f.severity)}>
                      {f.severity}
                    </Badge>
                    <Badge variant="outline">{f.status}</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
