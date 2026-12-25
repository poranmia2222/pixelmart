import { Router } from "express";
import verifyToken from "../../middlewares/verifyToken.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import { verifyAdmin, verifyRole } from "../../middlewares/verifyRole.js";

const router = Router();

router.get("/me", verifyToken, requireNotBlocked, (req, res) => {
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
  verifyToken,
  requireNotBlocked,
  verifyAdmin,
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Admin access granted",
    });
  }
);

router.get(
  "/buyer/ping",
  verifyToken,
  requireNotBlocked,
  verifyRole("buyer", "seller", "admin"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Authenticated access granted",
    });
  }
);

export const AuthRoutes = router;
