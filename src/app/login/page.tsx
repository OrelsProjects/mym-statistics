import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/auth/authOptions";
import { destinationForExistingSession } from "@/auth/loginDestination";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

/**
 * Staff who already have a session skip Google and go straight back to /messages.
 * Agent Google sessions go to the catalog. Everyone else sees the sign-in form.
 */
export default async function LoginPage() {
  const session = await getServerSession(authOptions).catch(() => null);
  const dest = destinationForExistingSession(session);
  if (dest) redirect(dest);
  return <LoginForm />;
}
