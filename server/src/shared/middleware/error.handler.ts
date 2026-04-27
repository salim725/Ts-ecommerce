import { Request, Response, NextFunction } from 'express'

// Interface covering Mongoose errors + custom app errors
// all fields beyond the base Error are optional
interface AppError extends Error {
    statusCode?: number
    status?: number
    code?: number
    keyValue?: Record<string, unknown>
    errors?: Record<string, { message: string }>
}

export const errorHandler = (
    err: AppError,
    req: Request,
    res: Response,
    // next is required as the 4th param so Express recognises this as an error handler
    next: NextFunction
): void => {
    console.error(err)

    // Mongoose ValidationError → 400
    if (err.name === 'ValidationError' && err.errors) {
        const errors = Object.values(err.errors).map(e => e.message)
        res.status(400).json({ status: 400, message: 'Validation error', data: errors })
        return
    }

    // Mongoose CastError (invalid ObjectId) → 404
    if (err.name === 'CastError') {
        res.status(404).json({ status: 404, message: 'Resource not found', data: null })
        return
    }

    // Duplicate key (e.g. duplicate email) → 409
    if (err.code === 11000 && err.keyValue) {
        const field = Object.keys(err.keyValue)[0]
        res.status(409).json({ status: 409, message: `${field} already exists`, data: null })
        return
    }

    // JWT errors → 401
    if (err.name === 'JsonWebTokenError') {
        res.status(401).json({ status: 401, message: 'Invalid token', data: null })
        return
    }

    if (err.name === 'TokenExpiredError') {
        res.status(401).json({ status: 401, message: 'Token expired', data: null })
        return
    }

    // Generic fallback
    const statusCode = err.statusCode ?? err.status ?? 500
    const message = process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'

    res.status(statusCode).json({
        status: statusCode,
        message,
        data: process.env.NODE_ENV === 'development' ? err.stack : null
    })
}
