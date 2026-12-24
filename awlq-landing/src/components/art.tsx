import { useState, type ComponentProps } from "react";
import { webpUrl, artUrl, useArt, useArtMetadata, type ArtKey } from "../art";
import { artDimensions } from "../art-dimensions";
export { Sprite } from "./Sprite";
export { artUrl } from "../art";

type ImageProps = ComponentProps<"img"> & { src: string };

export function LoadedImage({ src, className = "", onLoad, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState<string>();
  return (
    <img
      alt=""
      loading="lazy"
      decoding="async"
      {...props}
      src={src}
      className={`${className} art-image${loaded === src ? " is-loaded" : ""}`}
      onLoad={(event) => {
        setLoaded(src);
        onLoad?.(event);
      }}
    />
  );
}

export function ArtImage({ webpSrcSet, ...props }: ImageProps & { webpSrcSet?: string }) {
  const webp = webpSrcSet ?? webpUrl(props.src);
  const mobile = props.src.startsWith("/art/v6/bg/") ? webpUrl(props.src) : undefined;
  return (
    <picture className="art-picture">
      {mobile && <source media="(max-width: 790px)" type="image/webp" srcSet={mobile} />}
      {webp && <source type="image/webp" srcSet={webp} sizes={props.sizes} />}
      <LoadedImage {...props} />
    </picture>
  );
}

export function Art({
  name,
  upgrade,
  width,
  height,
  ...props
}: Omit<ComponentProps<"img">, "src"> & { name?: string; upgrade?: ArtKey }) {
  const getArt = useArt();
  const selected = upgrade ? getArt(upgrade, name) : undefined;
  const file = selected?.name ?? name;
  const metadata = useArtMetadata(file ?? "");
  if (!file) return null;
  const intrinsic = artDimensions[file];
  const dense = file.startsWith("/art/v6/bg/") ? file.replace(".png", "@2x.png") : undefined;
  return (
    <ArtImage
      data-art={file}
      srcSet={selected?.srcSet}
      webpSrcSet={dense ? `${webpUrl(file)} 836w, ${webpUrl(dense)} 1672w` : selected?.webpSrcSet}
      sizes={dense ? "(max-width: 790px) 400px, 100vw" : undefined}
      {...props}
      width={metadata?.largura ?? intrinsic?.[0] ?? width}
      height={metadata?.altura ?? intrinsic?.[1] ?? height}
      src={artUrl(file)}
    />
  );
}
