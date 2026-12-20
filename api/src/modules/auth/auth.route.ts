import { Router } from "express";
import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";

const router = Router();

router.get("/me", requireAuth, requireNotBlocked, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.authUser,
      session: req.authSession,
    },
  });
});

router.get(
  "/admin/ping",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Admin access granted",
    });
  }
);

router.get(
  "/buyer/ping",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer", "seller", "admin"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Authenticated access granted",
    });
  }
);

export const AuthRoutes = router;
