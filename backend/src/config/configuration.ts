export default () => ({
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/shri_amudha_finance?replicaSet=rs0',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev_jwt_access_secret_min_32_characters_123456',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_jwt_refresh_secret_min_32_characters_12345',
    accessExpiration: process.env.JWT_ACCESS_EXPIRATION || '15m',
    refreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',
  },
  crypto: {
    encryptionKey: process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    hmacSecret: process.env.HMAC_SECRET || 'hmac_salt_for_deterministic_hash_generation',
  },
  storage: {
    endpoint: process.env.S3_ENDPOINT || 'localhost',
    port: parseInt(process.env.S3_PORT || '9000', 10),
    useSsl: process.env.S3_USE_SSL === 'true',
    accessKey: process.env.S3_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.S3_SECRET_KEY || 'minioadminpassword',
    bucket: process.env.S3_BUCKET || 'shri-amudha-documents',
  },
  kyc: {
    provider: process.env.KYC_PROVIDER || 'mock',
    apiKey: process.env.KYC_API_KEY || '',
    cashfreeClientId: process.env.CASHFREE_CLIENT_ID || '',
    cashfreeClientSecret: process.env.CASHFREE_CLIENT_SECRET || '',
    cashfreeBaseUrl: process.env.CASHFREE_BASE_URL || 'https://sandbox.cashfree.com/verification',
  },
  whatsapp: {
    provider: process.env.WHATSAPP_PROVIDER || 'mock',
    token: process.env.WHATSAPP_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v20.0',
    templateName: process.env.WHATSAPP_TEMPLATE_NAME || '',
  },
  cashfreePg: {
    provider: process.env.CASHFREE_PG_PROVIDER || 'mock',
    clientId: process.env.CASHFREE_PG_CLIENT_ID || '',
    clientSecret: process.env.CASHFREE_PG_CLIENT_SECRET || '',
    baseUrl: process.env.CASHFREE_PG_BASE_URL || 'https://sandbox.cashfree.com/pg',
  },
  cors: {
    origins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(','),
  },
});
