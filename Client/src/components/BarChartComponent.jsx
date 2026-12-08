
import {
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";

import { useCurrency } from "../context/CurrencyContext";

const INVESTMENT_COLOR = "#8B5CF6";
const VALUE_COLOR = "#14B8A6";

export default function BarChartComponent({ chart }) {

    const {
        currency,
        formatCurrency,
    } = useCurrency();

    // Validate portfolio chart data

    const validChart = (
        Array.isArray(chart) ? chart : []
    )
        .filter(
            (item) =>
                Number.isFinite(item.total) &&
                Number.isFinite(item.value) &&
                item.total >= 0 &&
                item.value >= 0
        )
        .map((item) => ({
            ...item,

            profitLoss:
                item.value - item.total,

            profitPercentage:
                item.total > 0
                    ? (
                        (item.value - item.total) /
                        item.total
                    ) * 100
                    : null,
        }))
        .sort((a, b) => b.value - a.value);

    // Calculate total investment

    const totalInvestment = validChart.reduce(
        (sum, item) => sum + item.total,
        0
    );

    // Calculate current portfolio value

    const totalValue = validChart.reduce(
        (sum, item) => sum + item.value,
        0
    );

    // Calculate portfolio profit and loss

    const profitLoss =
        totalValue - totalInvestment;

    const profitPercentage =
        totalInvestment > 0
            ? (profitLoss / totalInvestment) * 100
            : null;

    // Format monetary values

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

    // Format signed monetary values

    const formatSignedMoney = (value) => {

        const formatted = formatMoney(value);

        if (
            formatted === "Unavailable" ||
            formatted === "N/A"
        ) {
            return formatted;
        }

        return value > 0
            ? `+${formatted}`
            : formatted;
    };

    // Format percentage returns

    const formatPercentage = (value) => {

        if (!Number.isFinite(value)) {
            return "N/A";
        }

        return `${
            value > 0 ? "+" : ""
        }${value.toFixed(2)}%`;
    };

    // Format chart axis values

    const formatAxis = (value) => {

        const convertedValue =
            value * currency[1];

        if (!Number.isFinite(convertedValue)) {
            return "N/A";
        }

        return new Intl.NumberFormat(
            "en-GB",
            {
                notation: "compact",
                compactDisplay: "short",
                maximumFractionDigits: 1,
            }
        ).format(convertedValue);
    };

    // Determine performance colour

    const getProfitColour = (value) =>
        value > 0
            ? "text-green-600 dark:text-green-400"
            : value < 0
            ? "text-red-600 dark:text-red-400"
            : "text-gray-700 dark:text-gray-300";

    // Calculate dynamic chart height

    const chartHeight = Math.max(
        130,
        validChart.length * 65 + 50
    );

    // Empty chart state

    if (validChart.length === 0) {

        return (
            <div className="flex h-full items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">

                No investment comparison data available.

            </div>
        );

    }

    // Custom investment tooltip

    const CustomTooltip = ({
        active,
        payload,
    }) => {

        if (
            !active ||
            !payload ||
            payload.length === 0
        ) {
            return null;
        }

        const item = payload[0].payload;

        return (

            <div className="min-w-52 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-600 dark:bg-gray-800">

                <h3 className="mb-3 font-bold text-gray-900 dark:text-white">

                    {item.name}

                </h3>

                <div className="space-y-3">

                    {/* Total investment */}

                    <div className="flex items-center justify-between gap-5">

                        <div className="flex items-center gap-2">

                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                    backgroundColor:
                                        INVESTMENT_COLOR,
                                }}
                            />

                            <span className="text-sm text-gray-500 dark:text-gray-400">

                                Investment

                            </span>

                        </div>

                        <span className="text-sm font-semibold text-gray-900 dark:text-white">

                            {formatMoney(item.total)}

                        </span>

                    </div>

                    {/* Current value */}

                    <div className="flex items-center justify-between gap-5">

                        <div className="flex items-center gap-2">

                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                    backgroundColor:
                                        VALUE_COLOR,
                                }}
                            />

                            <span className="text-sm text-gray-500 dark:text-gray-400">

                                Current Value

                            </span>

                        </div>

                        <span className="text-sm font-semibold text-gray-900 dark:text-white">

                            {formatMoney(item.value)}

                        </span>

                    </div>

                </div>

                {/* Profit and loss */}

                <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-700">

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Profit / Loss

                    </p>

                    <p className={`mt-1 text-lg font-bold ${getProfitColour(
                        item.profitLoss
                    )}`}>

                        {formatSignedMoney(
                            item.profitLoss
                        )}

                    </p>

                    <p className={`mt-1 text-sm font-semibold ${getProfitColour(
                        item.profitLoss
                    )}`}>

                        {formatPercentage(
                            item.profitPercentage
                        )}

                    </p>

                </div>

            </div>

        );

    };

    return (

        <div className="flex h-full min-h-0 w-full flex-col gap-4">

            {/* Chart legend */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex flex-wrap items-center gap-5">

                    <div className="flex items-center gap-2">

                        <span
                            className="h-3 w-3 rounded-sm"
                            style={{
                                backgroundColor:
                                    INVESTMENT_COLOR,
                            }}
                        />

                        <span className="text-sm text-gray-600 dark:text-gray-300">

                            Total Investment

                        </span>

                    </div>

                    <div className="flex items-center gap-2">

                        <span
                            className="h-3 w-3 rounded-sm"
                            style={{
                                backgroundColor:
                                    VALUE_COLOR,
                            }}
                        />

                        <span className="text-sm text-gray-600 dark:text-gray-300">

                            Current Value

                        </span>

                    </div>

                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400">

                    Currency: {currency[0]}

                </p>

            </div>

            {/* Horizontal investment comparison chart */}

            <div className="min-h-0 flex-1 overflow-auto">

                <div
                    className="min-w-[280px] text-gray-500 dark:text-gray-400"
                    style={{
                        height: chartHeight,
                    }}
                >

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >

                        <BarChart
                            data={validChart}
                            layout="vertical"
                            barGap={5}
                            margin={{
                                top: 10,
                                right: 20,
                                left: 0,
                                bottom: 10,
                            }}
                        >

                            {/* Chart background grid */}

                            <CartesianGrid
                                horizontal={false}
                                strokeDasharray="4 4"
                                stroke="currentColor"
                                strokeOpacity={0.15}
                            />

                            {/* Monetary value axis */}

                            <XAxis
                                type="number"
                                domain={[0, "auto"]}
                                tickFormatter={formatAxis}
                                tick={{
                                    fontSize: 11,
                                    fill: "currentColor",
                                }}
                                axisLine={false}
                                tickLine={false}
                            />

                            {/* Cryptocurrency labels */}

                            <YAxis
                                type="category"
                                dataKey="name"
                                width={65}
                                tick={{
                                    fontSize: 12,
                                    fill: "currentColor",
                                }}
                                axisLine={false}
                                tickLine={false}
                            />

                            {/* Custom tooltip */}

                            <Tooltip
                                content={
                                    <CustomTooltip />
                                }
                                cursor={{
                                    fill: "rgba(148, 163, 184, 0.1)",
                                }}
                            />

                            {/* Total investment bar */}

                            <Bar
                                dataKey="total"
                                name="Total Investment"
                                fill={INVESTMENT_COLOR}
                                radius={[0, 6, 6, 0]}
                                barSize={19}
                                animationDuration={600}
                            />

                            {/* Current value bar */}

                            <Bar
                                dataKey="value"
                                name="Current Value"
                                fill={VALUE_COLOR}
                                radius={[0, 6, 6, 0]}
                                barSize={19}
                                animationDuration={600}
                            />

                        </BarChart>

                    </ResponsiveContainer>

                </div>

            </div>

            {/* Portfolio comparison summary */}

            <div className="grid shrink-0 grid-cols-1 gap-3 border-t border-gray-200 pt-4 sm:grid-cols-3 dark:border-gray-700">

                {/* Total investment */}

                <div className="rounded-lg bg-purple-50 p-3 dark:bg-purple-900/20">

                    <p className="text-xs text-purple-600 dark:text-purple-400">

                        Total Investment

                    </p>

                    <p className="mt-1 break-words text-lg font-bold text-purple-700 dark:text-purple-300">

                        {formatMoney(
                            totalInvestment
                        )}

                    </p>

                </div>

                {/* Current market value */}

                <div className="rounded-lg bg-teal-50 p-3 dark:bg-teal-900/20">

                    <p className="text-xs text-teal-600 dark:text-teal-400">

                        Current Value

                    </p>

                    <p className="mt-1 break-words text-lg font-bold text-teal-700 dark:text-teal-300">

                        {formatMoney(
                            totalValue
                        )}

                    </p>

                </div>

                {/* Portfolio profit or loss */}

                <div className={`rounded-lg p-3 ${
                    profitLoss > 0
                        ? "bg-green-50 dark:bg-green-900/20"
                        : profitLoss < 0
                        ? "bg-red-50 dark:bg-red-900/20"
                        : "bg-gray-50 dark:bg-gray-700"
                }`}>

                    <p className="text-xs text-gray-500 dark:text-gray-400">

                        Total Profit / Loss

                    </p>

                    <p className={`mt-1 break-words text-lg font-bold ${getProfitColour(
                        profitLoss
                    )}`}>

                        {formatSignedMoney(
                            profitLoss
                        )}

                    </p>

                    <p className={`mt-1 text-xs font-semibold ${getProfitColour(
                        profitLoss
                    )}`}>

                        {formatPercentage(
                            profitPercentage
                        )}

                    </p>

                </div>

            </div>

        </div>

    );
}
