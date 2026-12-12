"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Timer,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type FindingRecord, type ProjectRecord } from "@/lib/catalog";
import { generateMarkdownReport } from "@/lib/report";
import { DashboardTab } from "./dashboard-tab";
import { FindingDialog } from "./finding-dialog";
import { FindingSheet } from "./finding-sheet";
import { FindingsTab, type FindingsFilters } from "./findings-tab";
import { OwaspTab } from "./owasp-tab";
import { ProjectDialog } from "./project-dialog";
import { ProjectsTab } from "./projects-tab";
import { ReportsTab } from "./reports-tab";
import { ThemeToggle } from "./theme-toggle";
import { Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";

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

const DEFAULT_FINDING_FILTERS: FindingsFilters = {
  search: "",
  project: "ALL",
  severity: "ALL",
  status: "ALL",
};

function useHorizontalScrollArrows<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 1);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });

    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }

    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const scroll = (direction: "left" | "right") => {
    const el = ref.current;
    if (!el) return;
    const distance = Math.max(160, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return { ref, canScrollLeft, canScrollRight, scroll };
}

export function VulnCaseApp({
  initialProjects,
  initialFindings,
  storageMode,
}: VulnCaseAppProps) {
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [findings, setFindings] = useState<FindingRecord[]>(initialFindings);
  const [activeTab, setActiveTab] = useState("dashboard");
  const {
    ref: tabsScrollRef,
    canScrollLeft: canScrollTabsLeft,
    canScrollRight: canScrollTabsRight,
    scroll: scrollTabs,
  } = useHorizontalScrollArrows<HTMLDivElement>();

  // Findings tab shared state
  const [findingFilters, setFindingFilters] = useState<FindingsFilters>(
    DEFAULT_FINDING_FILTERS,
  );
  const [findingsMode, setFindingsMode] = useState<"table" | "kanban">("table");

  // Dialogs & Sheet
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(
    null,
  );
  const [findingDialogOpen, setFindingDialogOpen] = useState(false);
  const [editingFinding, setEditingFinding] = useState<FindingRecord | null>(
    null,
  );
  const [presetOwasp, setPresetOwasp] = useState<{
    owasp: string;
    cwe: string;
  } | null>(null);
  const [selectedFinding, setSelectedFinding] = useState<FindingRecord | null>(
    null,
  );

  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p])),
    [projects],
  );

  function openNewFindingDialog(
    preset: { owasp: string; cwe: string } | null = null,
  ) {
    if (projects.length === 0) {
      toast.info("Cadastre um projeto primeiro.");
      setEditingProject(null);
      setProjectDialogOpen(true);
      return;
    }
    setEditingFinding(null);
    setPresetOwasp(preset);
    setFindingDialogOpen(true);
  }

  async function refreshState() {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setProjects(data.projects);
    setFindings(data.findings);
  }

  async function handleSaveProject(
    data: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string,
  ) {
    const res = await fetch(
      editingId ? `/api/projects/${editingId}` : "/api/projects",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      },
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
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Erro ao excluir projeto.");
      return;
    }
    await refreshState();
    toast.success("Projeto removido.");
  }

  async function handleSaveFinding(
    data: Omit<FindingRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string,
  ) {
    const res = await fetch(
      editingId ? `/api/findings/${editingId}` : "/api/findings",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      },
    );
    if (!res.ok) {
      toast.error("Não foi possível salvar o achado.");
      return;
    }
    await refreshState();
    toast.success(
      editingId ? `Achado ${editingId} atualizado.` : "Achado registrado.",
    );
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
    const res = await fetch(`/api/findings/${finding.id}`, {
      method: "DELETE",
    });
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
      "application/json;charset=utf-8",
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

  function handleDownloadMarkdown(reportScope: string) {
    const md = generateMarkdownReport(projects, findings, reportScope);
    downloadBlob(
      `relatorio-vulncase-${new Date().toISOString().slice(0, 10)}.md`,
      md,
      "text/markdown;charset=utf-8",
    );
    toast.success("Relatório Markdown exportado.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-1 md:gap-2">
            <div className="flex items-center justify-center">
              <Shield className="size-5 md:size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight">
                  VulnCase
                </span>
                {(storageMode !== "postgres" && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="secondary"
                        className="hidden gap-1 text-[11px] md:inline-flex"
                      >
                        <Timer className="h-3 w-3" />
                        Demo
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent className="flex flex-col">
                      <p>
                        O armazenamento de achados e projetos é{" "}
                        <b>temporário</b> e não persistirá entre sessões.
                      </p>
                      <p>
                        Para uso contínuo, execute o VulnCase localmente, com um
                        banco de dados PostgreSQL.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )) ||
                  undefined}
              </div>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Gestão de achados, riscos e correções de segurança
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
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
            <Button size="sm" onClick={() => openNewFindingDialog()}>
              <Plus className="mr-1.5 h-4 w-4" />
              Achado
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="relative min-w-0 max-w-full">
              <div
                aria-hidden={!canScrollTabsLeft}
                className={cn(
                  "pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-background via-background/90 to-transparent pr-4 transition-opacity duration-200",
                  canScrollTabsLeft ? "opacity-100" : "opacity-0",
                )}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  tabIndex={canScrollTabsLeft ? 0 : -1}
                  onClick={() => scrollTabs("left")}
                  aria-label="Rolar abas para a esquerda"
                  className={cn(
                    "h-7 w-7 rounded-full bg-background/80 text-muted-foreground shadow-xs backdrop-blur-xs hover:text-foreground",
                    canScrollTabsLeft
                      ? "pointer-events-auto"
                      : "pointer-events-none",
                  )}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>

              <div
                ref={tabsScrollRef}
                className="overflow-x-auto scrollbar-none"
              >
                <TabsList className="inline-flex w-max">
                  <TabsTrigger value="dashboard" className="gap-1.5">
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </TabsTrigger>
                  <TabsTrigger value="projects" className="gap-1.5">
                    <FolderKanban className="h-4 w-4" />
                    Projetos
                    <Badge
                      variant="secondary"
                      className="ml-1 h-5 px-1.5 text-[11px]"
                    >
                      {projects.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="findings" className="gap-1.5">
                    <ShieldAlert className="h-4 w-4" />
                    Achados
                    <Badge
                      variant="secondary"
                      className="ml-1 h-5 px-1.5 text-[11px]"
                    >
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
              </div>

              <div
                aria-hidden={!canScrollTabsRight}
                className={cn(
                  "pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-background via-background/90 to-transparent pl-4 transition-opacity duration-200",
                  canScrollTabsRight ? "opacity-100" : "opacity-0",
                )}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  tabIndex={canScrollTabsRight ? 0 : -1}
                  onClick={() => scrollTabs("right")}
                  aria-label="Rolar abas para a direita"
                  className={cn(
                    "h-7 w-7 rounded-full bg-background/80 text-muted-foreground shadow-xs backdrop-blur-xs hover:text-foreground",
                    canScrollTabsRight
                      ? "pointer-events-auto"
                      : "pointer-events-none",
                  )}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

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

          <TabsContent value="dashboard">
            <DashboardTab
              projects={projects}
              findings={findings}
              projectMap={projectMap}
              onViewAllFindings={() => setActiveTab("findings")}
              onSelectFinding={setSelectedFinding}
            />
          </TabsContent>

          <TabsContent value="projects">
            <ProjectsTab
              projects={projects}
              findings={findings}
              onViewProjectFindings={(projectId) => {
                setFindingFilters((prev) => ({ ...prev, project: projectId }));
                setActiveTab("findings");
              }}
              onEditProject={(project) => {
                setEditingProject(project);
                setProjectDialogOpen(true);
              }}
              onDeleteProject={handleDeleteProject}
            />
          </TabsContent>

          <TabsContent value="findings">
            <FindingsTab
              projects={projects}
              findings={findings}
              projectMap={projectMap}
              filters={findingFilters}
              onFiltersChange={(patch) =>
                setFindingFilters((prev) => ({ ...prev, ...patch }))
              }
              mode={findingsMode}
              onModeChange={setFindingsMode}
              onSelectFinding={setSelectedFinding}
              onEditFinding={(finding) => {
                setEditingFinding(finding);
                setFindingDialogOpen(true);
              }}
              onStatusChange={handleStatusChange}
            />
          </TabsContent>

          <TabsContent value="owasp">
            <OwaspTab
              findings={findings}
              onViewCategoryFindings={(categoryCode) => {
                setFindingFilters({
                  ...DEFAULT_FINDING_FILTERS,
                  search: categoryCode,
                });
                setActiveTab("findings");
              }}
              onCreateFindingForCategory={(preset) =>
                openNewFindingDialog(preset)
              }
            />
          </TabsContent>

          <TabsContent value="reports">
            <ReportsTab
              projects={projects}
              findings={findings}
              projectMap={projectMap}
              onDownloadMarkdown={handleDownloadMarkdown}
            />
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
          selectedFinding
            ? projectMap[selectedFinding.projectId]?.name || "—"
            : ""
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
