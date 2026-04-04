/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const Iyzipay: any = require("iyzipay");

function getIyzipayClient() {
  const apiKey = process.env.IYZICO_API_KEY;
  const secretKey = process.env.IYZICO_SECRET_KEY;
  const uri = process.env.IYZICO_BASE_URL || "https://sandbox-api.iyzipay.com";

  if (!apiKey || !secretKey) {
    throw new Error("IYZICO_API_KEY and IYZICO_SECRET_KEY environment variables are required");
  }

  // Production'da sandbox URL'in kullanılmasını engelle
  if (process.env.NODE_ENV === "production" && uri.includes("sandbox")) {
    throw new Error(
      "FATAL: Iyzipay sandbox URL detected in production! Set IYZICO_BASE_URL to the live API endpoint."
    );
  }

  return new Iyzipay({
    apiKey,
    secretKey,
    uri,
  });
}

let iyzipayInstance: any = null;

export function getIyzipay() {
  if (!iyzipayInstance) {
    iyzipayInstance = getIyzipayClient();
  }
  return iyzipayInstance;
}
