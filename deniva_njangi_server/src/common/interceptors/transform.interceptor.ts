import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response as ExpressResponse } from 'express';

export interface Response<T> {
  statusCode: number;
  message: string;
  data: T;
  success: boolean;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const response = context.switchToHttp().getResponse<ExpressResponse>();
    return next.handle().pipe(
      map((data) => {
        const isObject = typeof data === 'object' && data !== null;
        return {
          statusCode: response.statusCode,
          success: true,
          message: (isObject && data.message) || 'Request successful',
          data: isObject && data.data !== undefined ? data.data : data,
        };
      }),
    );
  }
}
