
import { priceAlertsAPI } from "./api";

const marketCoins = [
    { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
    { id: "ethereum", name: "Ethereum", symbol: "ETH" },
    { id: "solana", name: "Solana", symbol: "SOL" },
    { id: "binancecoin", name: "BNB", symbol: "BNB" },
    { id: "tether", name: "Tether", symbol: "USDT" },
    { id: "ripple", name: "XRP", symbol: "XRP" },
];

// Format backend alert for the frontend
function formatAlert(alert) {
    const coin = marketCoins.find(
        (item) => item.id === alert.coinId
    );

    return {
        ...alert,
        id: alert._id,
        coinName: coin?.name || alert.coinId,
        symbol: coin?.symbol || alert.coinId.toUpperCase(),
        condition: alert.condition.toLowerCase(),
        targetPrice: alert.targetPrice,
        currency: "GBP",
        status: alert.isTriggered
            ? "Triggered"
            : alert.isActive
            ? "Active"
            : "Inactive",
    };
}

// Retrieve all alerts from MongoDB
export async function getAlerts() {
    const response = await priceAlertsAPI.getAll();

    return (response.alerts || []).map(formatAlert);
}

// Create a new price alert
export async function createAlert(alertData) {
    const response = await priceAlertsAPI.create({
        coinId: alertData.coinId,
        targetPrice: Number(alertData.targetPrice),
        condition: alertData.condition.toUpperCase(),
    });

    return formatAlert(response.alert);
}

// Update an existing price alert
export async function updateAlert(id, alertData) {
    const response = await priceAlertsAPI.update(id, {
        coinId: alertData.coinId,
        targetPrice: Number(alertData.targetPrice),
        condition: alertData.condition.toUpperCase(),
    });

    return formatAlert(response.alert);
}

// Delete a price alert
export async function deleteAlert(id) {
    await priceAlertsAPI.delete(id);

    return await getAlerts();
}
