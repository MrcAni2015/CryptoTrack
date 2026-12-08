
const mongoose = require("mongoose");

const PaperTransactionSchema = new mongoose.Schema(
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

        type: {
            type: String,
            enum: ["BUY", "SELL"],
            required: true,
        },

        quantity: {
            type: Number,
            required: true,
            min: 0,
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        total: {
            type: Number,
            required: true,
            min: 0,
        },

        currency: {
            type: String,
            enum: ["GBP"],
            default: "GBP",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

PaperTransactionSchema.index({
    accountId: 1,
    createdAt: -1,
});

module.exports = mongoose.model(
    "PaperTransaction",
    PaperTransactionSchema
);
