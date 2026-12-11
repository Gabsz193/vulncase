"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Book,
  BookOpen,
  CheckCircle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  FolderKanban,
  Hash,
  LayoutDashboard,
  List,
  Lock,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Screwdriver,
  Search,
  SearchAlert,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  DISCIPLINES,
  SEVERITIES,
  STATUSES,
  type FindingRecord,
  type ProjectRecord,
} from "@/lib/catalog";
import {
  computeMetrics,
  generateExecutiveSummary,
  generateMarkdownReport,
} from "@/lib/report";
import { OWASP_TOP_10_GUIDE, VULNCASE_SELF_HARDENING } from "@/lib/owasp";
import { cn } from "@/lib/utils";
import { ProjectDialog } from "./project-dialog";
import { FindingDialog } from "./finding-dialog";
import { FindingSheet, severityBadgeVariant } from "./finding-sheet";

interface VulnCaseAppProps {
  initialProjects: ProjectRecord[];
  initialFindings: FindingRecord[];
  storageMode: "postgres" | "memory";
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function VulnCaseApp({
  initialProjects,
  initialFindings,
  storageMode,
}: VulnCaseAppProps) {
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [findings, setFindings] = useState<FindingRecord[]>(initialFindings);
  const [activeTab, setActiveTab] = useState("dashboard");

  // Filters
  const [projectSearch, setProjectSearch] = useState("");
  const [findingSearch, setFindingSearch] = useState("");
  const [filterProject, setFilterProject] = useState("ALL");
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterDiscipline, setFilterDiscipline] = useState("ALL");
  const [findingsMode, setFindingsMode] = useState<"table" | "kanban">("table");
  // Kanban drag-and-drop
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [reportScope, setReportScope] = useState("ALL");

