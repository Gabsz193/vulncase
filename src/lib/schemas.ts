import { z } from "zod";
import {
  ASSET_TYPES,
  CRITICALITIES,
  DISCIPLINES,
  ENVIRONMENTS,
  SEVERITY_IDS,
  STATUSES,
} from "./catalog";

export const idParamSchema = z.object({
  id: z.string().trim().min(1, "Identificador inválido"),
});

/**
 * Esquema base de Projeto/Ativo (sem `.default`).
 */
export const projectFormSchema = z.object({
  name: z.string().trim().min(1, "Nome do projeto é obrigatório"),
  type: z.enum(ASSET_TYPES, "Tipo de ativo inválido"),
  target: z.string().trim().min(1, "Alvo (URL, IP ou identificador) é obrigatório"),
  environment: z.enum(ENVIRONMENTS, "Ambiente inválido"),
  criticality: z.enum(CRITICALITIES, "Criticidade inválida"),
  owner: z.string().trim(),
  description: z.string().trim(),
});

/**
 * Esquema de criação (`POST /api/projects`), aplicando defaults nos campos opcionais.
 */
export const projectCreateSchema = z.object({
  name: projectFormSchema.shape.name,
  type: projectFormSchema.shape.type.default("Aplicação Web"),
  target: projectFormSchema.shape.target,
  environment: projectFormSchema.shape.environment.default("Homologação"),
  criticality: projectFormSchema.shape.criticality.default("Alta"),
  owner: projectFormSchema.shape.owner.default(""),
  description: projectFormSchema.shape.description.default(""),
});

/**
 * Esquema de atualização parcial (`PATCH /api/projects/[id]`).
 */
export const projectUpdateSchema = projectFormSchema
  .partial()
  .refine(
    (data) => Object.values(data).some((v) => v !== undefined),
    "Informe ao menos um campo para atualizar",
  );

/**
 * Esquema base de Achado (sem `.default`).
 */
export const findingFormSchema = z.object({
  projectId: z.string().trim().min(1, "Projeto é obrigatório"),
  title: z.string().trim().min(1, "Título do achado é obrigatório"),
  severity: z.enum(SEVERITY_IDS, "Severidade inválida"),
  status: z.enum(STATUSES, "Status inválido"),
  assignee: z.string().trim(),
  discipline: z.enum(DISCIPLINES, "Disciplina inválida"),
  owasp: z.string().trim(),
  cwe: z.string().trim(),
  cve: z.string().trim(),
  endpoint: z.string().trim(),
  description: z.string().trim().min(1, "Descrição técnica é obrigatória"),
  impact: z.string().trim(),
  evidence: z.string().trim(),
  evidenceImage: z.string(),
  remediation: z.string().trim().min(1, "Correção proposta é obrigatória"),
});

/**
 * Esquema de criação (`POST /api/findings`), aplicando defaults nos campos opcionais.
 */
export const findingCreateSchema = z.object({
  projectId: findingFormSchema.shape.projectId,
  title: findingFormSchema.shape.title,
  severity: findingFormSchema.shape.severity.default("Alta"),
  status: findingFormSchema.shape.status.default("Aberto"),
  assignee: findingFormSchema.shape.assignee.default(""),
  discipline: findingFormSchema.shape.discipline.default(
    "Segurança de Aplicações Web e Móveis",
  ),
  owasp: findingFormSchema.shape.owasp.default(""),
  cwe: findingFormSchema.shape.cwe.default(""),
  cve: findingFormSchema.shape.cve.default(""),
  endpoint: findingFormSchema.shape.endpoint.default(""),
  description: findingFormSchema.shape.description,
  impact: findingFormSchema.shape.impact.default(""),
  evidence: findingFormSchema.shape.evidence.default(""),
  evidenceImage: findingFormSchema.shape.evidenceImage.default(""),
  remediation: findingFormSchema.shape.remediation,
});

/**
 * Esquema de atualização parcial (`PATCH /api/findings/[id]`).
 */
export const findingUpdateSchema = findingFormSchema
  .partial()
  .refine(
    (data) => Object.values(data).some((v) => v !== undefined),
    "Informe ao menos um campo para atualizar",
  );

const optionalTimestampSchema = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), "Data/hora inválida")
  .optional()
  .transform((val) => val ?? new Date().toISOString());

export const backupProjectSchema = projectCreateSchema.extend({
  id: z.string().trim().min(1, "ID do projeto é obrigatório"),
  createdAt: optionalTimestampSchema,
  updatedAt: optionalTimestampSchema,
});

export const backupFindingSchema = findingCreateSchema.extend({
  id: z.string().trim().min(1, "ID do achado é obrigatório"),
  createdAt: optionalTimestampSchema,
  updatedAt: optionalTimestampSchema,
});

/**
 * Esquema de importação de backup (`POST /api/state`) com validação de integridade referencial.
 */
export const backupImportSchema = z
  .object({
    projects: z.array(backupProjectSchema),
    findings: z.array(backupFindingSchema),
  })
  .superRefine((data, ctx) => {
    const projectIds = new Set<string>();
    data.projects.forEach((project, index) => {
      if (projectIds.has(project.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["projects", index, "id"],
          message: `ID de projeto duplicado no backup: ${project.id}`,
        });
      }
      projectIds.add(project.id);
    });

    const findingIds = new Set<string>();
    data.findings.forEach((finding, index) => {
      if (findingIds.has(finding.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["findings", index, "id"],
          message: `ID de achado duplicado no backup: ${finding.id}`,
        });
      }
      findingIds.add(finding.id);

      if (!projectIds.has(finding.projectId)) {
        ctx.addIssue({
          code: "custom",
          path: ["findings", index, "projectId"],
          message: `Projeto "${finding.projectId}" referenciado pelo achado "${finding.id}" não existe no backup`,
        });
      }
    });
  });

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;

export type FindingFormValues = z.infer<typeof findingFormSchema>;
export type FindingCreateInput = z.infer<typeof findingCreateSchema>;
export type FindingUpdateInput = z.infer<typeof findingUpdateSchema>;

export type BackupImportInput = z.infer<typeof backupImportSchema>;
