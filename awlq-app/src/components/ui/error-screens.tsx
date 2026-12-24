import { PixelButton } from "@/components/ui/pixel-button";
import { TownState } from "@/components/ui/town-state";

export function ErrorForScreens({
  error = "Ocorreu um erro.",
  load,
}: {
  error: string | null;
  load: () => void;
}) {
  return (
    <TownState pose="think" role="alert">
      <p className="font-reading text-lg font-bold text-pixel-danger">{error}</p>
      <PixelButton onClick={() => void load()}>Tentar novamente</PixelButton>
    </TownState>
  );
}
