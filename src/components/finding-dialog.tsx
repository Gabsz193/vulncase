"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  COMMON_CWES,
  DISCIPLINES,
  OWASP_TOP_10,
  SEVERITIES,
  STATUSES,
  TEAM_MEMBERS,
  type FindingRecord,
  type ProjectRecord,
} from "@/lib/catalog";
import { findPotentialDuplicates } from "@/lib/dedup";

interface FindingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: FindingRecord | null;
  presetOwasp?: { owasp: string; cwe: string } | null;
  projects: ProjectRecord[];
  existingFindings: FindingRecord[];
  onInspectExisting: (finding: FindingRecord) => void;
  onSave: (
    data: Omit<FindingRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string
  ) => Promise<void>;
}

export function FindingDialog({
  open,
  onOpenChange,
  editing,
  presetOwasp = null,
  projects,
  existingFindings,
  onInspectExisting,
  onSave,
}: FindingDialogProps) {
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [discipline, setDiscipline] = useState<string>(DISCIPLINES[1]);
  const [severity, setSeverity] = useState<string>("Alta");
  const [status, setStatus] = useState<string>("Aberto");
  const [assignee, setAssignee] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [owasp, setOwasp] = useState<string>(OWASP_TOP_10[0]);
  const [cwe, setCwe] = useState<string>(COMMON_CWES[0]);
  const [cve, setCve] = useState("");
  const [description, setDescription] = useState("");
  const [impact, setImpact] = useState("");
  const [evidence, setEvidence] = useState("");
  const [evidenceImage, setEvidenceImage] = useState("");
  const [remediation, setRemediation] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setProjectId(editing?.projectId ?? projects[0]?.id ?? "");
      setDiscipline(editing?.discipline ?? DISCIPLINES[1]);
      setSeverity(editing?.severity ?? "Alta");
      setStatus(editing?.status ?? "Aberto");
      setAssignee(editing?.assignee ?? "");
      setEndpoint(editing?.endpoint ?? "");
      setOwasp(editing?.owasp ?? presetOwasp?.owasp ?? OWASP_TOP_10[0]);
      setCwe(editing?.cwe ?? presetOwasp?.cwe ?? COMMON_CWES[0]);
      setCve(editing?.cve ?? "");
      setDescription(editing?.description ?? "");
      setImpact(editing?.impact ?? "");
      setEvidence(editing?.evidence ?? "");
      setEvidenceImage(editing?.evidenceImage ?? "");
      setRemediation(editing?.remediation ?? "");
    }
  }, [open, editing, presetOwasp, projects]);

  const duplicates = useMemo(
    () =>
      findPotentialDuplicates(
        { title, projectId, endpoint, cwe, owasp },
        existingFindings,
        editing?.id ?? null
      ),
    [title, projectId, endpoint, cwe, owasp, existingFindings, editing?.id]
  );

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setEvidenceImage(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !projectId || !description.trim() || !remediation.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          projectId,
          title: title.trim(),
          discipline,
          severity,
          status,
          assignee: assignee.trim(),
          endpoint: endpoint.trim(),
          owasp,
          cwe,
          cve: cve.trim(),
          description: description.trim(),
          impact: impact.trim(),
          evidence: evidence.trim(),
          evidenceImage,
          remediation: remediation.trim(),
        },
        editing?.id
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Editar achado (${editing.id})` : "Novo achado de segurança"}
          </DialogTitle>
          <DialogDescription>
            Documente a vulnerabilidade, classificação OWASP/CWE, evidências e correção proposta.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          {duplicates.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Possível achado duplicado detectado</AlertTitle>
              <AlertDescription className="mt-2 grid gap-2">
                {duplicates.map((m) => (
                  <div
                    key={m.finding.id}
                    className="flex items-center justify-between gap-2 rounded-md border bg-background p-2 text-foreground"
                  >
                    <div className="min-w-0 text-xs">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {m.finding.id}
                        </Badge>
                        <span className="truncate">{m.finding.title}</span>
                      </div>
                      <p className="mt-0.5 text-muted-foreground">
                        {m.score}% similaridade · {m.reasons.join(" · ")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onOpenChange(false);
                        onInspectExisting(m.finding);
                      }}
                    >
                      Abrir
                    </Button>
                  </div>
                ))}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-2">
            <Label htmlFor="find-title">Título do achado *</Label>
            <Input
              id="find-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: SQL Injection na busca de disciplinas (/api/courses)"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Projeto / Ativo *</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione um projeto" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Disciplina relacionada</Label>
              <Select value={discipline} onValueChange={setDiscipline}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DISCIPLINES.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Severidade *</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Status *</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="find-assignee">Responsável</Label>
              <Input
                id="find-assignee"
                list="vulncase-team"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Ex.: Ronald Vieira"
              />
              <datalist id="vulncase-team">
                {TEAM_MEMBERS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Categoria OWASP</Label>
              <Select value={owasp} onValueChange={setOwasp}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OWASP_TOP_10.map((o) => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>CWE</Label>
              <Select value={cwe} onValueChange={setCwe}>
                <SelectTrigger className="w-full">  
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_CWES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="find-endpoint">Endpoint / Porta / Arquivo</Label>
              <Input
                id="find-endpoint"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="Ex.: GET /api/courses?q= ou 10.0.0.3:512/tcp"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="find-cve">CVE (opcional)</Label>
              <Input
                id="find-cve"
                value={cve}
                onChange={(e) => setCve(e.target.value)}
                placeholder="Ex.: CVE-2024-12345"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="find-desc">Descrição técnica *</Label>
            <Textarea
              id="find-desc"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique a falha, causa raiz e contexto..."
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="find-impact">Impacto</Label>
            <Textarea
              id="find-impact"
              rows={2}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              placeholder="Consequências para confidencialidade, integridade ou disponibilidade..."
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="find-evidence">Evidência / PoC</Label>
            <Textarea
              id="find-evidence"
              rows={3}
              className="font-mono text-xs"
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Cole requisição HTTP, saída Nmap ou trecho de código..."
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="find-image">Evidência visual (opcional, máx. 2MB)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="find-image"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />
              {evidenceImage && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setEvidenceImage("")}
                  title="Remover imagem"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {evidenceImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={evidenceImage}
                alt="Preview da evidência"
                className="mt-1 max-h-48 rounded-md border object-contain"
              />
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="find-rem">Correção proposta *</Label>
            <Textarea
              id="find-rem"
              required
              rows={3}
              value={remediation}
              onChange={(e) => setRemediation(e.target.value)}
              placeholder="Passos recomendados ou trecho de código seguro..."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Salvar achado"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
