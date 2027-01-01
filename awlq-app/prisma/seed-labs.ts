/**
 * Publica os labs escritos pela equipe (prisma/labs) no banco de DATABASE_URL.
 *
 * Só cria os que faltam. Labs que já existem ficam como estão, para não desfazer
 * edições do admin. Para trazer de volta o texto original de todos, use `--update`:
 * ele troca o conteúdo e mantém a situação (publicado, rascunho ou arquivado).
 *
 * Run: cd awlq-app && bun run db:seed:labs
 */
import { findLabBodyProblems } from "@/features/labs/lib/lab-body";
import { labDiagramSchema } from "@/features/labs/lib/lab-diagram";
import { prisma } from "@/lib/prisma";
import { CURATED_LABS, readCuratedLabBody } from "./labs";

const update = process.argv.includes("--update");

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "postgres://nenhum").host;
  console.log(`Banco: ${host}${update ? " (atualizando os existentes)" : ""}`);

  for (const [index, lab] of CURATED_LABS.entries()) {
    const body = readCuratedLabBody(lab.slug);
    const problems = findLabBodyProblems(body);
    if (problems.length > 0) throw new Error(`${lab.slug}: ${problems.join(" ")}`);

    const data = { ...lab, diagram: labDiagramSchema.parse(lab.diagram), body };
    const existing = await prisma.lab.findUnique({
      where: { slug: lab.slug },
      select: { id: true },
    });
    if (!existing) {
      await prisma.lab.create({
        data: {
          ...data,
          displayOrder: index,
          source: "curated",
          status: "published",
          publishedAt: new Date(),
        },
      });
      console.log(`criado      ${lab.slug}`);
    } else if (update) {
      await prisma.lab.update({ where: { id: existing.id }, data });
      console.log(`atualizado  ${lab.slug}`);
    } else {
      console.log(`mantido     ${lab.slug}`);
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
