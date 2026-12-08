
const mongoose = require("mongoose");

const PriceAlertSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
            index: true,
        },

        coinId: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
        },

        condition: {
            type: String,
            enum: ["ABOVE", "BELOW"],
            required: true,
        },

        targetPrice: {
            type: Number,
            required: true,
            validate: {
                validator: (value) =>
                    Number.isFinite(value) && value > 0,
                message: "Target price must be greater than zero.",
            },
        },

        currency: {
            type: String,
            enum: ["GBP"],
            default: "GBP",
            required: true,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        isTriggered: {
            type: Boolean,
            default: false,
        },

        triggeredAt: {
            type: Date,
            default: null,
        },

        triggeredPrice: {
            type: Number,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

PriceAlertSchema.index({
    isActive: 1,
    isTriggered: 1,
});

module.exports = mongoose.model(
    "PriceAlert",
    PriceAlertSchema
);
