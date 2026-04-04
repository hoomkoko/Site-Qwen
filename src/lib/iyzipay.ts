export type IyzipayCallback = (err: unknown, result: Record<string, unknown>) => void;
export type IyzipayRequest = Record<string, unknown>;

export interface IyzipayClient {
  checkoutFormInitialize: {
    create: (request: IyzipayRequest, callback: IyzipayCallback) => void;
  };
  checkoutForm: {
    retrieve: (request: IyzipayRequest, callback: IyzipayCallback) => void;
  };
}

type IyzipayConstructor = new (options: {
  apiKey: string;
  secretKey: string;
  uri: string;
}) => IyzipayClient;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const Iyzipay = require('iyzipay') as IyzipayConstructor;

function getIyzipayClient(): IyzipayClient {
  const apiKey = process.env.IYZICO_API_KEY;
  const secretKey = process.env.IYZICO_SECRET_KEY;
  const uri = process.env.IYZICO_BASE_URL || 'https://sandbox-api.iyzipay.com';

  if (!apiKey || !secretKey) {
    throw new Error('IYZICO_API_KEY and IYZICO_SECRET_KEY environment variables are required');
  }

  return new Iyzipay({
    apiKey,
    secretKey,
    uri,
  });
}

let iyzipayInstance: IyzipayClient | null = null;

export function getIyzipay(): IyzipayClient {
  if (!iyzipayInstance) {
    iyzipayInstance = getIyzipayClient();
  }
  return iyzipayInstance;
}
