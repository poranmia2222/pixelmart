import { ProductsController } from "./product.controller.js";
import express from "express";
const router = express.Router();

router.get('/', ProductsController.getAllProducts);
router.post('/', ProductsController.createProduct);

export const ProductRoutes = router;