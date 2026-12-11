import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OFFICIAL_SKILLS } from "../src/lib/rpg-rules";

const prisma = new PrismaClient();

async function main() {
  const existingCount = await prisma.user.count();
  if (existingCount > 0) {
    console.log("Banco de dados já possui usuários. Seed ignorado.");
    return;
  }

  const gmEmail = (process.env.GM_EMAIL || "mestre@criascomics.rpg")
    .trim()
    .toLowerCase();

  const gmHash = await bcrypt.hash("mestre123", 10);
  const playerHash = await bcrypt.hash("heroi123", 10);

  // 1. Conta do Mestre (GM)
  await prisma.user.create({
    data: {
      username: "mestre",
      email: gmEmail,
      passwordHash: gmHash,
      role: "GM",
    },
  });

  // 2. Jogador 1 — Sentinela
  await prisma.user.create({
    data: {
      username: "vanguard",
      passwordHash: playerHash,
      role: "PLAYER",
      character: {
        create: {
          name: "Vanguarda Solar",
          secretIdentity: "Lucas Andrade",
          heroClass: "SENTINELA",
          level: 5,
          forca: 4,
          velocidade: 3,
          mente: 2,
          poder: 4,
          vigor: 5,
          carisma: 3,
          pvCurrent: 58,
          pvMax: 65,
          ppCurrent: 22,
          ppMax: 30,
          defenseBonus: 2,
          movement: 12,
          flightMovement: "18m",
          resistance: 82,
          heroismMask: 31,
          fameLevel: 6,
          notes: "Contato frequente com a Delegacia Central e a Defesa Civil.",
          personality:
            "Protetor incansável, otimista mesmo sob pressão e fiel ao código de não abandonar civis.",
          appearance:
            "Traje tático azul-cobalto com placas douradas foto-reativas e visor translúcido.",
          background:
            "Sobreviveu à sobrecarga de um reator orbital em testes e descobriu ser capaz de absorver e redirecionar radiação solar.",
          objective:
            "Desmantelar o Sindicato Eclipse e manter a Baía Metrópole segura.",
          skills: {
            create: OFFICIAL_SKILLS.map((s) => ({
              name: s.name,
              attribute: s.attribute,
              training:
                s.name === "Briga" || s.name === "Heroísmo"
                  ? "EXPERT"
                  : s.name === "Atletismo" ||
                      s.name === "Fortitude" ||
                      s.name === "Discurso"
                    ? "TREINADO"
                    : "DESTREINADO",
              bonus: s.name === "Heroísmo" ? 2 : 0,
            })),
          },
          attacks: {
            create: [
              {
                name: "Punho Fotônico",
                damage: "2d8 + 4",
                critValue: "19-20 (x2)",
                damageType: "Energia / Contundente",
                range: "Corpo a corpo",
                skillName: "Briga",
                description:
                  "Reveste os punhos em plasma solar condensado, capaz de rachar blindagens leves.",
                order: 0,
              },
              {
                name: "Raio da Aurora",
                damage: "3d6 + 4",
                critValue: "20 (x2)",
                damageType: "Energia Solar",
                range: "24 metros",
                skillName: "Mira",
                description:
                  "Disparo concentrado de energia luminosa disparado pelas manoplas.",
                order: 1,
              },
            ],
          },
          abilities: {
            create: [
              {
                name: "Égide Radiante",
                ppCost: 4,
                description:
                  "Projeta um campo de energia dourada que protege a si e aliados adjacentes contra dano de área até o próximo turno.",
                order: 0,
              },
              {
                name: "Propulsão Estelar",
                ppCost: 3,
                description:
                  "Acelera instantaneamente em voo, dobrando o deslocamento aéreo durante a rodada.",
                order: 1,
              },
            ],
          },
        },
      },
    },
  });

  // 3. Jogador 2 — Estrategista
  await prisma.user.create({
    data: {
      username: "espectro",
      passwordHash: playerHash,
      role: "PLAYER",
      character: {
        create: {
          name: "Sombra Tática",
          secretIdentity: "Helena Vasconcelos",
          heroClass: "ESTRATEGISTA",
          level: 5,
          forca: 2,
          velocidade: 5,
          mente: 5,
          poder: 2,
          vigor: 3,
          carisma: 3,
          pvCurrent: 42,
          pvMax: 48,
          ppCurrent: 19,
          ppMax: 24,
          defenseBonus: 3,
          movement: 12,
          flightMovement: "Planador 9m",
          resistance: 70,
          heroismMask: 23,
          fameLevel: 3,
          notes: "Mantém três esconderijos equipados nos distritos industriais.",
          personality:
            "Analítica, silenciosa e sempre com dois planos de contingência prontos.",
          appearance:
            "Traje de carbono fosco com lentes ciano de visão tática e cinto modular.",
          background:
            "Ex-analista de cibersegurança que assumiu o manto para investigar o desaparecimento de sua equipe.",
          objective:
            "Descobrir quem financia os mercenários tecnológicos nos bastidores da cidade.",
          skills: {
            create: OFFICIAL_SKILLS.map((s) => ({
              name: s.name,
              attribute: s.attribute,
              training:
                s.name === "Investigação" || s.name === "Tecnologia"
                  ? "VETERANO"
                  : s.name === "Furtividade" ||
                      s.name === "Esquiva" ||
                      s.name === "Crime" ||
                      s.name === "Percepção"
                    ? "EXPERT"
                    : "DESTREINADO",
              bonus: s.name === "Tecnologia" ? 1 : 0,
            })),
          },
          attacks: {
            create: [
              {
                name: "Lâminas de Pulso",
                damage: "2d6 + 5",
                critValue: "18-20 (x2)",
                damageType: "Cortante / Elétrico",
                range: "Corpo a corpo",
                skillName: "Acrobacia",
                description:
                  "Par de bastões retráteis com descarga não letal para neutralização rápida.",
                order: 0,
              },
            ],
          },
          abilities: {
            create: [
              {
                name: "Pulso PEM Tático",
                ppCost: 5,
                description:
                  "Detona uma microcarga eletromagnética que desativa câmeras, drones e dispositivos eletrônicos num raio de 9 metros.",
                order: 0,
              },
            ],
          },
        },
      },
    },
  });

  console.log("Seed Crias Comics RPG concluído!");
  console.log(`  Mestre (GM): ${gmEmail} / mestre123`);
  console.log("  Jogador 1:   vanguard / heroi123");
  console.log("  Jogador 2:   espectro / heroi123");
}

main()
  .catch((err) => {
    console.error("Erro no seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
