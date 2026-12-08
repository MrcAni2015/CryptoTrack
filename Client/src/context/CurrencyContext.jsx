
import React, {
    createContext,
    useContext,
    useState,
} from "react";

import useCurrencyData from "../hooks/useCurrencyData";

const CurrencyContext = createContext();

export const useCurrency = () => {
    const context = useContext(CurrencyContext);

    if (!context) {
        throw new Error(
            "useCurrency must be used within CurrencyProvider"
        );
    }

    return context;
};

export const CurrencyProvider = ({ children }) => {
    const [currency, setCurrency] = useState(["USD", 1]);

    const { currencyData, loading, error } =
        useCurrencyData();

    const rates = {
        ...currencyData?.rates,
        USD: 1,
    };

    // Existing currency formatting
    const formatCurrency = (value, max = 2) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency[0],
            minimumFractionDigits: 0,
            maximumFractionDigits: max,
        }).format(value);
    };

    // Convert GBP into the selected currency
    const convertFromGBP = (value) => {
        if (!Number.isFinite(value)) return null;

        if (currency[0] === "GBP") return value;

        const gbpRate = rates.GBP;
        const selectedRate = rates[currency[0]];

        if (
            !Number.isFinite(gbpRate) ||
            !Number.isFinite(selectedRate) ||
            gbpRate <= 0 ||
            selectedRate <= 0
        ) {
            return null;
        }

        return (value / gbpRate) * selectedRate;
    };

    // Convert selected currency back into GBP
    const convertToGBP = (value) => {
        if (!Number.isFinite(value)) return null;

        if (currency[0] === "GBP") return value;

        const gbpRate = rates.GBP;
        const selectedRate = rates[currency[0]];

        if (
            !Number.isFinite(gbpRate) ||
            !Number.isFinite(selectedRate) ||
            gbpRate <= 0 ||
            selectedRate <= 0
        ) {
            return null;
        }

        return (value / selectedRate) * gbpRate;
    };

    // Convert and format GBP values for display
    const formatFromGBP = (value, max = 2) => {
        const converted = convertFromGBP(value);

        if (converted === null) {
            return "N/A";
        }

        return formatCurrency(converted, max);
    };

    return (
        <CurrencyContext.Provider
            value={{
                currency,
                setCurrency,
                formatCurrency,
                convertFromGBP,
                convertToGBP,
                formatFromGBP,
                currencyData,
                loading,
                error,
            }}
        >
            {children}
        </CurrencyContext.Provider>
    );
};
