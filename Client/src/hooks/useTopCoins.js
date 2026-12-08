
import { useState, useEffect } from "react";
import api from "../services/api";

export default function useTopCoins() {
    const [coins, setCoins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;

        const topCoins = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await api.get(
                    "/market/coins",
                    {
                        params: {
                            per_page: 100,
                            page: 1,
                        },
                    }
                );

                if (!Array.isArray(response.data)) {
                    throw new Error("Invalid market data.");
                }

                if (active) {
                    setCoins(response.data);
                }

            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.error ||
                        err.message ||
                        "Unable to load cryptocurrency prices."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        topCoins();

        return () => {
            active = false;
        };
    }, []);

    return { coins, loading, error };
}
