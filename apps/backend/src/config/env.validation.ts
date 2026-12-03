/** Üretimde güvensiz/eksik yapılandırmada uygulamanın açılmasını engeller. */
export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const get = (k: string): string => (typeof env[k] === 'string' ? (env[k] as string) : '');
  const prod = get('NODE_ENV') === 'production';
  const errors: string[] = [];

  for (const k of ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) if (!get(k)) errors.push(`${k} zorunlu`);
  if (get('JWT_ACCESS_SECRET') && get('JWT_ACCESS_SECRET') === get('JWT_REFRESH_SECRET')) errors.push('JWT_ACCESS_SECRET ve JWT_REFRESH_SECRET farklı olmalı');

  if (prod) {
    for (const k of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
      if (get(k).length < 32 || get(k).startsWith('change_me')) errors.push(`${k} en az 32 karakter olmalı ve varsayılan değer kullanılamaz`);
    }
    if (!get('CORS_ORIGINS')) errors.push('CORS_ORIGINS zorunlu (virgülle ayrılmış izinli origin listesi)');
    if (get('PAYMENT_PROVIDER') !== 'stripe') errors.push('PAYMENT_PROVIDER=stripe olmalı (mock üretimde kullanılamaz)');
    if (get('PAYMENT_PROVIDER') === 'stripe' && (!get('STRIPE_SECRET_KEY') || !get('STRIPE_WEBHOOK_SECRET'))) errors.push('STRIPE_SECRET_KEY ve STRIPE_WEBHOOK_SECRET zorunlu');
  }
  if (errors.length) throw new Error(`Geçersiz ortam yapılandırması:\n - ${errors.join('\n - ')}`);
  return env;
}
