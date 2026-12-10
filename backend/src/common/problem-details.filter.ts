import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from './domain-error';
import { buildProblem, type ProblemDetails } from './problem-details';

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
      return buildProblem(status, 'VALIDATION_FAILED', title);
    }
    console.error(exception);
    return buildProblem(500, 'SERVICE_UNAVAILABLE', 'Erro interno');
  }
}
