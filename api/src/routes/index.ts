import { Router } from "express";
import { ProductRoutes } from "../modules/products/product.route.js";
import { AuthRoutes } from "../modules/auth/auth.route.js";

const router = Router();

const moduleRoutes = [
  {
    path: "/products",
    route: ProductRoutes,
  },
  {
    path: "/auth",
    route: AuthRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
