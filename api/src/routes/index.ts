import { Router } from "express";
import {
  AdminProductRoutes,
  ProductRoutes,
  SellerProductRoutes,
} from "../modules/products/product.route.js";
import { AuthRoutes } from "../modules/auth/auth.route.js";
import { CategoryRoutes } from "../modules/categories/category.route.js";
import {
  AdminOrderRoutes,
  OrderRoutes,
  SellerOrderRoutes,
} from "../modules/orders/order.route.js";
import { SellerApplicationRoutes } from "../modules/seller-applications/sellerApplication.route.js";
import {
  AdminReviewRoutes,
  ReviewRoutes,
  SellerReviewRoutes,
} from "../modules/reviews/review.route.js";

const router = Router();

const moduleRoutes = [
  {
    path: "/products",
    route: ProductRoutes,
  },
  {
    path: "/seller/products",
    route: SellerProductRoutes,
  },
  {
    path: "/admin/products",
    route: AdminProductRoutes,
  },
  {
    path: "/orders",
    route: OrderRoutes,
  },
  {
    path: "/seller",
    route: SellerOrderRoutes,
  },
  {
    path: "/admin/orders",
    route: AdminOrderRoutes,
  },
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/categories",
    route: CategoryRoutes,
  },
  {
    path: "/seller-applications",
    route: SellerApplicationRoutes,
  },
  {
    path: "/reviews",
    route: ReviewRoutes,
  },
  {
    path: "/seller",
    route: SellerReviewRoutes,
  },
  {
    path: "/admin",
    route: AdminReviewRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
