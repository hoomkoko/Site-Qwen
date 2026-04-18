import { AdminGatewayError } from './admin-gateway';

export type ServerActionResult<T = void> =
  | {
      status: 'idle';
      message: '';
      data?: undefined;
      code?: undefined;
    }
  | {
      status: 'success';
      message: string;
      data?: T;
      code?: undefined;
    }
  | {
      status: 'error';
      message: string;
      data?: undefined;
      code?: string;
    };

export const IDLE_SERVER_ACTION_RESULT: ServerActionResult = {
  status: 'idle',
  message: '',
};

export function successActionResult<T = void>(message: string, data?: T): ServerActionResult<T> {
  return {
    status: 'success',
    message,
    data,
  };
}

export function errorActionResult(message: string, code?: string): ServerActionResult {
  return {
    status: 'error',
    message,
    code,
  };
}

export function actionResultFromError(
  error: unknown,
  fallbackMessage: string,
  fallbackCode = 'unknown_error'
): ServerActionResult {
  if (error instanceof AdminGatewayError) {
    return errorActionResult(error.message, `gateway_${error.status}`);
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return errorActionResult(error.message, fallbackCode);
  }

  return errorActionResult(fallbackMessage, fallbackCode);
}
