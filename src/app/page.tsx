import { cookies } from "next/headers";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import WelcomeShowcasePage from "@/app/welcome/page";
import { verifyOwnerSessionToken } from "@/lib/session";

async function HomeGate() {
  const cookieStore = await cookies();
  const ownerSession = verifyOwnerSessionToken(
    cookieStore.get("qwinbot_owner_session")?.value
  );
  if (ownerSession) {
    return <DashboardShell />;
  }
  return <WelcomeShowcasePage />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<WelcomeShowcasePage />}>
      <HomeGate />
    </Suspense>
  );
}
