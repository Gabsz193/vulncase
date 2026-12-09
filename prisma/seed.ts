import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { SEED_FINDINGS, SEED_PROJECTS } from "../src/lib/catalog";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL não definida para o seed.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const existingProjects = await prisma.project.count();
    if (existingProjects > 0) {
      console.log(`Seed ignorado: já existem ${existingProjects} projeto(s) no banco.`);
      return;
    }

    for (const p of SEED_PROJECTS) {
      await prisma.project.upsert({
        where: { id: p.id },
        update: {},
        create: {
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
      await prisma.finding.upsert({
        where: { id: f.id },
        update: {},
        create: {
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

    console.log(
      `Seed concluído: ${SEED_PROJECTS.length} projetos e ${SEED_FINDINGS.length} achados inseridos.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Erro no seed:", err);
  process.exit(1);
});
