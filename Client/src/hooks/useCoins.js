
import { useState, useEffect } from "react";
import api from "../services/api";

// Extract valid cryptocurrency IDs
function getCoinIds(portfolio) {
    if (!portfolio) return [];

    let ids = [];

    if (Array.isArray(portfolio)) {
        ids = portfolio.map((coin) =>
            typeof coin === "string"
                ? coin
                : coin?.coinId || coin?.id
        );

    } else if (Array.isArray(portfolio.holdings)) {
        ids = portfolio.holdings.map(
            (holding) => holding.coinId
        );

    } else if (typeof portfolio === "object") {
        ids = Object.keys(portfolio);
    }

    return [...new Set(
        ids.filter(
            (id) =>
                typeof id === "string" &&
                /^[a-z0-9-]+$/.test(id) &&
                /[a-z]/.test(id)
        )
    )].sort();
}

export default function useCoins(portfolio) {
    const [coins, setCoins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const coinIds = getCoinIds(portfolio).join(",");

    useEffect(() => {
        let active = true;

        const controller = new AbortController();

        const searchCoins = async () => {
            setLoading(true);
            setError(null);

            // Avoid API requests for empty portfolios
            if (!coinIds) {
                setCoins([]);
                setLoading(false);
                return;
            }

            try {
                // Retrieve market data through the backend
                const response = await api.get(
                    "/market/coins",
                    {
                        params: {
                            ids: coinIds,
                        },
                        signal: controller.signal,
                        timeout: 20000,
                    }
                );

                if (!Array.isArray(response.data)) {
                    throw new Error("Invalid market data.");
                }

                if (active) {
                    setCoins(response.data);
                }

            } catch (err) {
                if (!active || controller.signal.aborted) {
                    return;
                }

                setCoins([]);

                if (err.response?.status === 429) {
                    setError(
                        "Market data rate limit reached. Please try again later."
                    );
                } else {
                    setError(
                        err.response?.data?.error ||
                        err.message ||
                        "Unable to retrieve cryptocurrency data."
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        searchCoins();

        return () => {
            active = false;
            controller.abort();
        };

    }, [coinIds]);

    return { coins, loading, error };
}
