import { callAIWithSystem } from "@/lib/ai";

type SimuladoMessageInput = {
  userName: string;
  certificationCode?: string | null;
  scorePercent: number;
  passed: boolean;
  correctAnswers: number;
  totalQuestions: number;
  bestArea: string | null;
  weakestArea: string | null;
};

function fallbackMessage(passed: boolean, firstName: string): string {
  return passed
    ? `Excelente desempenho, ${firstName}! Voce provou que esta pronto para a certificacao. Eu acredito em voce!`
    : `Nao desanime, ${firstName}! Cada tentativa e um passo a mais na sua jornada. Continue praticando — acreditamos em voce!`;
}

export async function generateSimuladoMessage(input: SimuladoMessageInput): Promise<string> {
  const name = input.userName.trim() || "estudante";
  const first = name.split(/\s+/)[0] ?? name;
  const context = [
    `Nome: ${name}`,
    `Certificacao: ${input.certificationCode ?? "AWS"}`,
    `Resultado: ${input.scorePercent}% (${input.correctAnswers}/${input.totalQuestions} questoes corretas)`,
    `Status: ${input.passed ? "APROVADO" : "NAO APROVADO"}`,
    input.bestArea ? `Melhor area: ${input.bestArea}` : null,
    input.weakestArea ? `Area mais fraca: ${input.weakestArea}` : null,
  ].filter(Boolean).join("\n");
  const systemPrompt = input.passed
    ? `Voce e o tutor motivacional do AWS Quest, um app gamificado de estudos para certificacoes AWS. Escreva uma mensagem curta (3-4 frases) em portugues, calorosa e pessoal, parabenizando o estudante por ter atingido a pontuacao minima no simulado. Mencione o esforco e dedicacao, nao apenas o resultado. Se houver uma area de destaque, elogie especificamente. Termine SEMPRE com a frase exata: "Eu acredito em voce!". Escreva apenas o texto da mensagem, sem aspas, sem prefixo.`
    : `Voce e o tutor motivacional do AWS  Quest, um app gamificado de estudos para certificacoes AWS. Escreva uma mensagem curta (3-4 frases) em portugues, acolhedora e encorajadora, para um estudante que nao atingiu a pontuacao minima no simulado. Mostre empatia real, normalize o erro como parte da jornada, e aponte um caminho concreto de melhora (se houver area fraca, mencione-a). Termine SEMPRE com a frase exata: "Nos acreditamos em voce!". Escreva apenas o texto da mensagem, sem aspas, sem prefixo.`;

  try {
    const text = await Promise.race([
      callAIWithSystem(`Dados do simulado:\n${context}\n\nEscreva a mensagem personalizada para ${first}:`, "SIMULADO_MESSAGE", systemPrompt),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 12000)),
    ]);
    return text.trim().length > 20 ? text.trim() : fallbackMessage(input.passed, first);
  } catch {
    return fallbackMessage(input.passed, first);
  }
}
