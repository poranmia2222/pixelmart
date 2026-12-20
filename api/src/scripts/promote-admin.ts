import mongoose from "mongoose";
import connectDB from "../config/db.js";
import env from "../config/env.js";

const email = process.argv[2] || process.env.ADMIN_EMAIL;

async function promoteAdmin() {
  if (!email) {
    throw new Error(
      "Provide an admin email: npm run promote-admin -- user@example.com (or set ADMIN_EMAIL)."
    );
  }

  await connectDB();

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not ready.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const result = await db.collection("user").updateOne(
    { email: normalizedEmail },
    {
      $set: {
        role: "admin",
        isBlocked: false,
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error(
      `No user found for ${normalizedEmail}. Register the user first, then promote them.`
    );
  }

  console.log(`User ${normalizedEmail} promoted to admin.`);
  await mongoose.disconnect();
}

promoteAdmin().catch(async (error) => {
  console.error("Failed to promote admin:", error);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors during failure
  }
  process.exit(1);
});
