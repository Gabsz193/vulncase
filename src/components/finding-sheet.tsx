"use client";

import { Pencil, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { STATUSES, type FindingRecord } from "@/lib/catalog";

interface FindingSheetProps {
  finding: FindingRecord | null;
  projectName: string;
  onClose: () => void;
  onEdit: (finding: FindingRecord) => void;
  onDelete: (finding: FindingRecord) => void;
  onStatusChange: (finding: FindingRecord, newStatus: string) => void;
}

export function severityBadgeVariant(
  severity: string,
): "destructive" | "default" | "secondary" | "outline" {
  if (severity === "Crítica") return "destructive";
  if (severity === "Alta") return "default";
  if (severity === "Média") return "secondary";
  return "outline";
}

export function FindingSheet({
  finding,
  projectName,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: FindingSheetProps) {
  return (
    <Sheet open={Boolean(finding)} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex w-full flex-col sm:max-w-xl">
        {finding && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono">
                  {finding.id}
                </Badge>
                <Badge variant={severityBadgeVariant(finding.severity)}>
                  {finding.severity}
                </Badge>
              </div>
              <SheetTitle className="text-left leading-snug">
                {finding.title}
              </SheetTitle>
              <SheetDescription className="text-left">
                {projectName}
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-2">
              <div className="flex items-center gap-3">
                <Label className="shrink-0 text-xs text-muted-foreground">
                  Status atual
                </Label>
                <Select
                  value={finding.status}
                  onValueChange={(val) => onStatusChange(finding, val)}
                >
                  <SelectTrigger className="w-48">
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

              <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Responsável</p>
                  <p className="font-medium">
                    {finding.assignee || "Não atribuído"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Endpoint / Alvo
                  </p>
                  <p
                    className="truncate font-mono text-xs"
                    title={finding.endpoint}
                  >
                    {finding.endpoint || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">OWASP</p>
                  <p className="text-xs">{finding.owasp || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">CWE / CVE</p>
                  <p className="text-xs">
                    {finding.cwe || "—"}
                    {finding.cve ? ` · ${finding.cve}` : ""}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Descrição técnica
                </h4>
                <p className="whitespace-pre-line text-sm">
                  {finding.description}
                </p>
              </div>

              {finding.impact && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Impacto
                  </h4>
                  <p className="whitespace-pre-line text-sm">
                    {finding.impact}
                  </p>
                </div>
              )}

              {(finding.evidence || finding.evidenceImage) && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Evidências / Prova de conceito
                  </h4>
                  {finding.evidence && (
                    <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted p-3 font-mono text-xs">
                      {finding.evidence}
                    </pre>
                  )}
                  {finding.evidenceImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={finding.evidenceImage}
                      alt="Evidência do achado"
                      className="max-h-60 rounded-md border object-contain"
                    />
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Recomendação de remediação
                </h4>
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted/50 p-3 font-mono text-xs">
                  {finding.remediation}
                </pre>
              </div>
            </div>

            <SheetFooter className="flex-row justify-between border-t pt-4">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => onDelete(finding)}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Excluir
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(finding);
                }}
              >
                <Pencil className="mr-1.5 h-4 w-4" />
                Editar achado
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
