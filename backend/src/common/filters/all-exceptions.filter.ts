import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'حدث خطأ غير متوقع في الخادم.';
    let errorCode = 'INTERNAL_SERVER_ERROR';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, unknown>;
        message = (body.message as string | string[]) ?? exception.message;
        errorCode = String(body.error ?? HttpStatus[status] ?? 'HTTP_ERROR');
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          errorCode = 'DUPLICATE_RECORD';
          message = 'القيمة المدخلة مستخدمة مسبقًا ولا يمكن تكرارها.';
          break;
        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'INVALID_RELATION';
          message = 'أحد المعرّفات المرجعية المرتبطة غير صالح أو غير موجود.';
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          errorCode = 'RECORD_NOT_FOUND';
          message = 'السجل المطلوب غير موجود.';
          break;
        case 'P2023':
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'INVALID_IDENTIFIER';
          message = 'صيغة المعرّف (UUID) غير صالحة.';
          break;
        default:
          status = HttpStatus.BAD_REQUEST;
          errorCode = 'DATABASE_ERROR';
          message = 'تعذّر تنفيذ عملية قاعدة البيانات بسبب قيود السلامة.';
      }
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      errorCode = 'VALIDATION_ERROR';
      message = 'بيانات الطلب غير صالحة أو ناقصة.';
    }

    response.status(status).json({
      statusCode: status,
      error: errorCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
