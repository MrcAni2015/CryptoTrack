
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import StarIcon from "@mui/icons-material/Star";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";

import { useCurrency } from "../context/CurrencyContext";

const cell =
    "whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-700 dark:text-gray-300";

const PortfolioCoinRow = ({
    coin,
    isStarred,
    coinData,
    toggleWatchlist,
    toggleForm,
    portfolioValue,
}) => {
    const { currency, formatCurrency } = useCurrency();

    if (!coinData || !coin) {
        return null;
    }

    // Retrieve portfolio values

    const quantity = Number(coinData.coins);

    const investment = Number(
        coinData.totalInvestment
    );

    const price = coin.current_price;

    // Validate portfolio data

    const validPrice =
        Number.isFinite(price) &&
        price > 0;

    const validQuantity =
        Number.isFinite(quantity) &&
        quantity >= 0;

    const validInvestment =
        Number.isFinite(investment) &&
        investment >= 0;

    // Calculate current market value

    const currentValue =
        validPrice && validQuantity
            ? price * quantity
            : null;

    // Calculate monetary profit or loss

    const profitLoss =
        currentValue !== null &&
        validInvestment
            ? currentValue - investment
            : null;

    // Calculate percentage return

    const profitPercentage =
        profitLoss !== null &&
        investment > 0
            ? (profitLoss / investment) * 100
            : null;

    // Calculate portfolio allocation

    const allocation =
        currentValue !== null &&
        Number.isFinite(portfolioValue) &&
        portfolioValue > 0
            ? (currentValue / portfolioValue) * 100
            : null;

    // Convert monetary values into selected currency

    const formatMoney = (value, decimals = 2) => {
        const exchangeRate = currency[1];

        if (
            !Number.isFinite(value) ||
            !Number.isFinite(exchangeRate) ||
            exchangeRate <= 0
        ) {
            return "Unavailable";
        }

        return formatCurrency(
            value * exchangeRate,
            decimals
        );
    };

    // Format signed profit and loss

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

    // Format percentage return

    const formatPercentage = (value) => {
        if (!Number.isFinite(value)) {
            return "N/A";
        }

        return `${
            value > 0 ? "+" : ""
        }${value.toFixed(2)}%`;
    };

    // Format cryptocurrency quantity

    const formatQuantity = (value) =>
        Number.isFinite(value)
            ? value.toLocaleString("en-GB", {
                maximumFractionDigits: 12,
            })
            : "Unavailable";

    // Determine profit and loss colour

    const profitColour =
        profitLoss === null ||
        profitLoss === 0
            ? "text-gray-500 dark:text-gray-400"
            : profitLoss > 0
            ? "text-green-600 dark:text-green-400"
            : "text-red-600 dark:text-red-400";

    const symbol =
        coin.symbol?.toUpperCase() || "";

    return (
        <tr className="transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-gray-700/40">

            {/* Cryptocurrency market rank */}

            <td className={cell}>

                <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">

                    {coin.market_cap_rank != null
                        ? `#${coin.market_cap_rank}`
                        : "N/A"}

                </span>

            </td>

            {/* Cryptocurrency information */}

            <td className="px-4 py-4">

                <div className="flex min-w-[130px] items-center gap-3">

                    {coin.image ? (

                        <img
                            src={coin.image}
                            alt={`${coin.name} logo`}
                            loading="lazy"
                            className="h-10 w-10 shrink-0 rounded-full object-contain"
                        />

                    ) : (

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">

                            {symbol || "CR"}

                        </div>

                    )}

                    <div className="min-w-0">

                        <p className="font-semibold text-gray-900 dark:text-white">

                            {coin.name}

                        </p>

                        <p className="mt-1 text-xs font-medium uppercase text-gray-500 dark:text-gray-400">

                            {symbol}

                        </p>

                    </div>

                </div>

            </td>

            {/* Current market price */}

            <td className={cell}>

                <p className="font-semibold tabular-nums text-gray-900 dark:text-white">

                    {validPrice
                        ? formatMoney(price, 8)
                        : "Unavailable"}

                </p>

                <p className="mt-1 text-xs text-gray-400">

                    Per coin

                </p>

            </td>

            {/* Total investment */}

            <td className={cell}>

                <p className="font-semibold tabular-nums text-gray-900 dark:text-white">

                    {validInvestment
                        ? formatMoney(investment)
                        : "Unavailable"}

                </p>

            </td>

            {/* Cryptocurrency quantity */}

            <td className={cell}>

                <p className="font-semibold tabular-nums text-gray-900 dark:text-white">

                    {validQuantity
                        ? formatQuantity(quantity)
                        : "Unavailable"}

                </p>

                <p className="mt-1 text-xs text-gray-400">

                    {symbol}

                </p>

            </td>

            {/* Current market value */}

            <td className={cell}>

                <p className="font-semibold tabular-nums text-gray-900 dark:text-white">

                    {formatMoney(currentValue)}

                </p>

            </td>

            {/* Profit and loss */}

            <td className="whitespace-nowrap px-4 py-4">

                <div className={profitColour}>

                    <p className="text-sm font-bold tabular-nums">

                        {formatSignedMoney(profitLoss)}

                    </p>

                    <div className="mt-1 flex items-center gap-1 text-xs font-semibold">

                        {profitPercentage !== null &&
                        profitPercentage > 0 && (

                            <TrendingUpIcon
                                sx={{ fontSize: 16 }}
                            />

                        )}

                        {profitPercentage !== null &&
                        profitPercentage < 0 && (

                            <TrendingDownIcon
                                sx={{ fontSize: 16 }}
                            />

                        )}

                        {formatPercentage(
                            profitPercentage
                        )}

                    </div>

                </div>

            </td>

            {/* Portfolio allocation */}

            <td className="min-w-[120px] px-4 py-4">

                <p className="text-sm font-semibold tabular-nums text-gray-900 dark:text-white">

                    {allocation !== null
                        ? `${allocation.toFixed(2)}%`
                        : "N/A"}

                </p>

                {allocation !== null && (

                    <div
                        role="meter"
                        aria-label={`${coin.name} portfolio allocation`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={
                            Math.min(
                                100,
                                Math.max(0, allocation)
                            )
                        }
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
                    >

                        <div
                            className="h-full rounded-full bg-blue-500 transition-all duration-500"
                            style={{
                                width: `${Math.min(
                                    100,
                                    Math.max(0, allocation)
                                )}%`,
                            }}
                        />

                    </div>

                )}

            </td>

            {/* Portfolio management actions */}

            <td className="whitespace-nowrap px-4 py-4">

                <div className="flex items-center gap-2">

                    {/* Watchlist button */}

                    <button
                        type="button"
                        aria-label={
                            isStarred
                                ? `Remove ${coin.name} from watchlist`
                                : `Add ${coin.name} to watchlist`
                        }
                        aria-pressed={Boolean(isStarred)}
                        title={
                            isStarred
                                ? "Remove from watchlist"
                                : "Add to watchlist"
                        }
                        onClick={() =>
                            toggleWatchlist(
                                coin.id,
                                coin.name
                            )
                        }
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                            isStarred
                                ? "bg-amber-100 text-amber-500 dark:bg-amber-900/30 dark:text-amber-400"
                                : "bg-gray-100 text-gray-400 hover:bg-amber-50 hover:text-amber-500 dark:bg-gray-700"
                        }`}
                    >

                        {isStarred
                            ? <StarIcon fontSize="small" />
                            : <StarOutlineIcon fontSize="small" />}

                    </button>

                    {/* Add portfolio holding */}

                    <button
                        type="button"
                        onClick={() =>
                            toggleForm(coin, "add")
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400"
                    >

                        <AddIcon
                            sx={{ fontSize: 16 }}
                        />

                        Add

                    </button>

                    {/* Remove portfolio holding */}

                    <button
                        type="button"
                        disabled={
                            !validQuantity ||
                            quantity <= 0
                        }
                        onClick={() =>
                            toggleForm(coin, "remove")
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-900/30 dark:text-red-400"
                    >

                        <RemoveIcon
                            sx={{ fontSize: 16 }}
                        />

                        Remove

                    </button>

                </div>

            </td>

        </tr>
    );
};

export default PortfolioCoinRow;
