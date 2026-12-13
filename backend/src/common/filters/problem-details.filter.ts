import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../errors/domain-error';
import { buildProblem, type ProblemDetails } from '../errors/problem-details';

const HTTP_ERROR_CODES: Partial<Record<number, string>> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const problem = this.toProblem(exception);
    response.status(problem.status).type('application/problem+json').send(JSON.stringify(problem));
  }

  private toProblem(exception: unknown): ProblemDetails {
    if (exception instanceof DomainError) {
      return buildProblem(exception.status, exception.code, exception.message, exception.details);
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const title = typeof body === 'string' ? body : ((body as { message?: string }).message ?? exception.message);
      return buildProblem(status, HTTP_ERROR_CODES[status] ?? 'SERVICE_UNAVAILABLE', title);
    }
    console.error(exception);
    return buildProblem(500, 'SERVICE_UNAVAILABLE', 'Erro interno');
  }
}
