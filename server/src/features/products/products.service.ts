import Product, { IProduct } from './model/product.model.js'

// Derive the filter type directly from what Product.find accepts — avoids FilterQuery import issues
type ProductFilter = Parameters<typeof Product.find>[0]

export const findProducts = async (
    filter: ProductFilter,
    sortOption: Record<string, 1 | -1>,
    page: number,
    limit: number
) => {
    const currentPage = Number(page) || 1
    const pageSize = Number(limit) || 10
    const skip = (currentPage - 1) * pageSize

    const products = await Product.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(pageSize)

    return { products, page: currentPage, limit: pageSize }
}

export const findProductById = async (id: string) => {
    return Product.findById(id)
}

export const findProductsByCategory = async (category: string) => {
    return Product.find({ category, isActive: true })
}

export const createProductService = async (data: Partial<IProduct>) => {
    return Product.create(data)
}

export const updateProductService = async (id: string, data: Partial<IProduct>) => {
    return Product.findByIdAndUpdate(
        { _id: id },
        data,
        { returnDocument: 'after' }
    )
}

export const softDeleteProductService = async (id: string) => {
    return Product.findByIdAndUpdate(
        id,
        { isActive: false },
        { returnDocument: 'after' }
    )
}
