"use client";

import { useEffect, useId, useState } from "react";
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
import { ASSET_TYPES, ENVIRONMENTS, type ProjectRecord } from "@/lib/catalog";

interface ProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ProjectRecord | null;
  onSave: (
    data: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">,
    editingId?: string,
  ) => Promise<void>;
}

export function ProjectDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: ProjectDialogProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<string>(ASSET_TYPES[0]);
  const [environment, setEnvironment] = useState<string>("Homologação");
  const [criticality, setCriticality] = useState<string>("Alta");
  const [owner, setOwner] = useState("");
  const [target, setTarget] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const formId = useId();

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setType(editing?.type ?? ASSET_TYPES[0]);
      setEnvironment(editing?.environment ?? "Homologação");
      setCriticality(editing?.criticality ?? "Alta");
      setOwner(editing?.owner ?? "");
      setTarget(editing?.target ?? "");
      setDescription(editing?.description ?? "");
    }
  }, [open, editing]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !target.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          type,
          environment,
          criticality,
          owner: owner.trim(),
          target: target.trim(),
          description: description.trim(),
        },
        editing?.id,
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg pb-0">
        <DialogHeader className="shrink-0">
          <DialogTitle>
            {editing ? "Editar projeto ou ativo" : "Novo projeto ou ativo"}
          </DialogTitle>
          <DialogDescription>
            Cadastre a aplicação, API, aplicativo móvel ou segmento de rede
            avaliado.
          </DialogDescription>
        </DialogHeader>

        <form
          id={formId}
          onSubmit={handleSubmit}
          className="-mx-4 grid min-h-0 flex-auto gap-4 overflow-y-auto px-4 pt-1 scroll-fade-y"
        >
          <div className="grid gap-2">
            <Label htmlFor="proj-name">Nome *</Label>
            <Input
              id="proj-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Portal Acadêmico Web"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Tipo de ativo</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSET_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Ambiente</Label>
              <Select value={environment} onValueChange={setEnvironment}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENVIRONMENTS.map((env) => (
                    <SelectItem key={env} value={env}>
                      {env}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Criticidade</Label>
              <Select value={criticality} onValueChange={setCriticality}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Crítica", "Alta", "Média", "Baixa"].map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="proj-owner">Responsável</Label>
              <Input
                id="proj-owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="Ex.: Luiz Gabriel"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="proj-target">
              URL, IP ou identificador do alvo *
            </Label>
            <Input
              id="proj-target"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Ex.: https://app.exemplo.edu.br ou 10.0.0.3/24"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="proj-desc">Descrição</Label>
            <Textarea
              id="proj-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Escopo, stack e contexto do ativo..."
            />
          </div>
          <DialogFooter className="mb-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" form={formId} disabled={saving}>
              {saving ? "Salvando..." : "Salvar projeto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
