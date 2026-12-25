import { getRequiredSecret } from './secrets';

export default () => ({
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3001',
  webOrigin: process.env.WEB_ORIGIN || 'http://localhost:3000',
  database: {
    url: process.env.DATABASE_URL || 'postgresql://alerte_user:alerte_secret_2026@localhost:5432/alerte_residence_db',
    ssl: process.env.DATABASE_SSL === 'true',
  },
  jwt: {
    accessSecret: getRequiredSecret('JWT_ACCESS_SECRET', 'dev_access_secret_super_secure_key_min_32_chars_2026!'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshSecret: getRequiredSecret('JWT_REFRESH_SECRET', 'dev_refresh_secret_super_secure_key_min_32_chars_2026!'),
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  storage: {
    driver: process.env.STORAGE_DRIVER || 'local',
    localDir: process.env.STORAGE_LOCAL_DIR || './uploads',
    s3: {
      endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      region: process.env.S3_REGION || 'us-east-1',
      bucket: process.env.S3_BUCKET || 'alerte-attachments',
      accessKeyId: process.env.S3_ACCESS_KEY_ID || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'minioadmin',
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
      publicBaseUrl: process.env.S3_PUBLIC_BASE_URL || 'http://localhost:9000/alerte-attachments',
    },
  },
  redis: {
    url: process.env.REDIS_URL || '',
  },
  payment: {
    driver: process.env.PAYMENT_DRIVER || 'mock',
    allowMockPaymentsInProd: process.env.ALLOW_MOCK_PAYMENTS_IN_PROD === 'true',
    cinetpay: {
      apiKey: process.env.CINETPAY_API_KEY || '',
      siteId: process.env.CINETPAY_SITE_ID || '',
      webhookSecret: process.env.CINETPAY_WEBHOOK_SECRET || '',
    },
    returnUrl: process.env.PAYMENT_RETURN_URL || 'http://localhost:3000/abonnement/retour',
    notifyUrl: process.env.PAYMENT_NOTIFY_URL || 'http://localhost:3001/payments/webhook/cinetpay',
  },
});
