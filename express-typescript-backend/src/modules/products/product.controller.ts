import type { NextFunction, Request, Response } from 'express';
import { productService } from './product.service.js';

const getAllProducts = async (req: Request, res: Response, next: NextFunction) => {

    const result = await productService.getAllProducts()

    try {
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}


const getProductById = async (req: Request, res: Response, next: NextFunction) => {



    try {
        const { id } = req.params as { id: string };

        const result = await productService.getProductById(id)
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}


const createProduct = async (req: Request, res: Response, next: NextFunction) => {

    try {
        const result = await productService.createProduct(req.body)
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}

export const ProductsController = {
    getAllProducts,
    createProduct,
    getProductById

}