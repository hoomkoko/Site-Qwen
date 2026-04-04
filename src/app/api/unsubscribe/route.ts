export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyUnsubscribeToken } from "@/lib/email";
import { log } from "@/lib/logger";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  const email = verifyUnsubscribeToken(token);
  if (!email) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
  }

  try {
    // Verify user exists
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    log("info", "USER_UNSUBSCRIBED", { details: { email } });

    return new NextResponse(
      `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title></head>
<body style="font-family:'Segoe UI',Arial,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f8fafc;">
  <div style="text-align:center;max-width:400px;padding:40px;">
    <h1 style="color:#1e293b;font-size:24px;">Unsubscribed</h1>
    <p style="color:#64748b;font-size:16px;line-height:1.6;">You have been unsubscribed from marketing emails. You will still receive transactional emails (booking confirmations, password resets, etc.).</p>
  </div>
</body>
</html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  } catch {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
}
