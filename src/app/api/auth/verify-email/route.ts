export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";
import { sendWelcomeEmail } from "@/lib/email";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  if (!token) {
    return NextResponse.redirect(`${baseUrl}/login?error=invalid-token`);
  }

  try {
    const user = await prisma.user.findFirst({
      where: { verificationToken: token },
    });

    if (!user) {
      return NextResponse.redirect(`${baseUrl}/login?error=invalid-token`);
    }

    if (user.emailVerified) {
      return NextResponse.redirect(`${baseUrl}/login?verified=already`);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: new Date(), verificationToken: null },
    });

    log("info", "EMAIL_VERIFIED", { userId: user.id });

    // Send welcome email after verification
    if (user.email) {
      sendWelcomeEmail({ name: user.name ?? "", email: user.email });
    }

    return NextResponse.redirect(`${baseUrl}/login?verified=true`);
  } catch {
    return NextResponse.redirect(`${baseUrl}/login?error=verification-failed`);
  }
}
