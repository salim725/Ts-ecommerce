import express, { Application, Request, Response } from 'express'
import helmet from 'helmet'
import cors from 'cors'
import morgan from 'morgan'
import hpp from 'hpp'
import { connectDB } from './config/db.js'
import { corsOptions } from './config/cors.js'
import { errorHandler } from './shared/middleware/error.handler.js'
import { apiLimiter, authLimiter } from './shared/middleware/rateLimiter.js'
import authRout from './features/auth/routes/auth.route.js'
import productRouter from './features/products/routes/product.route.js'
import orderRouter from './features/orders/routes/order.route.js'
import userRoute from './features/users/routes/user.route.js'
import cartRoute from './features/cart/routes/cart.route.js'

const app: Application = express()
const port = process.env.PORT || 3010

app.set('trust proxy', 1)

// ===== Security Middleware =====
app.use(helmet())
// corsOptions uses per-property callbacks (dynamic CORS) — valid at runtime but outside
// what the cors type definitions model, so we cast to bypass the static mismatch
app.use(cors(corsOptions as any))
app.use(hpp())

// ===== General Middleware =====
app.use(express.json())
app.use(morgan('dev'))
app.use('/api', apiLimiter)

// ===== Routes =====
app.use('/api/v1/auth', authLimiter, authRout)
app.use('/api/v1/products', productRouter)
app.use('/api/v1/orders', orderRouter)
app.use('/api/v1/users', userRoute)
app.use('/api/v1/cart', cartRoute)

// ===== 404 Fallback =====
app.use('/', (req: Request, res: Response) => {
    res.status(404).send('404 Not Found')
})

// ===== Global Error Handler =====
app.use(errorHandler)

await connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server is running on port: ${port}`)
        })
    })
    .catch((err: Error) => {
        console.error('Database connection failed:', err)
    })
