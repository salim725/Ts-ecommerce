import User from "../../users/model/user.model.js"
import Product from "../../products/model/product.model.js"
import { Request, Response } from "express"
import { JwtPayload } from "jsonwebtoken"

export const getCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId

        const user = await User.findById(userId)
            .populate("cart.product", "name price images stock")

        if (!user) {
            res.status(404).json({
                status: 404,
                message: "User not found",
                data: null
            })
            return
        }

        let totalPrice = 0

        const items = user.cart.map(item => {
            const product = item.product as any  // populated by .populate()
            const subtotal = product.price * item.quantity
            totalPrice += subtotal

            return {
                product: item.product,
                quantity: item.quantity,
                subtotal
            }
        })

        res.status(200).json({
            status: 200,
            message: 'Fetch Cart',
            data: {
                items,
                totalItems: items.length,
                totalPrice
            }
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({
            status: 500,
            message: "Server error",
            data: null
        })
    }
}

export const addToCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId
        const { productId, quantity } = req.body

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({ status: 404, message: "User not found", data: null })
            return
        }

        const existingItem = user.cart.find(
            item => item.product.toString() === productId
        )

        if (existingItem) {
            existingItem.quantity += quantity
        } else {
            user.cart.push({
                product: productId,
                quantity: quantity || 1
            })
        }

        await user.save()

        res.status(200).json({
            status: 200,
            message: "Product added to cart",
            data: user.cart
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({
            status: 500,
            message: "Server error",
            data: null
        })
    }
}

export const updateCartItemQuantity = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId
        const { productId } = req.params
        const { quantity } = req.body

        if (!quantity || quantity < 1) {
            res.status(400).json({
                status: 400,
                message: "Quantity must be greater than 0"
            })
            return
        }

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({
                status: 404,
                message: "User not found"
            })
            return
        }

        const cartItem = user.cart.find(
            item => item.product.toString() === productId
        )

        if (!cartItem) {
            res.status(404).json({
                status: 404,
                message: "Product not found in cart",
                data: null
            })
            return
        }

        cartItem.quantity = quantity

        await user.save()

        res.status(200).json({
            status: 200,
            message: "Cart item updated successfully",
            data: user.cart
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({
            status: 500,
            message: "Server error"
        })
    }
}

export const deleteItemFromCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId
        const { productId } = req.params

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({
                status: 404,
                message: "User not found",
                data: null
            })
            return
        }

        const existingItem = user.cart.find(
            item => item.product.toString() === productId
        )

        if (!existingItem) {
            res.status(404).json({
                status: 404,
                message: "Product not found in cart",
                data: null
            })
            return
        }

        user.cart = user.cart.filter(
            item => item.product.toString() !== productId
        )

        await user.save()

        res.status(200).json({
            status: 200,
            message: "Product removed from cart",
            data: user.cart
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: "Server error",
            data: null
        })
    }
}

export const clearCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({
                status: 404,
                message: "User not found",
                data: null
            })
            return
        }

        user.cart = []

        await user.save()

        res.status(200).json({
            status: 200,
            message: "Cart cleared successfully",
            data: []
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: "Server error",
            data: null
        })
    }
}

export const syncCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req.user as JwtPayload).userId
        const { items } = req.body

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({
                status: 404,
                message: "User not found"
            })
            return
        }

        for (const item of items) {
            const product = await Product.findById(item.productId)
            if (!product) continue

            const existingItem = user.cart.find(
                p => p.product.toString() === item.productId
            )

            if (existingItem) {
                existingItem.quantity += item.quantity

                if (existingItem.quantity > product.stock) {
                    existingItem.quantity = product.stock
                }
            } else {
                const quantity = Math.min(item.quantity, product.stock)

                user.cart.push({
                    product: item.productId,
                    quantity
                })
            }
        }

        await user.save()

        res.status(200).json({
            status: 200,
            message: "Cart synced successfully",
            data: user.cart
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            message: (error as Error).message
        })
    }
}
