const HCAPTCHA_VERIFY_URL = "https://api.hcaptcha.com/siteverify";

export async function verifyCaptcha(token: string): Promise<boolean> {
  const secret = process.env.HCAPTCHA_SECRET_KEY;
  if (!secret) {
    // Skip verification in dev if not configured
    if (process.env.NODE_ENV !== "production") return true;
    return false;
  }

  const params = new URLSearchParams();
  params.append("response", token);
  params.append("secret", secret);

  const res = await fetch(HCAPTCHA_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  const data = await res.json();
  return data.success === true;
}
