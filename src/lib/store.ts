import {
  SEED_FINDINGS,
  SEED_PROJECTS,
  type FindingRecord,
  type ProjectRecord,
} from "./catalog";
import { getPrisma } from "./prisma";
import type {
  FindingCreateInput,
  FindingUpdateInput,
  ProjectCreateInput,
  ProjectUpdateInput,
} from "./schemas";

interface MemoryStore {
  projects: ProjectRecord[];
  findings: FindingRecord[];
}

export interface AppStateSnapshot {
  mode: "postgres" | "memory";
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

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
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
    ...p,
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
    ...f,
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

export async function getAllState(): Promise<AppStateSnapshot> {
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
  input: ProjectCreateInput,
): Promise<ProjectRecord> {
  const prisma = getPrisma();
  if (prisma) {
    const created = await prisma.project.create({ data: input });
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
  input: ProjectUpdateInput,
): Promise<ProjectRecord | null> {
  const data = stripUndefined(input);
  const prisma = getPrisma();
  if (prisma) {
    const exists = await prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) return null;
    const updated = await prisma.project.update({ where: { id }, data });
    return serializeProject(updated);
  }
  const mem = getMemoryStore();
  const idx = mem.projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  mem.projects[idx] = {
    ...mem.projects[idx],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  return mem.projects[idx];
}

export async function deleteProject(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    const { count } = await prisma.project.deleteMany({ where: { id } });
    return count > 0;
  }
  const mem = getMemoryStore();
  const prevLen = mem.projects.length;
  mem.projects = mem.projects.filter((p) => p.id !== id);
  mem.findings = mem.findings.filter((f) => f.projectId !== id);
  return mem.projects.length < prevLen;
}

export async function createFinding(
  input: FindingCreateInput,
): Promise<FindingRecord> {
  const prisma = getPrisma();
  if (prisma) {
    const allIds = (await prisma.finding.findMany({ select: { id: true } })).map(
      (r) => r.id,
    );
    const id = computeNextFindingId(allIds);
    const created = await prisma.finding.create({
      data: { id, ...input },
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
  input: FindingUpdateInput,
): Promise<FindingRecord | null> {
  const data = stripUndefined(input);
  const prisma = getPrisma();
  if (prisma) {
    const exists = await prisma.finding.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) return null;
    const updated = await prisma.finding.update({ where: { id }, data });
    return serializeFinding(updated);
  }
  const mem = getMemoryStore();
  const idx = mem.findings.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  mem.findings[idx] = {
    ...mem.findings[idx],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  return mem.findings[idx];
}

export async function deleteFinding(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    const { count } = await prisma.finding.deleteMany({ where: { id } });
    return count > 0;
  }
  const mem = getMemoryStore();
  const prevLen = mem.findings.length;
  mem.findings = mem.findings.filter((f) => f.id !== id);
  return mem.findings.length < prevLen;
}

export async function importBackup(payload: {
  projects: ProjectRecord[];
  findings: FindingRecord[];
}): Promise<AppStateSnapshot> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.$transaction(async (tx) => {
      await tx.finding.deleteMany();
      await tx.project.deleteMany();

      if (payload.projects.length > 0) {
        await tx.project.createMany({
          data: payload.projects.map((p) => ({
            ...p,
            createdAt: new Date(p.createdAt),
            ...(p.updatedAt ? { updatedAt: new Date(p.updatedAt) } : {}),
          })),
        });
      }

      if (payload.findings.length > 0) {
        await tx.finding.createMany({
          data: payload.findings.map((f) => ({
            ...f,
            createdAt: new Date(f.createdAt),
            updatedAt: new Date(f.updatedAt),
          })),
        });
      }
    });
    return getAllState();
  }

  globalForMemory.vulncaseMemory = {
    projects: structuredClone(payload.projects),
    findings: structuredClone(payload.findings),
  };
  return getAllState();
}

export async function resetToSeedData(): Promise<AppStateSnapshot> {
  return importBackup({
    projects: SEED_PROJECTS,
    findings: SEED_FINDINGS,
  });
}
