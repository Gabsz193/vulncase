import { VulnCaseApp } from "@/components/vulncase-app";
import { getAllState } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { mode, projects, findings } = await getAllState();
  return (
    <VulnCaseApp
      initialProjects={projects}
      initialFindings={findings}
      storageMode={mode}
    />
  );
}
