import mongoose from 'mongoose'
import Order from '../model/order.model.js'
import { IOrderItem } from '../model/order.model.js'
import Product from '../../products/model/product.model.js'
import User from '../../users/model/user.model.js'
import { IUser } from '../../users/model/user.model.js'
import { Request, Response } from 'express'
import { JwtPayload } from 'jsonwebtoken'
import { sendOrderConfirmationEmail, sendOrderStatusUpdateEmail } from '../order.service.js'

// Shape of the payload our auth middleware puts on req.user
interface AuthPayload extends JwtPayload {
    userId: string
    role: string
}

// Helper so every controller can safely read userId / role from req.user
const getAuth = (req: Request): AuthPayload => req.user as AuthPayload


export const createOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { items, shippingAddress, paymentMethod, notes } = req.body
        const { userId } = getAuth(req)

        let totalPrice = 0
        const orderItems: IOrderItem[] = []

        // Use Parameters<> to match the exact type Product.bulkWrite expects,
        // avoiding a version conflict between mongoose's bundled mongodb and the direct mongodb package
        const bulkOps: Parameters<typeof Product.bulkWrite>[0] = []

        for (const item of items) {
            const product = await Product.findById(item.productId)

            if (!product || !product.isActive) {
                res.status(404).json({
                    success: false,
                    message: 'Product not found'
                })
                return
            }

            if (product.stock < item.quantity) {
                res.status(400).json({
                    success: false,
                    message: `Not enough stock for ${product.name}`
                })
                return
            }

            totalPrice += product.price * item.quantity

            orderItems.push({
                product: product._id as mongoose.Types.ObjectId,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                image: product.images?.[0] || ''
            })

            bulkOps.push({
                updateOne: {
                    filter: { _id: product._id },
                    update: {
                        $inc: {
                            stock: -item.quantity,
                            sold: item.quantity
                        }
                    }
                }
            })
        }

        const order = await Order.create({
            user: userId,
            items: orderItems,
            shippingAddress,
            totalPrice,
            paymentMethod,
            notes
        })

        // one single DB call instead of one per product
        await Product.bulkWrite(bulkOps)

        // clear the user's cart
        await User.findByIdAndUpdate(userId, { cart: [] })

        // send confirmation email
        const user = await User.findById(userId)
        await sendOrderConfirmationEmail(user, order)

        res.status(201).json({
            success: true,
            data: order
        })

    } catch (error) {
        console.log('ORDER ERROR:', error)
        res.status(500).json({
            success: false,
            message: (error as Error).message
        })
    }
}


export const getAllOrdersToUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = getAuth(req)

        const orders = await Order.find({ user: userId })
            .sort({ createdAt: -1 })
            .populate('items.product', 'name price images')

        res.status(200).json({
            success: true,
            message: "User orders fetched successfully",
            data: orders
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Failed to fetch orders"
        })
    }
}


export const getOrderById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params
        const { userId, role: userRole } = getAuth(req)

        const order = await Order.findById(id).populate('items.product', 'name price images')

        if (!order) {
            res.status(404).json({
                success: false,
                message: "Order not found"
            })
            return
        }

        if (userRole !== 'admin' && order.user.toString() !== userId) {
            res.status(403).json({
                success: false,
                message: "Not authorized to view this order"
            })
            return
        }

        res.status(200).json({
            success: true,
            message: "Order found successfully",
            data: order
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}


export const getAllOrders = async (req: Request, res: Response): Promise<void> => {
    try {
        const page = Number(req.query.page) || 1
        const limit = Number(req.query.limit) || 10
        const skip = (page - 1) * limit

        const total = await Order.countDocuments()

        const orders = await Order.find()
            .populate('user', 'name email')
            .populate('items.product', 'name price images')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        res.status(200).json({
            success: true,
            page,
            totalPages: Math.ceil(total / limit),
            totalOrders: total,
            data: orders
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}


export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params
        const { orderStatus } = req.body

        const order = await Order.findById(id).populate('user', 'name email')

        if (!order) {
            res.status(404).json({
                status: 404,
                success: false,
                message: "Order not found"
            })
            return
        }

        order.orderStatus = orderStatus
        await order.save()

        // order.user is populated at runtime - cast so TypeScript is happy
        await sendOrderStatusUpdateEmail(order.user as unknown as IUser, order)

        res.status(200).json({
            status: 200,
            success: true,
            message: "Order status updated successfully",
            data: order
        })

    } catch (error) {
        res.status(500).json({
            status: 500,
            success: false,
            message: "Server error"
        })
    }
}


export const cancelOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params
        const { userId } = getAuth(req)

        const order = await Order.findById(id)

        if (!order) {
            res.status(404).json({
                success: false,
                message: "Order not found"
            })
            return
        }

        if (order.user.toString() !== userId) {
            res.status(403).json({
                success: false,
                message: "Not authorized to cancel this order"
            })
            return
        }

        if (order.orderStatus !== 'pending') {
            res.status(400).json({
                success: false,
                message: "Only pending orders can be cancelled"
            })
            return
        }

        // restore stock for every item in the cancelled order
        for (const item of order.items) {
            const product = await Product.findById(item.product)

            if (product) {
                product.stock += item.quantity
                product.sold -= item.quantity
                await product.save()
            }
        }

        order.orderStatus = 'cancelled'
        await order.save()

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            data: order
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Server error"
        })
    }
}
