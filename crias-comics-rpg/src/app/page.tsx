import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth-server";

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "GM") {
    redirect("/gm");
  }
  if (user.characterId) {
    redirect(`/personagem/${user.characterId}`);
  }
  redirect("/api/auth/clear-session");
}
