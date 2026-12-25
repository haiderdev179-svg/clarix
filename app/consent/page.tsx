import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { oauthApplication } from "@/db/schema/oauth-schema";
import { ConsentButtons } from "./consent-buttons";

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ consent_code?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/signin");

  // read the app and destination from the stored request, not from the address bar
  const { consent_code: code } = await searchParams;
  const stored = code ? await (await auth.$context).internalAdapter.findVerificationValue(code) : null;
  const request = stored && stored.expiresAt > new Date() ? JSON.parse(stored.value) : null;

  if (!code || !request || request.userId !== session.user.id) {
    return <p className="p-8 text-center">This request has expired. Start again from the app you were connecting.</p>;
  }

  const [client] = await db.select().from(oauthApplication).where(eq(oauthApplication.clientId, request.clientId));

  return (
    <main className="flex items-center justify-center min-h-dvh bg-[#212121] text-[#ececec] p-4">
      <div className="w-full max-w-110 rounded-2xl border border-[#424242] bg-[#121212] p-8 space-y-4">
        <h1 className="text-2xl font-semibold">Allow access?</h1>
        <p>
          <strong>{client?.name || "An app"}</strong> wants to search the PDFs in your Clarix account ({session.user.email}).
        </p>
        <p className="text-sm text-[#b4b4b4] break-all">
          It will receive access at: {new URL(request.redirectURI).origin}
        </p>
        <p className="text-sm text-[#b4b4b4]">Only allow this if you just started connecting this app yourself.</p>
        <ConsentButtons code={code} />
      </div>
    </main>
  );
}
