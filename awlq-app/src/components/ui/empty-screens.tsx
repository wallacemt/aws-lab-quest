import { TownState } from "@/components/ui/town-state";

export function EmptyForScreens({
  text = "Nenhuma informação disponível.",
}: {
  text: string | null;
}) {
  return (
    <TownState pose="sleep">
      <p className="font-reading text-lg font-bold text-pixel-text">{text}</p>
    </TownState>
  );
}
