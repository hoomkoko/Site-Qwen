/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const Iyzipay: any = require("iyzipay");

function getIyzipayClient() {
  const apiKey = process.env.IYZICO_API_KEY;
  const secretKey = process.env.IYZICO_SECRET_KEY;
  const uri = process.env.IYZICO_BASE_URL || "https://sandbox-api.iyzipay.com";

  if (!apiKey || !secretKey) {
    throw new Error("IYZICO_API_KEY and IYZICO_SECRET_KEY environment variables are required");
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
