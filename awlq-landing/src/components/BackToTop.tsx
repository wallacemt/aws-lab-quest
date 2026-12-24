import { useEffect, useState } from "react";
import { useI18n } from "../i18n";

export function BackToTop() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY >= window.innerHeight);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!visible) return null;
  return (
    <a
      href="#inicio"
      className="pixel-button back-to-top"
      aria-label={t("backToTop")}
      title={t("backToTop")}
      data-cursor="pointer"
    >
      <span aria-hidden="true" className="top-arrow" />
    </a>
  );
}
