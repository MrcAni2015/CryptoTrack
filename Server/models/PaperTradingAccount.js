
const mongoose = require("mongoose");

const PaperTradingAccountSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
            unique: true,
        },

        initialBalance: {
            type: Number,
            required: true,
            default: 10000,
            min: 0,
        },

        availableBalance: {
            type: Number,
            required: true,
            default: 10000,
            min: 0,
        },

        currency: {
            type: String,
            required: true,
            default: "GBP",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "PaperTradingAccount",
    PaperTradingAccountSchema
);
