import express from 'express';
import cors from 'cors';
import { productsController } from './modules/product.controller.js';
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get('/products', productsController.getAllProducts);
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Express TypeScript API is running',
    });
});
export default app;
//# sourceMappingURL=app.js.map