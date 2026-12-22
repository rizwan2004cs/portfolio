import { defaultDigestDeps, handleDigest } from "@/server/digest";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

// called once a morning by the cron in vercel.json
export const GET = () => handleDigest(defaultDigestDeps());
