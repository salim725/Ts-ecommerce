import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { Request, Response ,NextFunction} from "express";

dotenv.config()

export const authenticate = (req:Request, res:Response, next:NextFunction) => {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                status: 401,
                message: "No token provided",
                data: null
            })
        }

        const token = authHeader.split(' ')[1]

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = decoded

        next()

    } catch (error) {
        return res.status(401).json({
            status: 401,
            message: "Invalid or expired token",
            data: null
        })
    }
}
// auth.middleware.ts
export const authorize = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = req.user

        if (!user || typeof user === 'string' || !roles.includes(user.role as string)) {
            return res.status(403).json({
                status: 403,
                message: "No permission",
                data: null
            })
        }
        next()
    }
}