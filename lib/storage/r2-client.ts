import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

interface R2Config {
  bucket: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl?: string;
}

let cachedClient: S3Client | null = null;
let cachedConfig: R2Config | null = null;

const REQUIRED_ENV_VARS = [
  'R2_BUCKET_NAME',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
];

function buildEndpoint(): string | null {
  const explicitEndpoint = process.env.R2_ENDPOINT;
  if (explicitEndpoint) {
    return explicitEndpoint;
  }

  const accountId = process.env.R2_ACCOUNT_ID;
  if (!accountId) {
    return null;
  }

  return `https://${accountId}.r2.cloudflarestorage.com`;
}

function loadConfig(): R2Config | null {
  if (cachedConfig) {
    return cachedConfig;
  }

  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    return null;
  }

  const endpoint = buildEndpoint();
  if (!endpoint) {
    return null;
  }

  cachedConfig = {
    bucket: process.env.R2_BUCKET_NAME!,
    endpoint,
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    publicBaseUrl: process.env.R2_PUBLIC_BASE_URL,
  } satisfies R2Config;

  return cachedConfig;
}

export function isR2Configured(): boolean {
  return loadConfig() !== null;
}

function ensureClient() {
  const config = loadConfig();
  if (!config) {
    throw new Error('Cloudflare R2 storage is not configured');
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      forcePathStyle: false,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  return { client: cachedClient, config };
}

export async function uploadBufferToR2({
  key,
  buffer,
  contentType,
  cacheControl = 'public, max-age=31536000',
}: {
  key: string;
  buffer: Buffer;
  contentType: string;
  cacheControl?: string;
}): Promise<{ key: string; url: string }>
{
  const { client, config } = ensureClient();

  await client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    CacheControl: cacheControl,
  }));

  return {
    key,
    url: buildPublicUrl(key, config),
  };
}

export async function deleteObjectFromR2(key: string): Promise<void> {
  const { client, config } = ensureClient();

  await client.send(new DeleteObjectCommand({
    Bucket: config.bucket,
    Key: key,
  }));
}

export function buildPublicUrl(key: string, configOverride?: R2Config): string {
  const config = configOverride ?? (cachedConfig ?? loadConfig());
  if (!config) {
    throw new Error('Cloudflare R2 storage is not configured');
  }

  const trimmedKey = key.replace(/^\/+/, '');

  if (config.publicBaseUrl) {
    return `${config.publicBaseUrl.replace(/\/$/, '')}/${trimmedKey}`;
  }

  const endpointUrl = new URL(config.endpoint);
  return `https://${config.bucket}.${endpointUrl.host}/${trimmedKey}`;
}

export function resetR2ClientCache() {
  cachedClient = null;
  cachedConfig = null;
}
