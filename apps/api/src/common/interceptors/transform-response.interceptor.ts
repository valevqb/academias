import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Observable } from "rxjs";
import { map } from "rxjs/operators";

import { RESPONSE_RAW_KEY } from "../constants/metadata-keys";

@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const raw = this.reflector.getAllAndOverride<boolean>(RESPONSE_RAW_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (raw === true) {
      return next.handle();
    }
    return next.handle().pipe(map((data: unknown) => ({ data })));
  }
}
