import {
  SEED_FINDINGS,
  SEED_PROJECTS,
  type FindingRecord,
  type ProjectRecord,
} from "./catalog";
import { getPrisma } from "./prisma";

interface MemoryStore {
  projects: ProjectRecord[];
  findings: FindingRecord[];
}

const globalForMemory = globalThis as unknown as {
  vulncaseMemory: MemoryStore | undefined;
};

function getMemoryStore(): MemoryStore {
  if (!globalForMemory.vulncaseMemory) {
    globalForMemory.vulncaseMemory = {
      projects: structuredClone(SEED_PROJECTS),
      findings: structuredClone(SEED_FINDINGS),
    };
  }
  return globalForMemory.vulncaseMemory;
}

function serializeProject(p: {
  id: string;
  name: string;
  type: string;
  target: string;
  environment: string;
  criticality: string;
  owner: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}): ProjectRecord {
  return {
    id: p.id,
    name: p.name,
    type: p.type,
    target: p.target,
    environment: p.environment,
    criticality: p.criticality,
    owner: p.owner,
    description: p.description,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function serializeFinding(f: {
  id: string;
  projectId: string;
  title: string;
  severity: string;
  status: string;
  assignee: string;
  discipline: string;
  owasp: string;
  cwe: string;
  cve: string;
  endpoint: string;
  description: string;
  impact: string;
  evidence: string;
  evidenceImage: string;
  remediation: string;
  createdAt: Date;
  updatedAt: Date;
}): FindingRecord {
  return {
    id: f.id,
    projectId: f.projectId,
    title: f.title,
    severity: f.severity,
    status: f.status,
    assignee: f.assignee,
    discipline: f.discipline,
    owasp: f.owasp,
    cwe: f.cwe,
    cve: f.cve,
    endpoint: f.endpoint,
    description: f.description,
    impact: f.impact,
    evidence: f.evidence,
    evidenceImage: f.evidenceImage,
    remediation: f.remediation,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

function computeNextFindingId(existingIds: string[]): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const m = /^VULN-(\d+)$/.exec(id);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return `VULN-${String(maxNum + 1).padStart(3, "0")}`;
}

export async function getAllState(): Promise<{
  mode: "postgres" | "memory";
  projects: ProjectRecord[];
  findings: FindingRecord[];
}> {
  const prisma = getPrisma();
  if (prisma) {
    const [projects, findings] = await Promise.all([
      prisma.project.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.finding.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    return {
      mode: "postgres",
      projects: projects.map(serializeProject),
      findings: findings.map(serializeFinding),
    };
  }
  const mem = getMemoryStore();
  return {
    mode: "memory",
    projects: mem.projects,
    findings: mem.findings,
  };
}

export async function createProject(
  input: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">
): Promise<ProjectRecord> {
  const prisma = getPrisma();
  if (prisma) {
    const created = await prisma.project.create({
      data: {
        name: input.name,
        type: input.type,
        target: input.target,
        environment: input.environment || "Homologação",
        criticality: input.criticality || "Alta",
        owner: input.owner || "",
        description: input.description || "",
      },
    });
    return serializeProject(created);
  }
  const now = new Date().toISOString();
  const created: ProjectRecord = {
    id: `proj-${Date.now()}`,
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  getMemoryStore().projects.unshift(created);
  return created;
}

export async function updateProject(
  id: string,
  input: Partial<Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">>
): Promise<ProjectRecord | null> {
  const prisma = getPrisma();
  if (prisma) {
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.target !== undefined ? { target: input.target } : {}),
        ...(input.environment !== undefined ? { environment: input.environment } : {}),
        ...(input.criticality !== undefined ? { criticality: input.criticality } : {}),
        ...(input.owner !== undefined ? { owner: input.owner } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      },
    });
    return serializeProject(updated);
  }
  const mem = getMemoryStore();
  const idx = mem.projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  mem.projects[idx] = {
    ...mem.projects[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  return mem.projects[idx];
}

export async function deleteProject(id: string): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.project.delete({ where: { id } });
    return;
  }
  const mem = getMemoryStore();
  mem.projects = mem.projects.filter((p) => p.id !== id);
  mem.findings = mem.findings.filter((f) => f.projectId !== id);
}

export async function createFinding(
  input: Omit<FindingRecord, "id" | "createdAt" | "updatedAt">
): Promise<FindingRecord> {
  const prisma = getPrisma();
  if (prisma) {
    const allIds = (await prisma.finding.findMany({ select: { id: true } })).map((r) => r.id);
    const id = computeNextFindingId(allIds);
    const created = await prisma.finding.create({
      data: {
        id,
        projectId: input.projectId,
        title: input.title,
        severity: input.severity,
        status: input.status || "Aberto",
        assignee: input.assignee || "",
        discipline: input.discipline || "Segurança de Aplicações Web e Móveis",
        owasp: input.owasp || "",
        cwe: input.cwe || "",
        cve: input.cve || "",
        endpoint: input.endpoint || "",
        description: input.description,
        impact: input.impact || "",
        evidence: input.evidence || "",
        evidenceImage: input.evidenceImage || "",
        remediation: input.remediation,
      },
    });
    return serializeFinding(created);
  }
  const mem = getMemoryStore();
  const now = new Date().toISOString();
  const created: FindingRecord = {
    id: computeNextFindingId(mem.findings.map((f) => f.id)),
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  mem.findings.unshift(created);
  return created;
}

export async function updateFinding(
  id: string,
  input: Partial<Omit<FindingRecord, "id" | "createdAt" | "updatedAt">>
): Promise<FindingRecord | null> {
  const prisma = getPrisma();
  if (prisma) {
    const updated = await prisma.finding.update({
      where: { id },
      data: {
        ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.severity !== undefined ? { severity: input.severity } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.assignee !== undefined ? { assignee: input.assignee } : {}),
        ...(input.discipline !== undefined ? { discipline: input.discipline } : {}),
        ...(input.owasp !== undefined ? { owasp: input.owasp } : {}),
        ...(input.cwe !== undefined ? { cwe: input.cwe } : {}),
        ...(input.cve !== undefined ? { cve: input.cve } : {}),
        ...(input.endpoint !== undefined ? { endpoint: input.endpoint } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.impact !== undefined ? { impact: input.impact } : {}),
        ...(input.evidence !== undefined ? { evidence: input.evidence } : {}),
        ...(input.evidenceImage !== undefined ? { evidenceImage: input.evidenceImage } : {}),
        ...(input.remediation !== undefined ? { remediation: input.remediation } : {}),
      },
    });
    return serializeFinding(updated);
  }
  const mem = getMemoryStore();
  const idx = mem.findings.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  mem.findings[idx] = {
    ...mem.findings[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  return mem.findings[idx];
}

export async function deleteFinding(id: string): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.finding.delete({ where: { id } });
    return;
  }
  const mem = getMemoryStore();
  mem.findings = mem.findings.filter((f) => f.id !== id);
}

export async function resetToSeedData(): Promise<{
  mode: "postgres" | "memory";
  projects: ProjectRecord[];
  findings: FindingRecord[];
}> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.finding.deleteMany();
    await prisma.project.deleteMany();

    for (const p of SEED_PROJECTS) {
      await prisma.project.create({
        data: {
          id: p.id,
          name: p.name,
          type: p.type,
          target: p.target,
          environment: p.environment,
          criticality: p.criticality,
          owner: p.owner,
          description: p.description,
          createdAt: new Date(p.createdAt),
        },
      });
    }
    for (const f of SEED_FINDINGS) {
      await prisma.finding.create({
        data: {
          id: f.id,
          projectId: f.projectId,
          title: f.title,
          severity: f.severity,
          status: f.status,
          assignee: f.assignee,
          discipline: f.discipline,
          owasp: f.owasp,
          cwe: f.cwe,
          cve: f.cve,
          endpoint: f.endpoint,
          description: f.description,
          impact: f.impact,
          evidence: f.evidence,
          evidenceImage: f.evidenceImage,
          remediation: f.remediation,
          createdAt: new Date(f.createdAt),
          updatedAt: new Date(f.updatedAt),
        },
      });
    }
    return getAllState();
  }

  globalForMemory.vulncaseMemory = {
    projects: structuredClone(SEED_PROJECTS),
    findings: structuredClone(SEED_FINDINGS),
  };
  return getAllState();
}

export async function importBackup(payload: {
  projects: ProjectRecord[];
  findings: FindingRecord[];
}): Promise<{
  mode: "postgres" | "memory";
  projects: ProjectRecord[];
  findings: FindingRecord[];
}> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.finding.deleteMany();
    await prisma.project.deleteMany();
    for (const p of payload.projects) {
      await prisma.project.create({
        data: {
          id: p.id,
          name: p.name,
          type: p.type,
          target: p.target,
          environment: p.environment || "Homologação",
          criticality: p.criticality || "Alta",
          owner: p.owner || "",
          description: p.description || "",
          createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
        },
      });
    }
    for (const f of payload.findings) {
      await prisma.finding.create({
        data: {
          id: f.id,
          projectId: f.projectId,
          title: f.title,
          severity: f.severity,
          status: f.status || "Aberto",
          assignee: f.assignee || "",
          discipline: f.discipline || "",
          owasp: f.owasp || "",
          cwe: f.cwe || "",
          cve: f.cve || "",
          endpoint: f.endpoint || "",
          description: f.description,
          impact: f.impact || "",
          evidence: f.evidence || "",
          evidenceImage: f.evidenceImage || "",
          remediation: f.remediation,
          createdAt: f.createdAt ? new Date(f.createdAt) : new Date(),
          updatedAt: f.updatedAt ? new Date(f.updatedAt) : new Date(),
        },
      });
    }
    return getAllState();
  }

  globalForMemory.vulncaseMemory = {
    projects: structuredClone(payload.projects),
    findings: structuredClone(payload.findings),
  };
  return getAllState();
}
