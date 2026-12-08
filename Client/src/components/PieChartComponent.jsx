
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import { useCurrency } from "../context/CurrencyContext";

const COIN_COLORS = {
    BTC: "#F7931A",
    ETH: "#627EEA",
    SOL: "#14B8A6",
    BNB: "#EAB308",
    XRP: "#64748B",
    USDT: "#26A17B",
    ADA: "#2563EB",
    DOGE: "#C2A633",
    DOT: "#E6007A",
    AVAX: "#E84142",
    LINK: "#375BD2",
};

const COLORS = [
    "#2563EB",
    "#14B8A6",
    "#8B5CF6",
    "#F59E0B",
    "#EC4899",
    "#0EA5E9",
    "#EF4444",
    "#64748B",
    "#84CC16",
    "#6366F1",
];

// Assign consistent colours to cryptocurrencies

const getCoinColor = (name) => {
    const symbol = String(name || "").toUpperCase();

    if (COIN_COLORS[symbol]) {
        return COIN_COLORS[symbol];
    }

    let hash = 0;

    for (let i = 0; i < symbol.length; i++) {
        hash = (hash * 31 + symbol.charCodeAt(i)) >>> 0;
    }

    return COLORS[hash % COLORS.length];
};

export default function PieChartComponent({ chart }) {

    const {
        currency,
        formatCurrency,
    } = useCurrency();

    // Remove invalid or zero-value holdings

    const validChart = (Array.isArray(chart) ? chart : [])
        .filter(
            (item) =>
                Number.isFinite(item.value) &&
                item.value > 0
        )
        .map((item) => ({
            ...item,
            colour: getCoinColor(item.name),
        }))
        .sort((a, b) => b.value - a.value);

    // Calculate total portfolio value in USD

    const totalValue = validChart.reduce(
        (total, item) => total + item.value,
        0
    );

    // Convert monetary values into selected currency

    const formatMoney = (value) => {

        const exchangeRate = currency[1];

        if (
            !Number.isFinite(value) ||
            !Number.isFinite(exchangeRate) ||
            exchangeRate <= 0
        ) {
            return "Unavailable";
        }

        return formatCurrency(
            value * exchangeRate
        );
    };

    // Calculate individual asset allocation

    const getPercentage = (value) =>
        totalValue > 0
            ? (value / totalValue) * 100
            : 0;

    // Empty chart state

    if (validChart.length === 0) {
        return (
            <div className="flex h-full items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">

                No portfolio allocation data available.

            </div>
        );
    }

    // Custom chart tooltip

    const CustomTooltip = ({ active, payload }) => {

        if (
            !active ||
            !payload ||
            payload.length === 0
        ) {
            return null;
        }

        const item = payload[0].payload;

        return (

            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-600 dark:bg-gray-800">

                <div className="mb-2 flex items-center gap-2">

                    <span
                        className="h-3 w-3 rounded-full"
                        style={{
                            backgroundColor: item.colour,
                        }}
                    />

                    <p className="font-semibold text-gray-900 dark:text-white">

                        {item.name}

                    </p>

                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400">

                    Market Value

                </p>

                <p className="text-lg font-bold text-gray-900 dark:text-white">

                    {formatMoney(item.value)}

                </p>

                <p className="mt-2 text-sm font-medium text-blue-600 dark:text-blue-400">

                    {getPercentage(item.value).toFixed(2)}%
                    of portfolio

                </p>

            </div>

        );
    };

    return (

        <div className="flex h-full min-h-0 w-full flex-col items-center gap-4 sm:flex-row">

            {/* Doughnut chart */}

            <div className="relative h-40 min-w-0 w-full shrink-0 sm:h-full sm:w-1/2">

                <ResponsiveContainer
                    width="100%"
                    height="100%"
                >

                    <PieChart>

                        <Pie
                            data={validChart}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius="72%"
                            outerRadius="95%"
                            startAngle={90}
                            endAngle={-270}
                            paddingAngle={
                                validChart.length > 1
                                    ? Math.min(
                                        2,
                                        180 / validChart.length
                                    )
                                    : 0
                            }
                            stroke="none"
                            animationDuration={700}
                        >

                            {validChart.map((entry, index) => (

                                <Cell
                                    key={`${entry.name}-${index}`}
                                    fill={entry.colour}
                                />

                            ))}

                        </Pie>

                        <Tooltip
                            content={<CustomTooltip />}
                        />

                    </PieChart>

                </ResponsiveContainer>

                {/* Portfolio value inside doughnut */}

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Total Value

                    </p>

                    <p
                        title={formatMoney(totalValue)}
                        className="mt-1 max-w-[60%] truncate text-sm font-bold tabular-nums text-gray-900 sm:text-base dark:text-white"
                    >

                        {formatMoney(totalValue)}

                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                        {validChart.length}{" "}

                        {validChart.length === 1
                            ? "Asset"
                            : "Assets"}

                    </p>

                </div>

            </div>

            {/* Portfolio allocation legend */}

            <div className="min-h-0 w-full flex-1 self-stretch overflow-y-auto pr-1">

                <div className="space-y-3">

                    {validChart.map((item, index) => {

                        const percentage =
                            getPercentage(item.value);

                        return (

                            <div
                                key={`${item.name}-${index}`}
                                className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700/50"
                            >

                                <div className="flex items-center justify-between gap-2">

                                    {/* Cryptocurrency name */}

                                    <div className="flex min-w-0 items-center gap-2">

                                        <span
                                            className="h-3 w-3 shrink-0 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    item.colour,
                                            }}
                                        />

                                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">

                                            {item.name}

                                        </p>

                                    </div>

                                    {/* Allocation percentage */}

                                    <p className="shrink-0 text-sm font-semibold text-gray-900 dark:text-white">

                                        {percentage.toFixed(2)}%

                                    </p>

                                </div>

                                {/* Market value */}

                                <p className="mt-1 break-words text-sm text-gray-500 dark:text-gray-400">

                                    {formatMoney(item.value)}

                                </p>

                                {/* Allocation progress bar */}

                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600">

                                    <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{
                                            width: `${percentage}%`,
                                            backgroundColor:
                                                item.colour,
                                        }}
                                    />

                                </div>

                            </div>

                        );
                    })}

                </div>

            </div>

        </div>

    );
}
