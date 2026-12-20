import { IProduct } from "./product.interface.js";
import { Product } from "./product.model.js";

const getAllProducts = () => {
    const products = [
        {
            id: 1,
            name: 'Product 1',
            price: 10.99,
        },
        {
            id: 2,
            name: 'Product 2',
            price: 15.99,
        }
    ]
    return products;
}


const createProduct =async (payload: IProduct) => {
const product = await Product.create(payload);
return product;
}

export const productService = {
    getAllProducts,
    createProduct
}