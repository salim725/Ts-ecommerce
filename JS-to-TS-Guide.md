# JavaScript → TypeScript: A Guide for Your Ecommerce Backend

This guide is written specifically for **your** project. Every example comes from files you already have.

---

## 1. Setup First

### Install TypeScript & type definitions

```bash
npm install -D typescript ts-node @types/node @types/express @types/mongoose @types/bcrypt @types/jsonwebtoken @types/morgan @types/cors @types/nodemailer @types/hpp
```

### Generate `tsconfig.json`

```bash
npx tsc --init
```

Then update it with these settings for your Express + ES-module project:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Update `package.json` scripts

```json
"scripts": {
  "dev": "ts-node --esm src/server.ts",
  "build": "tsc",
  "start": "node dist/server.js"
}
```

---

## 2. Rename Files: `.js` → `.ts`

That's literally it. TypeScript files use `.ts`.

```
src/server.js              → src/server.ts
src/config/db.js           → src/config/db.ts
src/features/auth/...js    → ...ts
```

---

## 3. The Core Concept: Types

In JS you write:
```js
const name = "Ahmed"
```

In TS you *can* annotate it (though TS often infers it automatically):
```ts
const name: string = "Ahmed"
```

### Basic types you'll use:

| Type | Example |
|------|---------|
| `string` | `"hello"` |
| `number` | `42` |
| `boolean` | `true` |
| `null` | `null` |
| `undefined` | `undefined` |
| `string[]` | array of strings |
| `Record<string, unknown>` | plain object |
| `void` | function returns nothing |
| `Promise<T>` | async function returning T |

---

## 4. Typing Functions

### Your JS code (`auth.controller.js`):
```js
export const register = async (req, res) => {
    const { name, email, password } = req.body
    // ...
    return res.status(201).json({ ... })
}
```

### TypeScript version (`auth.controller.ts`):
```ts
import { Request, Response } from 'express'

export const register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body as {
        name: string
        email: string
        password: string
    }
    // ...
    res.status(201).json({ ... })
}
```

**Key changes:**
- `req` gets type `Request` from express
- `res` gets type `Response` from express
- The function return type is `Promise<void>` (async, returns nothing meaningful)
- `req.body` needs casting because Express types it as `any`

---

## 5. Typing Middleware

### Your JS (`auth.middleware.js`):
```js
export const authenticate = (req, res, next) => {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded   // ← TS will complain here!
    next()
}
```

### TypeScript version:

**Step 1** — Extend Express's `Request` type in a declaration file `src/types/express.d.ts`:
```ts
import { JwtPayload } from 'jsonwebtoken'

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload | string
    }
  }
}
```

**Step 2** — Type the middleware:
```ts
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ status: 401, message: "No token provided", data: null })
            return
        }

        const token = authHeader.split(' ')[1]
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string)
        req.user = decoded
        next()

    } catch (error) {
        res.status(401).json({ status: 401, message: "Invalid or expired token", data: null })
    }
}
```

**Key changes:**
- `NextFunction` is the type for `next`
- `process.env.JWT_SECRET` needs `as string` because env vars are `string | undefined`
- No `return res.status(...)` — instead call `res.status(...)` then `return` separately

---

## 6. Typing the Error Handler

### Your JS (`error.handler.js`):
```js
export const errorHandler = (err, req, res, next) => { ... }
```

### TypeScript version (`error.handler.ts`):
```ts
import { Request, Response, NextFunction } from 'express'

export const errorHandler = (
  err: any,           // or create a custom Error type
  req: Request,
  res: Response,
  next: NextFunction  // must be declared even if unused — Express requires 4 params
): void => {
    // same logic as before
}
```

---

## 7. Typing Mongoose Models

### Your JS (`product.model.js`):
```js
const productSchema = new mongoose.Schema({ name: String, price: Number, ... })
export default mongoose.model('Product', productSchema)
```

### TypeScript version (`product.model.ts`):

