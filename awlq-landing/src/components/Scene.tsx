import { useRef } from "react";
import { useInView } from "../hooks/useInView";
import { LoadedImage } from "./art";
import { useArt, type ArtKey } from "../art";

export function Scene({ wide, tall, ultra, className }: {
  wide: ArtKey; tall: ArtKey; ultra?: ArtKey; className: string;
}) {
  const art = useArt();
  const picture = useRef<HTMLPictureElement>(null);
  const visible = useInView(picture, "600px", true);
  const desktop = art(wide), portrait = art(tall), panoramic = ultra && art(ultra);
  const base = desktop.url ? desktop : portrait;
  const portraitMedia = ultra ? "(max-aspect-ratio: 1/1)" : "(max-width: 790px)";
  return <picture ref={picture} className={className} aria-hidden="true">
    {visible && base.url && <>
      {panoramic?.url && <>
        <source type="image/webp" media="(min-aspect-ratio: 21/10)" srcSet={panoramic.webpSrcSet} />
        <source media="(min-aspect-ratio: 21/10)" srcSet={panoramic.srcSet ?? panoramic.url} />
      </>}
      {portrait.url && <>
        <source type="image/webp" media={portraitMedia} srcSet={portrait.webpSrcSet} />
        <source media={portraitMedia} srcSet={portrait.srcSet ?? portrait.url} />
      </>}
      <source type="image/webp" srcSet={base.webpSrcSet} />
      <LoadedImage src={base.url} srcSet={base.srcSet} width={base.meta?.largura} height={base.meta?.altura} />
    </>}
  </picture>;
}
