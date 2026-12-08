
import { useCurrency } from "../context/CurrencyContext";

const CurrencySelector = () => {
    const {
        currency,
        setCurrency,
        currencyData,
        loading,
        error,
    } = useCurrency();

    const rates = {
        ...currencyData?.rates,
        USD: 1,
    };

    const handleCurrencyChange = (e) => {
        const selectedCurrency = e.target.value;
        const exchangeRate = rates[selectedCurrency];

        if (
            Number.isFinite(exchangeRate) &&
            exchangeRate > 0
        ) {
            setCurrency([
                selectedCurrency,
                exchangeRate,
            ]);
        }
    };

    return (
        <select
            className="bg-white border border-gray-300 text-sm text-gray-600 font-semibold py-1.5 px-3 rounded-md shadow-sm cursor-pointer focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            value={currency[0]}
            onChange={handleCurrencyChange}
            disabled={loading || Boolean(error)}
            title={
                error
                    ? "Exchange rates unavailable"
                    : loading
                    ? "Loading exchange rates"
                    : "Select display currency"
            }
        >
            <option value="USD">USD</option>

            {Object.keys(rates)
                .filter((code) => code !== "USD")
                .sort()
                .map((code) => (
                    <option key={code} value={code}>
                        {code}
                    </option>
                ))}
        </select>
    );
};

export default CurrencySelector;
