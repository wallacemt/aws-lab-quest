export type CertificationPresetSeed = {
  code: string;
  name: string;
  description: string;
  displayOrder: number;
  examMinutes?: number;
};

export const AWS_CERTIFICATION_PRESETS: CertificationPresetSeed[] = [
  {
    code: "CLF-C02",
    name: "AWS Certified Cloud Practitioner (CLF-C02)",
    description: "Fundamentos de cloud AWS para iniciantes.",
    displayOrder: 10,
  },
  {
    code: "SAA-C03",
    name: "AWS Certified Solutions Architect - Associate (SAA-C03)",
    description: "Arquitetura de soluções seguras, resilientes e custo-efetivas.",
    displayOrder: 20,
  },
  {
    code: "DVA-C03",
    name: "AWS Certified Developer - Associate (DVA-C03)",
    description: "Desenvolvimento e troubleshooting de aplicações na AWS.",
    displayOrder: 30,
  },
  {
    code: "SOA-C03",
    name: "AWS Certified CloudOps Engineer - Associate (SOA-C03)",
    description: "Operações, observabilidade e automação de workloads AWS.",
    displayOrder: 40,
  },
  {
    code: "DEA-C01",
    name: "AWS Certified Data Engineer - Associate (DEA-C01)",
    description: "Ingestão, transformação e modelagem de dados na AWS.",
    displayOrder: 50,
  },
  {
    code: "AIF-C01",
    name: "AWS Certified AI Practitioner (AIF-C01)",
    description: "Conceitos de IA/ML e serviços gerenciados na AWS.",
    displayOrder: 60,
  },
  {
    code: "SAP-C03",
    name: "AWS Certified Solutions Architect - Professional (SAP-C03)",
    description: "Arquitetura avançada multi-conta e cenários enterprise.",
    displayOrder: 70,
  },
  {
    code: "DOP-C02",
    name: "AWS Certified DevOps Engineer - Professional (DOP-C02)",
    description: "Entrega contínua, confiabilidade e operações avançadas.",
    displayOrder: 80,
  },
  {
    code: "ANS-C01",
    name: "AWS Certified Advanced Networking - Specialty (ANS-C01)",
    description: "Redes avançadas, conectividade híbrida e performance.",
    displayOrder: 90,
  },
  {
    code: "SCS-C03",
    name: "AWS Certified Security - Specialty (SCS-C03)",
    description: "Segurança, identidade, proteção de dados e resposta a incidentes.",
    displayOrder: 100,
  },
  {
    code: "MLS-C01",
    name: "AWS Certified Machine Learning Engineer - Associate (MLS-C01)",
    description: "Construção de pipelines e deployment de modelos de ML.",
    displayOrder: 110,
  },
];

// Exam versions AWS retired, mapped to the version that replaced them. Both
// codes are the same certification: history and journeys recorded under the
// old one must keep counting for the new one.
const SUPERSEDED_CERTIFICATION_CODES: Record<string, string> = {
  "DVA-C02": "DVA-C03",
  "SAP-C02": "SAP-C03",
  "SCS-C02": "SCS-C03",
  "SOA-C02": "SOA-C03",
};

export function getCurrentCertificationCode(code: string): string {
  return SUPERSEDED_CERTIFICATION_CODES[code] ?? code;
}

/** Every version of the same certification, current one first. */
export function getEquivalentCertificationCodes(code: string): string[] {
  const current = getCurrentCertificationCode(code);
  const superseded = Object.keys(SUPERSEDED_CERTIFICATION_CODES).filter(
    (oldCode) => SUPERSEDED_CERTIFICATION_CODES[oldCode] === current,
  );
  return [current, ...superseded];
}

export function inferCertificationCode(input: string): string | null {
  const normalized = input.toLowerCase();

  if (normalized.includes("practitioner") || normalized.includes("clf")) return "CLF-C02";
  if (normalized.includes("solutions architect") && normalized.includes("professional"))
    return "SAP-C03";
  if (normalized.includes("solutions architect") || normalized.includes("saa")) return "SAA-C03";
  if (normalized.includes("developer") || normalized.includes("dva")) return "DVA-C03";
  if (
    normalized.includes("sysops") ||
    normalized.includes("cloudops") ||
    normalized.includes("soa")
  )
    return "SOA-C03";
  if (normalized.includes("data engineer") || normalized.includes("dea")) return "DEA-C01";
  if (normalized.includes("ai practitioner") || normalized.includes("aif")) return "AIF-C01";
  if (normalized.includes("devops") || normalized.includes("dop")) return "DOP-C02";
  if (normalized.includes("network") || normalized.includes("ans")) return "ANS-C01";
  if (normalized.includes("security") || normalized.includes("scs")) return "SCS-C03";
  if (normalized.includes("machine learning") || normalized.includes("mls")) return "MLS-C01";

  return null;
}
