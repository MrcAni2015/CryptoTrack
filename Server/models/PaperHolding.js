
const mongoose = require("mongoose");

const PaperHoldingSchema = new mongoose.Schema(
    {
        accountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PaperTradingAccount",
            required: true,
        },

        coinId: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
        },

        quantity: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

PaperHoldingSchema.index(
    { accountId: 1, coinId: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "PaperHolding",
    PaperHoldingSchema
);
