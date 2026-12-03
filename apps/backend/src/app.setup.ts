import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

/** main.ts ve e2e testlerinde ortak kullanılan global yapılandırma. */
export function configureApp(app: INestApplication): void {
  const origins = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  // Nginx/LB arkasında gerçek istemci IP'si (rate limit için): TRUST_PROXY=1
  if (process.env.TRUST_PROXY) (app as NestExpressApplication).set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  // Mobil istemciler CORS'a tabi değildir; yalnızca tarayıcı origin'leri (web/admin) listelenir. Geliştirmede (liste boşsa) hepsine izin.
  app.enableCors({ origin: origins.length ? origins : true, credentials: false, maxAge: 600 });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
}
