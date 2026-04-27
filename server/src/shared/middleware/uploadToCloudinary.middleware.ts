import cloudinary from '../../config/cloudinary.js'
import { Request, Response, NextFunction } from 'express'

export const uploadToCloudinary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.files || req.files.length === 0) return next()

        const files = req.files as Express.Multer.File[]

        const uploadPromises = files.map(file => {
            return new Promise<string>((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: 'products' },
                    (error, result) => {
                        if (error) reject(error)
                        else if (result) resolve(result.secure_url)
                        else reject(new Error('No result from Cloudinary'))
                    }
                )
                stream.end(file.buffer)
            })
        })

        req.imageUrls = await Promise.all(uploadPromises)
        next()

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: 'Image upload failed',
            data: null
        })
    }
}

export const deleteFromCloudinary = async (imageUrl: string): Promise<void> => {
    try {
        const parts = imageUrl.split('/')
        const filename = parts[parts.length - 1].split('.')[0]
        const publicId = `products/${filename}`

        await cloudinary.uploader.destroy(publicId)
    } catch (error) {
        console.error('Failed to delete image from Cloudinary:', error)
    }
}
