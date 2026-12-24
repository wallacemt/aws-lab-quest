import { redirect } from "next/navigation";

// A landing pública agora é o awlq-landing, servido na raiz pelo proxy; o app só encaminha para o painel.
export default function RootPage() {
  redirect("/home");
}
