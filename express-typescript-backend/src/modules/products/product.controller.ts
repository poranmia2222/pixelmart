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

export const ProductsController = {
    getAllProducts
}