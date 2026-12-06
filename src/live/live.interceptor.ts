import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { finalize, type Observable } from 'rxjs';
import { LiveService } from './live.service';

/**
 * Holds what a web request writes until it's answered, then tells open pages at once: by then
 * its transaction has committed, so they fetch what was saved (not what was there before),
 * and the person who saved sees it as soon as their own answer comes back.
 */
@Injectable()
export class LiveFlushInterceptor implements NestInterceptor {
    constructor(private readonly live: LiveService) {}

    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        if (context.getType() !== 'http') return next.handle();
        const { result, held } = this.live.hold(() => next.handle());
        return result.pipe(finalize(() => this.live.release(held)));
    }
}
