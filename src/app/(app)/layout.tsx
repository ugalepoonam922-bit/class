import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ClassRescueProvider } from "@/components/ClassRescueContext";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    redirect("/login");
  }

  return (
    <ClassRescueProvider username={session.username}>
      <AppShell>{children}</AppShell>
    </ClassRescueProvider>
  );
}
