import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { AuthError } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
