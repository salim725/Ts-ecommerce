# E-Commerce REST API

A production-ready ecommerce backend built with **Node.js**, **Express 5**, **TypeScript**, and **MongoDB**. Organized around a feature-based architecture with full type safety throughout.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express 5 |
| Language | TypeScript 6 (strict mode) |
| Database | MongoDB + Mongoose 9 |
| Auth | JWT (access + refresh tokens) |
| Validation | Joi |
| Image Uploads | Multer + Cloudinary |
| Security | Helmet, HPP, CORS, express-rate-limit |
| Email | Nodemailer |
| Logging | Morgan |

---

## Project Structure

```
server/src/
├── config/
│   ├── db.ts               # MongoDB connection
│   ├── cors.ts             # CORS options
│   └── cloudinary.ts       # Cloudinary config
├── features/
│   ├── auth/               # Registration, login, token refresh
│   ├── products/           # CRUD + image upload
│   ├── orders/             # Order creation and management
│   ├── cart/               # Cart operations
│   └── users/              # User profile management
├── shared/
│   └── middleware/
│       ├── auth.middleware.ts         # JWT verification
│       ├── error.handler.ts           # Global error handler
│       ├── rateLimiter.ts             # API & auth rate limits
│       ├── validate.middleware.ts     # Joi validation
│       ├── upload.middleware.ts       # Multer file handling
│       └── uploadToCloudinary.middleware.ts
├── types/
│   ├── express.d.ts        # req.user augmentation
│   └── env.d.ts            # process.env typings
└── server.ts               # App entry point
```

Each feature folder follows the same pattern: `model` → `service` → `controller` → `routes` → `schemas`. Adding a new domain means adding a folder and following the pattern — nothing else changes.

---

## API Routes

### Auth — `/api/v1/auth`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Create a new account |
| POST | `/login` | Login and receive tokens |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Invalidate refresh token |

### Products — `/api/v1/products`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List all products |
| GET | `/:id` | Get a single product |
| POST | `/` | Create product (admin) |
| PUT | `/:id` | Update product (admin) |
| DELETE | `/:id` | Delete product (admin) |

### Orders — `/api/v1/orders`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Get all orders (admin) |
| GET | `/my` | Get current user's orders |
| POST | `/` | Place an order |
| PUT | `/:id` | Update order status (admin) |

### Cart — `/api/v1/cart`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Get current user's cart |
| POST | `/` | Add item to cart |
| PUT | `/:itemId` | Update cart item quantity |
| DELETE | `/:itemId` | Remove item from cart |

### Users — `/api/v1/users`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List all users (admin) |
| GET | `/:id` | Get a user profile |
| PUT | `/:id` | Update profile |
| DELETE | `/:id` | Delete account |

---

## Getting Started

```bash
# 1. Install dependencies
cd server/src
npm install

# 2. Create a .env file
cp .env.example .env
# Fill in your values (see Environment Variables below)

# 3. Run in development mode
npx ts-node server.ts
```

### Environment Variables

```env
PORT=3010
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
EMAIL_FROM=your_email@example.com
EMAIL_APP_PASSWORD=your_email_app_password
CLIENT_URL=http://localhost:3000
NODE_ENV=development
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

## TypeScript Migration

This project was originally written in JavaScript and fully migrated to TypeScript with strict mode enabled. Key patterns used throughout:

- **Mongoose models** typed with `IUser extends Document`, `IProduct extends Document`, etc.
- **Express controllers** typed as `(req: Request, res: Response): Promise<void>`
- **`req.user`** extended via a custom declaration in `types/express.d.ts`
- **`process.env`** fully typed via `types/env.d.ts` — no more `string | undefined`

---

## Security Features

- **Helmet** — sets secure HTTP headers
- **HPP** — prevents HTTP Parameter Pollution attacks
- **Rate limiting** — separate limits for the general API and auth endpoints
- **JWT** — stateless authentication with short-lived access tokens and refresh rotation
- **Bcrypt** — password hashing with configurable salt rounds
- **Joi** — request body validation on all write endpoints

---

## Author

Built by dscode — backend developer focused on Node.js, TypeScript, and scalable REST APIs.

Open to backend and full-stack opportunities. Connect on [LinkedIn](https://linkedin.com).
