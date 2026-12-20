import type { NextFunction, Request, Response } from 'express';
import { productService } from './product.service.js';

const getAllProducts = async (req: Request, res: Response, next: NextFunction) => {

    try {
        res.status(200).json({
            success: true,
            data: productService.getAllProducts(),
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
    createProduct

}