```ts
import mongoose, { Document, Schema } from 'mongoose'

// 1. Define an interface for the document
export interface IRating {
  user: mongoose.Types.ObjectId
  rating: number
  comment?: string        // ? means optional
}

export interface IProduct extends Document {
  name: string
  description: string
  price: number
  category: 'clothing' | 'electronics' | 'food' | 'computers'  // union type!
  images: string[]
  stock: number
  sold: number
  isActive: boolean
  rating: IRating[]
  averageRating: number
}

// 2. Create the schema (same as before)
const ratingSchema = new Schema<IRating>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true }
}, { timestamps: true })

const productSchema = new Schema<IProduct>({
  name:          { type: String, required: true, trim: true },
  description:   { type: String, required: true },
  price:         { type: Number, required: true, min: 0 },
  category:      { type: String, required: true, enum: ['clothing', 'electronics', 'food', 'computers'] },
  images:        { type: [String], default: [] },
  stock:         { type: Number, required: true, min: 0, default: 0 },
  sold:          { type: Number, default: 0 },
  isActive:      { type: Boolean, default: true },
  rating:        { type: [ratingSchema], default: [] },
  averageRating: { type: Number, max: 5, default: 0 }
}, { timestamps: true })

// 3. Export with the interface
export default mongoose.model<IProduct>('Product', productSchema)
```

Now when you use `Product.findById(id)`, TypeScript knows the shape of the result — autocomplete works, typos are caught.

---

## 8. Typing the Email Service

### Your JS (`auth.service.js`):
```js
export const sendVerificationEmail = async (user, token) => { ... }
```

### TypeScript version:
```ts
import { IUser } from '../users/model/user.model'  // import your User interface

export const sendVerificationEmail = async (
  user: IUser,
  token: string
): Promise<void> => {
    // same body as before
}

export const sendResetPasswordEmail = async (
  user: IUser,
  token: string
): Promise<void> => { ... }

export const send2FAEmail = async (
  user: IUser,
  code: string
): Promise<void> => { ... }
```

---

## 9. Typing `process.env`

Environment variables are always `string | undefined` in TypeScript, which causes errors.

**Create `src/types/env.d.ts`:**
```ts
declare namespace NodeJS {
  interface ProcessEnv {
    PORT?: string
    JWT_SECRET: string
    JWT_REFRESH_SECRET: string
    EMAIL_FROM: string
    EMAIL_APP_PASSWORD: string
    CLIENT_URL: string
    MONGO_URI: string
    NODE_ENV: 'development' | 'production' | 'test'
  }
}
```

Now `process.env.JWT_SECRET` is typed as `string` (not `string | undefined`) — no more `as string` casting needed everywhere.

---

## 10. Typing `server.ts`

### Your JS (`server.js`):
```js
const app = express()
const port = process.env.PORT || 3010
```

### TypeScript version (`server.ts`):
```ts
import express, { Application } from 'express'

const app: Application = express()
const port: number = parseInt(process.env.PORT || '3010', 10)
// everything else stays the same
```

---

## 11. Common Patterns — Quick Reference

| Situation | TypeScript solution |
|-----------|-------------------|
| Optional property | `comment?: string` |
| Union type (one of several values) | `'admin' \| 'user' \| 'guest'` |
| Array of type | `string[]` or `Array<string>` |
| Unknown object shape | `Record<string, unknown>` |
| Cast to a type | `value as string` |
| Nullable value | `string \| null` |
| Mongoose ObjectId | `mongoose.Types.ObjectId` |
| Async function | `async (...): Promise<void>` |

---

## 12. Common Errors You'll See (and how to fix them)

### "`req.user` does not exist on type `Request`"
→ Add the declaration file at `src/types/express.d.ts` (see section 5)

### "`process.env.X` could be undefined"
→ Use `as string`, or add `env.d.ts` (see section 9)

### "`Parameter 'req' implicitly has an 'any' type"
→ Import `Request` from `'express'` and add it as a type annotation

### "`Type 'string' is not assignable to type 'ObjectId'"
→ Cast it: `new mongoose.Types.ObjectId(id)`

### `return res.status(200).json(...)` causes type error
→ Don't `return` the response — call it, then `return` on the next line

---

## Recommended Migration Order

1. `tsconfig.json` + install packages
2. `src/types/` — create your declaration files first
3. Models — once typed, everything that uses them becomes easier
4. Middleware — `authenticate`, `errorHandler`
5. Services — `auth.service.ts`
6. Controllers — one feature at a time (auth → products → orders → users → cart)
7. Routes — simplest files, nearly no changes needed
8. `server.ts` — last

---

Happy coding! TypeScript will feel strict at first, but every error it catches is a bug you won't see at runtime. 🚀
