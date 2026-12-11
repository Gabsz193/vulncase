"use client";

import { useMemo, useState } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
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
import { type FindingRecord, type ProjectRecord } from "@/lib/catalog";
import { severityBadgeVariant } from "./finding-sheet";

interface ProjectsTabProps {
  projects: ProjectRecord[];
  findings: FindingRecord[];
  onViewProjectFindings: (projectId: string) => void;
  onEditProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
}

export function ProjectsTab({
  projects,
  findings,
  onViewProjectFindings,
  onEditProject,
  onDeleteProject,
}: ProjectsTabProps) {
  const [projectSearch, setProjectSearch] = useState("");

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      [p.name, p.type, p.target, p.owner, p.environment]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [projects, projectSearch]);

  return (
    <div className="space-y-4">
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
              (f) => f.status !== "Corrigido" && f.status !== "Risco Aceito",
            ).length;
            const critCount = pFindings.filter(
              (f) =>
                f.severity === "Crítica" &&
                f.status !== "Corrigido" &&
                f.status !== "Risco Aceito",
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
                  <div className="break-all rounded-md border bg-muted/50 px-2.5 py-1.5 font-mono text-xs">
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
                <CardFooter className="justify-between border-t py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewProjectFindings(p.id)}
                  >
                    Ver achados
                  </Button>
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onEditProject(p)}
                      title="Editar projeto"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => onDeleteProject(p)}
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
    </div>
  );
}
