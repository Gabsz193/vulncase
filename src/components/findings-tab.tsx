"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Book,
  CheckCircle,
  FolderKanban,
  Hash,
  List,
  Search,
  SearchAlert,
  Settings,
  Tag,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DISCIPLINES,
  SEVERITIES,
  STATUSES,
  type FindingRecord,
  type ProjectRecord,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { severityBadgeVariant } from "./finding-sheet";

export interface FindingsFilters {
  search: string;
  project: string;
  severity: string;
  status: string;
  discipline: string;
}

interface FindingsTabProps {
  projects: ProjectRecord[];
  findings: FindingRecord[];
  projectMap: Record<string, ProjectRecord>;
  filters: FindingsFilters;
  onFiltersChange: (patch: Partial<FindingsFilters>) => void;
  mode: "table" | "kanban";
  onModeChange: (mode: "table" | "kanban") => void;
  onSelectFinding: (finding: FindingRecord) => void;
  onEditFinding: (finding: FindingRecord) => void;
  onStatusChange: (
    finding: FindingRecord,
    newStatus: string,
    openSheet?: boolean,
  ) => void;
}

export function FindingsTab({
  projects,
  findings,
  projectMap,
  filters,
  onFiltersChange,
  mode,
  onModeChange,
  onSelectFinding,
  onEditFinding,
  onStatusChange,
}: FindingsTabProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);

  const filteredFindings = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const sevOrder: Record<string, number> = {
      Crítica: 0,
      Alta: 1,
      Média: 2,
      Baixa: 3,
      Informativa: 4,
    };

    return findings
      .filter((f) => {
        if (filters.project !== "ALL" && f.projectId !== filters.project) return false;
        if (filters.severity !== "ALL" && f.severity !== filters.severity) return false;
        if (filters.status !== "ALL" && f.status !== filters.status) return false;
        if (filters.discipline !== "ALL" && f.discipline !== filters.discipline) {
          return false;
        }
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
  }, [findings, filters]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => onFiltersChange({ search: e.target.value })}
            placeholder="Buscar por ID, título, OWASP, CWE, endpoint ou responsável..."
            className="pl-9"
          />
        </div>

        <Select
          value={filters.project}
          onValueChange={(project) => onFiltersChange({ project })}
        >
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

        <Select
          value={filters.severity}
          onValueChange={(severity) => onFiltersChange({ severity })}
        >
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

        <Select
          value={filters.status}
          onValueChange={(status) => onFiltersChange({ status })}
        >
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

        <Select
          value={filters.discipline}
          onValueChange={(discipline) => onFiltersChange({ discipline })}
        >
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
            variant={mode === "table" ? "secondary" : "ghost"}
            className="h-8 px-2.5"
            onClick={() => onModeChange("table")}
          >
            <List className="mr-1 h-3.5 w-3.5" />
            Tabela
          </Button>
          <Button
            size="sm"
            variant={mode === "kanban" ? "secondary" : "ghost"}
            className="h-8 px-2.5"
            onClick={() => onModeChange("kanban")}
          >
            <FolderKanban className="mr-1 h-3.5 w-3.5" />
            Kanban
          </Button>
        </div>
      </div>

      {mode === "table" ? (
        <Card className="p-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">
                    <Hash className="mr-1 inline size-3.5" />
                    ID
                  </TableHead>
                  <TableHead>
                    <SearchAlert className="mr-2 inline size-3.5" />
                    Achado
                  </TableHead>
                  <TableHead>
                    <Book className="mr-2 inline size-3.5" />
                    Projeto
                  </TableHead>
                  <TableHead>
                    <AlertTriangle className="mr-2 inline size-3.5" />
                    Severidade
                  </TableHead>
                  <TableHead>
                    <CheckCircle className="mr-2 inline size-3.5" />
                    Status
                  </TableHead>
                  <TableHead>
                    <User className="mr-2 inline size-3.5" />
                    Responsável
                  </TableHead>
                  <TableHead>
                    <Tag className="mr-2 inline size-3.5" />
                    OWASP / CWE
                  </TableHead>
                  <TableHead className="pr-4.5 text-right">
                    <Settings className="mr-2 inline size-3.5" />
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
                      onClick={() => onSelectFinding(f)}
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
                            onEditFinding(f);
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
                    if (finding) void onStatusChange(finding, st, false);
                  }}
                  className={cn(
                    "flex min-h-[340px] flex-col transition-colors",
                    dragOverStatus === st &&
                      "border-primary bg-muted/40 ring-2 ring-primary/20",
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
                          onClick={() => onSelectFinding(f)}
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
    </div>
  );
}
