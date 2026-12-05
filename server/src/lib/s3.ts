import { createReadStream } from 'fs'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
  type _Object,
} from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const Bucket = process.env.S3_BUCKET

const s3Client = new S3Client({
  region: process.env.S3_REGION || 'auto',
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },
  forcePathStyle: false,
})

// Multipart upload straight from disk, so a two-hour mix never has to fit in memory.
async function uploadFile(
  key: string,
  filePath: string,
  contentType: string,
  onProgress?: (fraction: number) => void,
): Promise<void> {
  const upload = new Upload({
    client: s3Client,
    params: { Bucket, Key: key, Body: createReadStream(filePath), ContentType: contentType },
    queueSize: 4,
    partSize: 10 * 1024 * 1024,
  })
  upload.on('httpUploadProgress', (p) => {
    if (p.loaded && p.total) onProgress?.(p.loaded / p.total)
  })
  await upload.done()
}

async function objectExists(key: string): Promise<boolean> {
  try {
    await s3Client.send(new HeadObjectCommand({ Bucket, Key: key }))
    return true
  } catch (err) {
    if (err instanceof S3ServiceException && err.$metadata.httpStatusCode === 404) return false
    throw err
  }
}

async function listObjects(): Promise<_Object[]> {
  const objects: _Object[] = []
  let token: string | undefined
  do {
    const page = await s3Client.send(
      new ListObjectsV2Command({ Bucket, ContinuationToken: token }),
    )
    objects.push(...(page.Contents ?? []))
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  return objects
}

async function deleteObject(key: string): Promise<void> {
  await s3Client.send(new DeleteObjectCommand({ Bucket, Key: key }))
}

function presignGet(key: string, expiresIn: number): Promise<string> {
  return getSignedUrl(s3Client, new GetObjectCommand({ Bucket, Key: key }), { expiresIn })
}

async function getJson<T>(key: string): Promise<T | null> {
  try {
    const res = await s3Client.send(new GetObjectCommand({ Bucket, Key: key }))
    return JSON.parse(await res.Body!.transformToString()) as T
  } catch (err) {
    if (err instanceof S3ServiceException && err.$metadata.httpStatusCode === 404) return null
    throw err
  }
}

async function putJson(key: string, value: unknown): Promise<void> {
  await s3Client.send(
    new PutObjectCommand({
      Bucket,
      Key: key,
      Body: JSON.stringify(value),
      ContentType: 'application/json',
    }),
  )
}

export { s3Client, uploadFile, objectExists, listObjects, deleteObject, presignGet, getJson, putJson }
