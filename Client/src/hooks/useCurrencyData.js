
import { useState, useEffect } from "react";

const CURRENCY_API =
    "https://api.frankfurter.dev/v1/latest?base=USD";

export default function useCurrencyData() {
    const [currencyData, setCurrencyData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function getCurrency() {
            try {
                setLoading(true);
                setError(null);

                const res = await fetch(CURRENCY_API, {
                    signal: AbortSignal.timeout(10000),
                });

                if (!res.ok) {
                    throw new Error(
                        "Unable to retrieve exchange rates."
                    );
                }

                const data = await res.json();

                if (!data.rates) {
                    throw new Error(
                        "Invalid exchange rate data."
                    );
                }

                setCurrencyData(data);

            } catch (err) {
                console.error("Currency API error:", err);
                setError(err);
            } finally {
                setLoading(false);
            }
        }

        getCurrency();
    }, []);

    return {
        currencyData,
        loading,
        error,
    };
}
