import {
    createProductService,
    findProductById,
    findProducts,
    findProductsByCategory,
    softDeleteProductService,
    updateProductService
} from '../products.service.js'
import { deleteFromCloudinary } from '../../../shared/middleware/uploadToCloudinary.middleware.js'
import { Request, Response } from 'express'
import Product, { IProduct } from '../model/product.model.js'
import { JwtPayload } from 'jsonwebtoken'

interface AuthPayload extends JwtPayload {
    userId: string
    role: string
}

const getAuth = (req: Request): AuthPayload => req.user as AuthPayload

// Derive filter type from what Product.find accepts — avoids FilterQuery import issues
type ProductFilter = Parameters<typeof Product.find>[0]


export const getAllProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const { category, minPrice, maxPrice } = req.query

        // Build conditions as a plain object, then cast once when passing to findProducts
        const conditions: Record<string, unknown> = { isActive: true }

        if (category && typeof category === 'string') {
            conditions.category = category
        }

        if (minPrice || maxPrice) {
            const priceFilter: Record<string, number> = {}
            if (minPrice) priceFilter.$gte = Number(minPrice)
            if (maxPrice) priceFilter.$lte = Number(maxPrice)
            conditions.price = priceFilter
        }

        const sortOption: Record<string, 1 | -1> = {}

        if (req.query.sort && typeof req.query.sort === 'string') {
            const sortField = req.query.sort
            if (sortField.startsWith('-')) {
                sortOption[sortField.substring(1)] = -1
            } else {
                sortOption[sortField] = 1
            }
        }

        const page = Number(req.query.page) || 1
        const limit = Number(req.query.limit) || 10

        const { products } = await findProducts(conditions as unknown as ProductFilter, sortOption, page, limit)
       
        res.status(200).json({
            status: 200,
            message: 'Fetch all products',
            page,
            limit,
            data: products
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: 500,
            message: 'Failed to fetch products',
            data: null
        })
    }
}


export const getProductById = async (req: Request, res: Response): Promise<void> => {
    // req.params values are always strings at runtime — cast to avoid string | string[] union
    const id = req.params.id as string

    try {
        const product = await findProductById(id)

        if (!product || !product.isActive) {
            res.status(404).json({
                status: 404,
                message: 'product not found',
                data: null
            })
            return
        }

        res.status(200).json({
            status: 200,
            message: 'found product',
            data: product
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: 500,
            message: 'product not found',
            data: null
        })
    }
}


export const createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, description, price, stock, category } = req.body

        const product = await createProductService({
            name,
            description,
            price,
            stock,
            category,
            images: req.imageUrls || []
        })

        res.status(201).json({
            status: 201,
            message: "Product created successfully",
            data: product
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: 500,
            message: "Server error",
            data: null
        })
    }
}


export const getProductsByCatgory = async (req: Request, res: Response): Promise<void> => {
    try {
        const cat = req.params.cat as string

        const products = await findProductsByCategory(cat)

        if (!products) {
            res.status(404).json({
                status: 404,
                message: "No products found in this category",
                data: []
            })
            return
        }

        res.status(200).json({
            status: 200,
            message: "Products fetched successfully",
            data: products
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: "Failed to fetch products",
            data: null
        })
    }
}


export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.params.id as string
        const { name, description, price, stock, category } = req.body

        const updateData: Partial<IProduct> = { name, description, price, stock, category }

        if (req.imageUrls && req.imageUrls.length > 0) {
            const existingProduct = await findProductById(id)
            if (existingProduct && existingProduct.images.length > 0) {
                await Promise.all(existingProduct.images.map(url => deleteFromCloudinary(url)))
            }
            updateData.images = req.imageUrls
        }

        const updatedProduct = await updateProductService(id, updateData)

        if (!updatedProduct) {
            res.status(404).json({
                status: 404,
                message: "Product not found",
                data: null
            })
            return
        }

        res.status(200).json({
            status: 200,
            message: "Product updated successfully",
            data: updatedProduct
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: "Failed to update product",
            data: null
        })
    }
}


export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.params.id as string

        const deletedProduct = await softDeleteProductService(id)

        if (!deletedProduct) {
            res.status(404).json({
                status: 404,
                message: "Product not found",
                data: null
            })
            return
        }

        if (deletedProduct.images.length > 0) {
            await Promise.all(deletedProduct.images.map(url => deleteFromCloudinary(url)))
        }

        res.status(200).json({
            status: 200,
            message: "Product soft deleted successfully",
            data: deletedProduct
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: 500,
            message: "Failed to delete product",
            data: null
        })
    }
}


export const addProductReview = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.params.id as string
        const { rating, comment } = req.body
        const { userId } = getAuth(req)

        if (!rating || rating < 1 || rating > 5) {
            res.status(400).json({
                status: 400,
                message: "Rating must be between 1 and 5",
                data: null
            })
            return
        }

        const product = await findProductById(id)

        if (!product || !product.isActive) {
            res.status(404).json({
                status: 404,
                message: "Product not found",
                data: null
            })
            return
        }

        if (!product.rating) {
            product.rating = []
        }

        const alreadyReviewed = product.rating.find(
            review => review.user.toString() === userId
        )

        if (alreadyReviewed) {
            res.status(400).json({
                status: 400,
                message: "You already reviewed this product",
                data: null
            })
            return
        }

        product.rating.push({
            user: userId as unknown as import('mongoose').Types.ObjectId,
            rating: Number(rating),
            comment
        })

        const total = product.rating.reduce((sum, item) => sum + item.rating, 0)
        product.averageRating = Number((total / product.rating.length).toFixed(1))

        await product.save()

        res.status(201).json({
            status: 201,
            message: "Review added successfully",
            data: {
                averageRating: product.averageRating,
                totalReviews: product.rating.length
            }
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
           
            status: 500,
            message: "Failed to add review",
            data: null
        })
    }
}
