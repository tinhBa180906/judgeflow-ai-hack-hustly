import type {
  ApiErrorResponse,
  EvaluateSubmissionRequest,
  EvaluateSubmissionResponse,
  ExtractRubricRequest,
  ExtractRubricResponse,
  GenerateFeedbackRequest,
  GenerateFeedbackResponse,
  HealthCheckResponse,
} from '../types/judgeflow.ts';

export const MAX_CLIENT_PDF_BYTES = Math.floor(3.5 * 1024 * 1024); // ~3.5 MB

export class FrontendApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryable: boolean;

  constructor(status: number, code: string, message: string, retryable: boolean) {
    super(message);
    this.name = 'FrontendApiError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errPayload = parsed as ApiErrorResponse | null;
    if (errPayload?.error) {
      throw new FrontendApiError(
        response.status,
        errPayload.error.code,
        errPayload.error.message,
        errPayload.error.retryable
      );
    }
    throw new FrontendApiError(
      response.status,
      'HTTP_ERROR',
      `Yêu cầu API thất bại với mã lỗi HTTP ${response.status}.`,
      response.status >= 500
    );
  }

  return parsed as T;
}

export async function checkHealth(): Promise<HealthCheckResponse> {
  const response = await fetch('/api/health', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<HealthCheckResponse>(response);
}

/**
 * Backwards-compatible alias used by App.tsx shell.
 */
export const fetchApiHealth = checkHealth;

export async function extractRubric(
  payload: ExtractRubricRequest
): Promise<ExtractRubricResponse> {
  const response = await fetch('/api/extract-rubric', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<ExtractRubricResponse>(response);
}

export async function evaluateSubmission(
  payload: EvaluateSubmissionRequest
): Promise<EvaluateSubmissionResponse> {
  const response = await fetch('/api/evaluate-submission', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<EvaluateSubmissionResponse>(response);
}

export async function generateFeedback(
  payload: GenerateFeedbackRequest
): Promise<GenerateFeedbackResponse> {
  const response = await fetch('/api/generate-feedback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<GenerateFeedbackResponse>(response);
}

/**
 * Converts a browser File (PDF) to a pure base64 string with a 3.5 MB payload guard.
 */
export async function fileToBase64(file: File): Promise<string> {
  if (file.size > MAX_CLIENT_PDF_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new FrontendApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      `File "${file.name}" có dung lượng ${sizeMb} MB, vượt giới hạn 3.5 MB. Vui lòng nén PDF trước khi tải lên.`,
      false
    );
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Không thể đọc nội dung file sang base64.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      const pureBase64 = commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result;
      resolve(pureBase64);
    };
    reader.onerror = () => {
      reject(new Error(`Lỗi khi đọc file "${file.name}".`));
    };
    reader.readAsDataURL(file);
  });
}
