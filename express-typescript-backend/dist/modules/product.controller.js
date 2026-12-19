const getAllProducts = async (req, res) => {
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
    ];
    res.status(200).json({
        success: true,
        data: products
    });
};
export const productsController = {
    getAllProducts
};
//# sourceMappingURL=product.controller.js.map