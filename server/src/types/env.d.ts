declare namespace NodeJS {
  interface ProcessEnv {
    PORT?: string
    NODE_ENV: 'development' | 'production' | 'test'

    // Database
    MONGO_URI: string
    MONGO_URI_STANDARD?: string
    MONGO_SKIP_DNS_FIX?: string

    // Auth
    JWT_SECRET: string
    JWT_EMAIL_SECRET: string
    JWT_EXPIRE: string   // ← add this
    

    // Email
    EMAIL_FROM: string
    EMAIL_APP_PASSWORD: string

    // CORS
    CORS_CLIENTS: string

    // Cloudinary
    CLOUDINARY_CLOUD_NAME: string
    CLOUDINARY_API_KEY: string
    CLOUDINARY_API_SECRET: string
  }
}
