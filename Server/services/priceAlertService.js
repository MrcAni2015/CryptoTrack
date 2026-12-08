
const PriceAlert = require("../models/PriceAlert");

const {
    getCoinPrice,
    refreshMarketPrices,
} = require("./paperTradingService");

const checkPriceAlerts = async () => {
    try {
        // Retrieve all active, untriggered alerts

        const alerts = await PriceAlert.find({
            isActive: true,
            isTriggered: false,
        }).lean();

        if (alerts.length === 0) {
            return {
                checked: 0,
                triggered: 0,
                message: "No active price alerts",
            };
        }

        // Extract unique cryptocurrency IDs

        const coinIds = [
            ...new Set(
                alerts.map((alert) => alert.coinId)
            ),
        ];

        // Retrieve missing cryptocurrency prices in one batch

        try {
            await refreshMarketPrices(coinIds);

        } catch (error) {
            console.warn(
                "Price alert batch request failed:",
                error.message
            );

            return {
                checked: 0,
                triggered: 0,
                message:
                    "Price monitoring temporarily unavailable. Retrying next cycle.",
            };
        }

        // Retrieve prices from the shared coin cache

        const priceResults = await Promise.allSettled(
            coinIds.map(async (coinId) => ({
                coinId,
                price: await getCoinPrice(coinId),
            }))
        );

        const prices = new Map();

        for (const result of priceResults) {
            if (result.status === "fulfilled") {
                prices.set(
                    result.value.coinId,
                    result.value.price
                );
            } else {
                console.warn(
                    "Price retrieval failed:",
                    result.reason?.message
                );
            }
        }

        let checkedCount = 0;
        let triggeredCount = 0;

        // Evaluate each price alert

        for (const alert of alerts) {
            const currentPrice = prices.get(
                alert.coinId
            );

            // Skip alerts without valid market prices

            if (
                !Number.isFinite(currentPrice) ||
                currentPrice <= 0
            ) {
                continue;
            }

            checkedCount++;

            // Check whether the price target has been reached

            const shouldTrigger =
                alert.condition === "ABOVE"
                    ? currentPrice >= alert.targetPrice
                    : currentPrice <= alert.targetPrice;

            if (!shouldTrigger) {
                continue;
            }

            // Atomically update the alert
            // Prevent duplicate triggering or triggering an edited alert

            const updatedAlert =
                await PriceAlert.findOneAndUpdate(
                    {
                        _id: alert._id,
                        coinId: alert.coinId,
                        targetPrice: alert.targetPrice,
                        condition: alert.condition,
                        isActive: true,
                        isTriggered: false,
                    },
                    {
                        $set: {
                            isTriggered: true,
                            isActive: false,
                            triggeredAt: new Date(),
                            triggeredPrice: currentPrice,
                        },
                    },
                    {
                        new: true,
                    }
                );

            if (updatedAlert) {
                triggeredCount++;

                console.log(
                    `PRICE ALERT TRIGGERED: ${alert.coinId.toUpperCase()} | ` +
                    `Target: £${alert.targetPrice} | ` +
                    `Current: £${currentPrice} | ` +
                    `Condition: ${alert.condition}`
                );
            }
        }

        console.log(
            `Price alert monitoring completed: ` +
            `${checkedCount} checked, ` +
            `${triggeredCount} triggered, ` +
            `${alerts.length - checkedCount} skipped.`
        );

        return {
            checked: checkedCount,
            triggered: triggeredCount,
            message: "Price alert check completed",
        };

    } catch (error) {
        console.error(
            "Price Alert Monitoring Error:",
            error
        );

        throw error;
    }
};

module.exports = {
    checkPriceAlerts,
};
