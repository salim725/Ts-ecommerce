import User, { IAddress } from '../model/user.model.js'
import { IUser } from '../model/user.model.js'
import bcrypt from 'bcrypt'
import { Request, Response } from 'express'
import { JwtPayload } from 'jsonwebtoken'

// Same AuthPayload pattern used across all controllers
interface AuthPayload extends JwtPayload {
    userId: string
    role: string
}
const getAuth = (req: Request): AuthPayload => req.user as AuthPayload

// Mongoose subdocuments have deleteOne() at runtime, but IAddress is a plain
// data interface — this type bridges the gap without spreading `any` everywhere
type AddressSubdoc = IAddress & { deleteOne(): Promise<void> }


export const getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = getAuth(req)
        const userProfile = await User.findById(userId).select('-password')

        if (!userProfile) {
            res.status(404).json({ status: 404, message: 'profile not found', data: null })
            return
        }

        res.status(200).json({ status: 200, message: 'profile found', data: userProfile })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email } = req.body
        const { userId } = getAuth(req)

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        if (email && email !== user.email) {
            const emailExists = await User.findOne({ email })
            if (emailExists) {
                res.status(409).json({ status: 409, message: 'Email already in use', data: null })
                return
            }
        }

        if (name) user.name = name
        if (email) user.email = email

        await user.save()

        res.status(200).json({ status: 200, message: 'Profile updated successfully', data: user })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body
        const { userId } = getAuth(req)

        // select('+password') because password has select:false in schema
        const user = await User.findById(userId).select('+password')

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password)

        if (!isMatch) {
            res.status(400).json({ status: 400, message: 'Current password is incorrect', data: null })
            return
        }

        user.password = newPassword
        await user.save()

        res.status(200).json({ status: 200, message: 'Password changed successfully', data: null })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const addAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { street, city, zipCode, country } = req.body
        const { userId } = getAuth(req)

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not Found', data: null })
            return
        }

        user.addresses.push({ street, city, zipCode, country })
        await user.save()

        res.status(201).json({ status: 201, message: 'Address added successfully', data: user.addresses })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const updateAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const addrId = req.params.addrId as string
        const { street, city, zipCode, country } = req.body
        const { userId } = getAuth(req)

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        // IUser types addresses as IAddress[], but Mongoose gives a DocumentArray at runtime.
        // Cast to any so we can call .id() — the Mongoose subdocument lookup method.
        const address = (user.addresses as any).id(addrId) as AddressSubdoc | null

        if (!address) {
            res.status(404).json({ status: 404, message: 'Address not found', data: null })
            return
        }

        if (street) address.street = street
        if (city) address.city = city
        if (zipCode) address.zipCode = zipCode
        if (country) address.country = country

        await user.save()

        res.status(200).json({ status: 200, message: 'Address updated successfully', data: address })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const deleteAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const addrId = req.params.addrId as string
        const { userId } = getAuth(req)

        const user = await User.findById(userId)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        const address = (user.addresses as any).id(addrId) as AddressSubdoc | null

        if (!address) {
            res.status(404).json({ status: 404, message: 'Address not found', data: null })
            return
        }

        address.deleteOne()
        await user.save()

        res.status(200).json({ status: 200, message: 'Address deleted successfully', data: user.addresses })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
        const users = await User.find()

        res.status(200).json({ status: 200, message: 'Users fetched successfully', data: users })

    } catch (error) {
        console.error('Failed fetching users, Error: ', error)
        res.status(500).json({ status: 500, message: 'Failed fetching users..', data: null })
    }
}


export const updateUserRole = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.params.id as string
        const { role } = req.body
        const { userId } = getAuth(req)

        // role must be one of the valid IUser role values
        if (!(['customer', 'admin'] as IUser['role'][]).includes(role)) {
            res.status(400).json({ status: 400, message: "Invalid role. Must be 'customer' or 'admin'", data: null })
            return
        }

        // admin cannot change their own role
        if (userId === id) {
            res.status(400).json({ status: 400, message: 'Admin cannot change his own role', data: null })
            return
        }

        const user = await User.findById(id)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        user.role = role as IUser['role']
        await user.save()

        res.status(200).json({
            status: 200,
            message: 'User role updated successfully',
            data: { id: user._id, role: user.role }
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}


export const deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.params.id as string

        const user = await User.findById(id)

        if (!user) {
            res.status(404).json({ status: 404, message: 'User not found', data: null })
            return
        }

        await user.deleteOne()

        res.status(200).json({ status: 200, message: 'User deleted successfully', data: null })

    } catch (error) {
        console.log(error)
        res.status(500).json({ status: 500, message: 'Server Error', data: null })
    }
}