  // Dialogs & Sheet
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [findingDialogOpen, setFindingDialogOpen] = useState(false);
  const [editingFinding, setEditingFinding] = useState<FindingRecord | null>(null);
  const [presetOwasp, setPresetOwasp] = useState<{ owasp: string; cwe: string } | null>(null);
  const [selectedFinding, setSelectedFinding] = useState<FindingRecord | null>(null);

  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p])),
    [projects]
  );

  const metrics = useMemo(
    () => computeMetrics(projects, findings),
    [projects, findings]
  );

  const executiveSummary = useMemo(
    () => generateExecutiveSummary(projects, findings),
    [projects, findings]
  );

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      [p.name, p.type, p.target, p.owner, p.environment]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [projects, projectSearch]);

  const filteredFindings = useMemo(() => {
    const q = findingSearch.trim().toLowerCase();
    const sevOrder: Record<string, number> = {
      Crítica: 0,
      Alta: 1,
      Média: 2,
      Baixa: 3,
      Informativa: 4,
    };

    return findings
      .filter((f) => {
        if (filterProject !== "ALL" && f.projectId !== filterProject) return false;
        if (filterSeverity !== "ALL" && f.severity !== filterSeverity) return false;
        if (filterStatus !== "ALL" && f.status !== filterStatus) return false;
        if (filterDiscipline !== "ALL" && f.discipline !== filterDiscipline) return false;
        if (q) {
          const hay = [
            f.id,
            f.title,
            f.owasp,
            f.cwe,
            f.cve,
            f.endpoint,
            f.assignee,
            f.description,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9));
  }, [
    findings,
    findingSearch,
    filterProject,
    filterSeverity,
    filterStatus,
    filterDiscipline,
  ]);

  const reportProjects = useMemo(
    () =>
      reportScope === "ALL"
        ? projects
        : projects.filter((p) => p.id === reportScope),
    [projects, reportScope]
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
      (a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9)
    );
  }, [findings, reportScope]);

  const reportMetrics = useMemo(
    () => computeMetrics(reportProjects, reportFindings),
    [reportProjects, reportFindings]
  );

  async function refreshState() {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setProjects(data.projects);
    setFindings(data.findings);
  }

  async function handleSaveProject(
    data: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string
  ) {
    const res = await fetch(
      editingId ? `/api/projects/${editingId}` : "/api/projects",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }
    );
    if (!res.ok) {
      toast.error("Não foi possível salvar o projeto.");
      return;
    }
    await refreshState();
    toast.success(editingId ? "Projeto atualizado." : "Projeto cadastrado.");
  }

  async function handleDeleteProject(project: ProjectRecord) {
    const count = findings.filter((f) => f.projectId === project.id).length;
    const msg =
      count > 0
        ? `Excluir "${project.name}" e ${count} achado(s) vinculado(s)?`
        : `Excluir "${project.name}"?`;
    if (!confirm(msg)) return;
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Erro ao excluir projeto.");
      return;
    }
    await refreshState();
    toast.success("Projeto removido.");
  }

  async function handleSaveFinding(
    data: Omit<FindingRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string
  ) {
    const res = await fetch(
      editingId ? `/api/findings/${editingId}` : "/api/findings",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }
    );
    if (!res.ok) {
      toast.error("Não foi possível salvar o achado.");
      return;
    }
    await refreshState();
    toast.success(editingId ? `Achado ${editingId} atualizado.` : "Achado registrado.");
  }

  async function handleStatusChange(
    finding: FindingRecord,
    newStatus: string,
    openSheet = true,
  ) {
    if (finding.status === newStatus) return;
    const res = await fetch(`/api/findings/${finding.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) {
      toast.error("Erro ao atualizar status.");
      return;
    }
    const updated: FindingRecord = await res.json();
    setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    if (openSheet) setSelectedFinding(updated);
    toast.success(`Status de ${updated.id} alterado para "${newStatus}".`);
  }

  async function handleDeleteFinding(finding: FindingRecord) {
    if (!confirm(`Excluir permanentemente o achado ${finding.id}?`)) return;
    const res = await fetch(`/api/findings/${finding.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Erro ao excluir achado.");
      return;
    }
    setSelectedFinding(null);
    await refreshState();
    toast.success(`Achado ${finding.id} excluído.`);
  }

  async function handleResetDemo() {
    if (!confirm("Restaurar os dados iniciais de demonstração?")) return;
    const res = await fetch("/api/reset", { method: "POST" });
    if (!res.ok) {
      toast.error("Erro ao restaurar dados.");
      return;
    }
    const data = await res.json();
    setProjects(data.projects);
    setFindings(data.findings);
    toast.success("Dados de demonstração restaurados.");
  }

  function handleExportJson() {
    downloadBlob(
      `vulncase-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ projects, findings }, null, 2),
      "application/json;charset=utf-8"
    );
    toast.success("Backup JSON exportado.");
  }

  function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = await fetch("/api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setProjects(data.projects);
        setFindings(data.findings);
        toast.success("Backup importado com sucesso.");
      } catch {
        toast.error("Arquivo JSON inválido.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  }

  function handleDownloadMarkdown() {
    const md = generateMarkdownReport(projects, findings, reportScope);
    downloadBlob(
      `relatorio-vulncase-${new Date().toISOString().slice(0, 10)}.md`,
      md,
      "text/markdown;charset=utf-8"
    );
    toast.success("Relatório Markdown exportado.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border bg-primary text-primary-foreground">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight">
                  VulnCase
                </span>
                <Badge variant="outline" className="hidden text-[11px] sm:inline-flex">
                  ICC330 · UFAM
                </Badge>
                <Badge variant="secondary" className="hidden gap-1 text-[11px] md:inline-flex">
                  <Database className="h-3 w-3" />
                  {storageMode === "postgres" ? "PostgreSQL · Prisma v7" : "Demo · Prisma v7"}
                </Badge>
              </div>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Gestão de achados, riscos e correções de segurança
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingProject(null);
                setProjectDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Projeto
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (projects.length === 0) {
                  toast.info("Cadastre um projeto primeiro.");
                  setEditingProject(null);
                  setProjectDialogOpen(true);
                  return;
                }
                setEditingFinding(null);
                setPresetOwasp(null);
                setFindingDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Novo achado
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <TabsList>
              <TabsTrigger value="dashboard" className="gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="projects" className="gap-1.5">
                <FolderKanban className="h-4 w-4" />
                Projetos
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[11px]">
                  {projects.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="findings" className="gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                Achados
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[11px]">
                  {findings.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="owasp" className="gap-1.5">
                <BookOpen className="h-4 w-4" />
                OWASP Top 10
              </TabsTrigger>
              <TabsTrigger value="reports" className="gap-1.5">
                <FileText className="h-4 w-4" />
                Relatórios
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handleExportJson}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Backup
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <label className="cursor-pointer">
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  Importar
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImportJson}
                  />
                </label>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleResetDemo}>
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Resetar demo
              </Button>
            </div>
          </div>

          {/* TAB: DASHBOARD */}
          <TabsContent value="dashboard" className="space-y-6">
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
                <ul className="list-disc pl-2 space-y-1">
                  {executiveSummary.map((line, i) => <li key={i}>{line}</li>)}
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("findings")}
                >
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
                        onClick={() => setSelectedFinding(f)}
                        className="flex w-full items-center justify-between gap-4 p-3 text-left transition-colors hover:bg-muted/50 cursor-pointer"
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
          </TabsContent>

          {/* TAB: PROJECTS */}
          <TabsContent value="projects" className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Buscar projeto ou ativo..."
                className="pl-9"
              />
            </div>

            {filteredProjects.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum projeto encontrado.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((p) => {
                  const pFindings = findings.filter((f) => f.projectId === p.id);
                  const openCount = pFindings.filter(
                    (f) => f.status !== "Corrigido" && f.status !== "Risco Aceito"
                  ).length;
                  const critCount = pFindings.filter(
                    (f) =>
                      f.severity === "Crítica" &&
                      f.status !== "Corrigido" &&
                      f.status !== "Risco Aceito"
                  ).length;

                  return (
                    <Card key={p.id} className="flex flex-col">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-base">{p.name}</CardTitle>
                            <CardDescription>
                              {p.type} · {p.environment}
                            </CardDescription>
                          </div>
                          <Badge variant={severityBadgeVariant(p.criticality)}>
                            {p.criticality}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="flex-1 space-y-3">
                        <div className="rounded-md border bg-muted/50 px-2.5 py-1.5 font-mono text-xs break-all">
                          {p.target}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {p.description || "Sem descrição."}
                        </p>
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline">{pFindings.length} achado(s)</Badge>
                          <Badge variant="outline">{openCount} pendente(s)</Badge>
                          {critCount > 0 && (
                            <Badge variant="destructive">{critCount} crítico(s)</Badge>
                          )}
                        </div>
                      </CardContent>
                      <CardFooter className="justify-between border-t pt-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setFilterProject(p.id);
                            setActiveTab("findings");
                          }}
                        >
                          Ver achados
                        </Button>
                        <div className="flex gap-1.5">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditingProject(p);
                              setProjectDialogOpen(true);
                            }}
                            title="Editar projeto"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteProject(p)}
                            title="Excluir projeto"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB: FINDINGS */}
          <TabsContent value="findings" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={findingSearch}
                  onChange={(e) => setFindingSearch(e.target.value)}
                  placeholder="Buscar por ID, título, OWASP, CWE, endpoint ou responsável..."
                  className="pl-9"
                />
              </div>

              <Select value={filterProject} onValueChange={setFilterProject}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Projeto" />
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

              <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Severidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todas severidades</SelectItem>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos status</SelectItem>
                  {STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterDiscipline} onValueChange={setFilterDiscipline}>
                <SelectTrigger className="w-[190px]">
                  <SelectValue placeholder="Disciplina" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todas disciplinas</SelectItem>
                  {DISCIPLINES.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center rounded-md border p-0.5">
                <Button
                  size="sm"
                  variant={findingsMode === "table" ? "secondary" : "ghost"}
                  className="h-8 px-2.5"
                  onClick={() => setFindingsMode("table")}
                >
                  <List className="mr-1 h-3.5 w-3.5" />
                  Tabela
                </Button>
                <Button
                  size="sm"
                  variant={findingsMode === "kanban" ? "secondary" : "ghost"}
                  className="h-8 px-2.5"
                  onClick={() => setFindingsMode("kanban")}
                >
                  <FolderKanban className="mr-1 h-3.5 w-3.5" />
                  Kanban
                </Button>
              </div>
            </div>

            {findingsMode === "table" ? (
              <Card className="p-0">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[100px]">
                          <Hash className="inline size-3.5 mr-1" />
                          ID
                        </TableHead>
                        <TableHead>
                          <SearchAlert className="inline size-3.5 mr-2" />
                          Achado
                        </TableHead>
                        <TableHead>
                          <Book className="inline size-3.5 mr-2" />
                          Projeto
                        </TableHead>
                        <TableHead>
                          <AlertTriangle className="inline size-3.5 mr-2" />
                          Severidade
                        </TableHead>
                        <TableHead>
                          <CheckCircle className="inline size-3.5 mr-2" />
                          Status
                        </TableHead>
                        <TableHead>
                          <User className="inline size-3.5 mr-2" />
                          Responsável
                        </TableHead>
                        <TableHead>
                          <Tag className="inline size-3.5 mr-2" />
                          OWASP / CWE
                        </TableHead>
                        <TableHead className="text-right pr-4.5">
                          <Settings className="inline size-3.5 mr-2" />
                          Ações
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredFindings.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="py-10 text-center text-muted-foreground"
                          >
                            Nenhum achado encontrado para os filtros aplicados.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredFindings.map((f) => (
                          <TableRow
                            key={f.id}
                            className="cursor-pointer"
                            onClick={() => setSelectedFinding(f)}
                          >
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="whitespace-nowrap font-mono text-xs"
                              >
                                {f.id}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[280px]">
                              <div className="truncate font-medium">{f.title}</div>
                              <div className="truncate font-mono text-xs text-muted-foreground">
                                {f.endpoint || f.discipline}
                              </div>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-sm">
                              {projectMap[f.projectId]?.name || "—"}
                            </TableCell>
                            <TableCell>
                              <Badge variant={severityBadgeVariant(f.severity)}>
                                {f.severity}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{f.status}</Badge>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-sm">
                              {f.assignee || "—"}
                            </TableCell>
                            <TableCell className="text-xs">
                              <div>{(f.owasp || "—").split(" - ")[0]}</div>
                              <div className="font-mono text-muted-foreground">
                                {(f.cwe || "").split(" - ")[0]}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingFinding(f);
                                  setFindingDialogOpen(true);
                                }}
                              >
                                Editar
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Arraste um achado para outra coluna para mudar o status.
              </p>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {STATUSES.map((st) => {
                  const col = filteredFindings.filter((f) => f.status === st);
                  return (
                    <Card
                      key={st}
                      onDragOver={(e) => {
                        if (!draggingId) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverStatus !== st) setDragOverStatus(st);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setDragOverStatus((cur) => (cur === st ? null : cur));
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData("text/plain") || draggingId;
                        const finding = findings.find((f) => f.id === id);
                        setDraggingId(null);
                        setDragOverStatus(null);
                        if (finding) void handleStatusChange(finding, st, false);
                      }}
                      className={cn(
                        "flex min-h-[340px] flex-col transition-colors",
                        dragOverStatus === st && "border-primary bg-muted/40 ring-2 ring-primary/20",
                      )}
                    >
                      <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="text-sm font-medium">{st}</CardTitle>
                        <Badge variant="secondary">{col.length}</Badge>
                      </CardHeader>
                      <CardContent className="flex flex-1 flex-col gap-2 p-2">
                        {col.length === 0 ? (
                          <p className="py-6 text-center text-xs text-muted-foreground">
                            Vazio
                          </p>
                        ) : (
                          col.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData("text/plain", f.id);
                                e.dataTransfer.effectAllowed = "move";
                                setDraggingId(f.id);
                              }}
                              onDragEnd={() => {
                                setDraggingId(null);
                                setDragOverStatus(null);
                              }}
                              onClick={() => setSelectedFinding(f)}
                              className={cn(
                                "cursor-grab rounded-md border bg-card p-2.5 text-left transition-colors hover:bg-muted/50 active:cursor-grabbing",
                                draggingId === f.id && "opacity-50",
                              )}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {f.id}
                                </span>
                                <Badge
                                  variant={severityBadgeVariant(f.severity)}
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  {f.severity}
                                </Badge>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-xs font-medium">
                                {f.title}
                              </p>
                              <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                                {f.assignee || "Sem responsável"}
                              </p>
                            </button>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              </div>
            )}
          </TabsContent>

          {/* TAB: OWASP TOP 10 */}
          <TabsContent value="owasp" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {OWASP_TOP_10_GUIDE.map((cat) => {
                const catFindings = findings.filter((f) => f.owasp === cat.key);
                const openInCat = catFindings.filter(
                  (f) => f.status !== "Corrigido" && f.status !== "Risco Aceito"
                );
                const resolvedInCat = catFindings.length - openInCat.length;

                return (
                  <Card key={cat.code} className="flex flex-col">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono text-xs">
                              {cat.code}
                            </Badge>
                            <CardTitle className="text-base">{cat.title}</CardTitle>
                          </div>
                          <CardDescription>{cat.summary}</CardDescription>
                        </div>
                        {openInCat.length > 0 ? (
                          <Badge variant="destructive" className="shrink-0">
                            {openInCat.length} aberto(s)
                          </Badge>
                        ) : resolvedInCat > 0 ? (
                          <Badge variant="secondary" className="shrink-0">
                            Mitigado ({resolvedInCat})
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="shrink-0">
                            Sem achados
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {cat.cwes.map((cweCode) => (
                          <Badge
                            key={cweCode}
                            variant="secondary"
                            className="font-mono text-[11px]"
                          >
                            {cweCode}
                          </Badge>
                        ))}
                      </div>
                      <Separator />
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Boas práticas OWASP
                        </p>
                        <ul className="space-y-1 text-xs text-muted-foreground">
                          {cat.practices.map((practice) => (
                            <li key={practice} className="flex items-start gap-2">
                              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" />
                              <span>{practice}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                    <CardFooter className="justify-between border-t pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={catFindings.length === 0}
                        onClick={() => {
                          setFindingSearch(cat.code);
                          setFilterProject("ALL");
                          setFilterSeverity("ALL");
                          setFilterStatus("ALL");
                          setFilterDiscipline("ALL");
                          setActiveTab("findings");
                        }}
                      >
                        Ver achados ({catFindings.length})
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (projects.length === 0) {
                            toast.info("Cadastre um projeto primeiro.");
                            setEditingProject(null);
                            setProjectDialogOpen(true);
                            return;
                          }
                          setEditingFinding(null);
                          setPresetOwasp({ owasp: cat.key, cwe: cat.defaultCwe });
                          setFindingDialogOpen(true);
                        }}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Registrar achado
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">
                    Práticas OWASP aplicadas no próprio VulnCase
                  </CardTitle>
                </div>
                <CardDescription>
                  Controles de hardening ativos na arquitetura Next.js + Prisma v7 desta ferramenta
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {VULNCASE_SELF_HARDENING.map((item) => (
                  <div key={item.control} className="rounded-md border p-3">
                    <p className="text-sm font-medium">{item.control}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: REPORTS */}
          <TabsContent value="reports" className="space-y-4">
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
                <Button variant="outline" size="sm" onClick={handleDownloadMarkdown}>
                  <Download className="mr-1.5 h-4 w-4" />
                  Exportar Markdown
                </Button>
                <Button size="sm" onClick={() => window.print()}>
                  <Printer className="mr-1.5 h-4 w-4" />
                  Imprimir / PDF
                </Button>
              </div>
            </div>

            <Card className="print:border-0 print:shadow-none">
              <CardHeader className="border-b">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-xl">
                      Relatório de Gestão de Vulnerabilidades — VulnCase
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Escopo:{" "}
                      {reportScope === "ALL"
                        ? "Todos os projetos e ativos"
                        : projectMap[reportScope]?.name || reportScope}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="px-3 py-1 text-base font-semibold">
                    Conceito {reportMetrics.postureGrade}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">1. Resumo Executivo</h3>
                  <p className="text-sm text-muted-foreground">
                    {generateExecutiveSummary(reportProjects, reportFindings)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Total de achados</p>
                    <p className="text-2xl font-semibold">{reportMetrics.total}</p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Pendentes</p>
                    <p className="text-2xl font-semibold">{reportMetrics.openCount}</p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Resolvidos</p>
                    <p className="text-2xl font-semibold">{reportMetrics.resolvedCount}</p>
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
                      className="space-y-2 rounded-lg border p-4 break-inside-avoid"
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
          </TabsContent>
        </Tabs>
      </main>

      <ProjectDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        editing={editingProject}
        onSave={handleSaveProject}
      />

      <FindingDialog
        open={findingDialogOpen}
        onOpenChange={setFindingDialogOpen}
        editing={editingFinding}
        presetOwasp={presetOwasp}
        projects={projects}
        existingFindings={findings}
        onInspectExisting={(f) => setSelectedFinding(f)}
        onSave={handleSaveFinding}
      />

      <FindingSheet
        finding={selectedFinding}
        projectName={
          selectedFinding ? projectMap[selectedFinding.projectId]?.name || "—" : ""
        }
        onClose={() => setSelectedFinding(null)}
        onEdit={(f) => {
          setEditingFinding(f);
          setFindingDialogOpen(true);
        }}
        onDelete={handleDeleteFinding}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
