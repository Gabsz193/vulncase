"use client";

import { Lock, Plus, ShieldCheck } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { type FindingRecord } from "@/lib/catalog";
import { OWASP_TOP_10_GUIDE, VULNCASE_SELF_HARDENING } from "@/lib/owasp";

interface OwaspTabProps {
  findings: FindingRecord[];
  onViewCategoryFindings: (categoryCode: string) => void;
  onCreateFindingForCategory: (preset: { owasp: string; cwe: string }) => void;
}

export function OwaspTab({
  findings,
  onViewCategoryFindings,
  onCreateFindingForCategory,
}: OwaspTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {OWASP_TOP_10_GUIDE.map((cat) => {
          const catFindings = findings.filter((f) => f.owasp === cat.key);
          const openInCat = catFindings.filter(
            (f) => f.status !== "Corrigido" && f.status !== "Risco Aceito",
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
                  onClick={() => onViewCategoryFindings(cat.code)}
                >
                  Ver achados ({catFindings.length})
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    onCreateFindingForCategory({
                      owasp: cat.key,
                      cwe: cat.defaultCwe,
                    })
                  }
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
    </div>
  );
}
