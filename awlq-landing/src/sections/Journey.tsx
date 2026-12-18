import { ArtImage } from "../components/art";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "../smooth-scroll";

const steps = [
  { title: "Escolha sua certificação", text: "Escolha o exame e comece uma trilha no seu nível.", alt: "Nimbo ao lado de uma placa em uma bifurcação no campo" },
  { title: "Jogue as missões", text: "Resolva questões e desafios da AWS para ganhar XP e abrir a próxima fase.", alt: "Nimbo atravessa um corredor de servidores iluminado" },
  { title: "Prepare-se para o exame", text: "Teste seu ritmo no simulado final e revise os pontos em que ainda precisa evoluir.", alt: "Pódio com um troféu e fogos de artifício ao amanhecer" },
];

export function Journey() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference) and (min-height: 700px)", () => {
        setPinned(true);
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: "+=200%",
          pin: true,
          scrub: true,
          onUpdate: (self) => {
            if (progress.current) progress.current.style.transform = `scaleX(${self.progress})`;
            setStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length)));
          },
        });
        return () => {
          setPinned(false);
          progress.current?.style.removeProperty("transform");
        };
      });
      return () => media.revert();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="jornada" className={`section journey${pinned ? " journey-pinned" : ""}`} aria-labelledby="journey-title">
      <div className="shell journey-inner">
        <div>
          <h2 id="journey-title">Sua jornada em três fases.</h2>
          <div className="xp-track journey-progress" aria-hidden="true"><span ref={progress} style={{ "--phase": (step + 1) / steps.length } as React.CSSProperties} /></div>
          <ol className="journey-steps">
            {steps.map((item, index) => (
              <li className={`journey-step${index === step ? " is-active" : ""}`} key={item.title} aria-current={index === step ? "step" : undefined}>
                <span className="pixel-label journey-num" aria-hidden="true">0{index + 1}</span>
                <div>
                  <h3>{pinned ? item.title : <button type="button" onClick={() => setStep(index)} aria-pressed={step === index}>{item.title}</button>}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <figure className="journey-screen pixel-box">
          <div className="journey-images">
            {steps.map((item, index) => (
              <ArtImage className={index === step ? "is-active" : ""} key={item.title} aria-hidden={index !== step}
                src={`/art/journey-${index + 1}.png`} width="1200" height="900" alt={item.alt} loading="lazy" decoding="async" />
            ))}
          </div>
          <figcaption className="pixel-label">Fase 0{step + 1} / 03</figcaption>
        </figure>
      </div>
    </section>
  );
}
