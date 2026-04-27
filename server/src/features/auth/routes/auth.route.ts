import express from 'express'
import { forgotPassword, login, register, verifyEmail ,resetPassword,logInForAdmin, verify2FA,logout, getMe} from '../controller/auth.controller.js'
import { validate } from '../../../shared/middleware/validate.middleware.js'
import { authenticate } from '../../../shared/middleware/auth.middleware.js'
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, verify2FaSchema } from '../auth.schema.js'
import { Router } from 'express'

const authRout:Router = express.Router()

authRout.post('/register',validate(registerSchema),register)
authRout.post('/login',validate(loginSchema),login)
authRout.get('/verify-email/:token',verifyEmail)
authRout.post('/forgot-password',validate(forgotPasswordSchema),forgotPassword)
authRout.post('/reset-password/:token', validate(resetPasswordSchema),resetPassword)
authRout.post('/admin/login',logInForAdmin)
authRout.post('/admin/verify-2fa',validate(verify2FaSchema),verify2FA)
authRout.post('/logout',authenticate,logout)
authRout.get('/me', authenticate, getMe)

export default authRout