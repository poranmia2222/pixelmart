import { IProduct } from "./product.interface.js";
import { Product } from "./product.model.js";

const getAllProducts = async () => {
    const products = await Product.find()
    return products;
}


const createProduct = async (payload: IProduct) => {
    const existingProduct = await Product.findOne({ slug: payload.slug });
    if (existingProduct) {
        throw new Error('Product with this slug already exists');
    }

    const product = await Product.create(payload);
    return product;
}

const getProductById = async (productId: string) => {
    const product = await Product.findById(productId);
    if (!product) {
        throw new Error('Product not found');
    }
    return product;
}

export const productService = {
    getAllProducts,
    createProduct,
    getProductById
}