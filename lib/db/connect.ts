import dns from "node:dns";
import mongoose from 'mongoose'
import { env } from '@/lib/env'

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }

// Next.js hot reloads modules in dev, so the connection lives on globalThis to avoid opening a new one every time.
const globalCache = globalThis as typeof globalThis & { __mongoose?: MongooseCache }
const cache: MongooseCache = (globalCache.__mongoose ??= { conn: null, promise: null })

export async function connectDb() {
  if (cache.conn) return cache.conn
  dns.setServers(["1.1.1.1", "8.8.8.8"]);
  cache.promise ??= mongoose.connect(env().MONGODB_URI, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
  })

  try {
    cache.conn = await cache.promise
  } catch (error) {
    cache.promise = null
    throw error
  }

  return cache.conn
}
