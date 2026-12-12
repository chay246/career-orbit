
const mongoose = require("mongoose");

const coursePurchaseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    courseId: {
      type: String,
      required: true,
    },

    orderId: {
      type: String,
      required: true,
      unique: true,
    },

    paymentId: {
      type: String,
      default: "",
    },

    amount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["created", "paid"],
      default: "created",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "CoursePurchase",
  coursePurchaseSchema
);
