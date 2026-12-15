import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((err: FastifyError | Error, request, reply) => {
    const requestId = request.id;

    if (err instanceof AppError) {
      if (err.statusCode >= 500) request.log.warn({ code: err.code, details: err.details }, err.message);
      return reply.status(err.statusCode).send({
        error: { code: err.code, message: err.message, details: err.details, requestId },
      });
    }

    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request',
          details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
          requestId,
        },
      });
    }

    // Fastify-generated client errors (rate limit, malformed JSON, payload too large…)
    const status = (err as FastifyError).statusCode;
    if (status && status >= 400 && status < 500) {
      return reply.status(status).send({
        error: { code: (err as FastifyError).code ?? 'BAD_REQUEST', message: err.message, requestId },
      });
    }

    request.log.error(err);
    return reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error', requestId } });
  });

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({ error: { code: 'NOT_FOUND', message: `Route ${request.method} ${request.url.split('?')[0]} not found`, requestId: request.id } })
  );
}
