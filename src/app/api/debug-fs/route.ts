import { NextRequest, NextResponse } from "next/server";
import { readdir, stat } from "fs/promises";
import { join } from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  const cwd = process.cwd();
  const searchPaths = [
    join(cwd, "public", "uploads"),
    join(cwd, ".next", "standalone", "public", "uploads"),
    "/app/public/uploads"
  ];

  const results: any = {
    cwd,
    node_env: process.env.NODE_ENV,
    paths: {}
  };

  for (const p of searchPaths) {
    try {
      const stats = await stat(p);
      const files = await readdir(p);
      results.paths[p] = {
        exists: true,
        isDir: stats.isDirectory(),
        files: files.slice(0, 20) // show first 20
      };
    } catch (e: any) {
      results.paths[p] = {
        exists: false,
        error: e.message
      };
    }
  }

  return NextResponse.json(results);
}
