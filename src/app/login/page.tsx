import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/auth/authOptions";
import { destinationForExistingSession } from "@/auth/loginDestination";
import { firstPermittedPath } from "@/lib/permissions";
import { permissionsForEmail } from "@/lib/permissions.server";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

/**
 * Staff who already have a session skip Google and go straight back to /messages.
 * Agent Google sessions go to the catalog. Everyone else sees the sign-in form.
 */
export default async function LoginPage() {
  const session = await getServerSession(authOptions).catch(() => null);
  let limitedHome: string | undefined;
  if (session?.user?.limited) {
    const map = await permissionsForEmail(session.user.email);
    limitedHome = firstPermittedPath(map);
  }
  const dest = destinationForExistingSession(session, limitedHome);
  if (dest) redirect(dest);
  return <LoginForm />;
}
