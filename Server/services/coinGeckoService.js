
const DEFAULT_CACHE_DURATION = 60 * 1000;
const RATE_LIMIT_COOLDOWN = 60 * 1000;
const REQUEST_SPACING = 2000;
const REQUEST_TIMEOUT = 15000;
const MAX_CACHE_ENTRIES = 250;

// Shared market data cache

const marketCache = new Map();

// Track ongoing API requests

const pendingRequests = new Map();

// Shared rate-limit state

let rateLimitedUntil = 0;
let nextRequestTime = 0;

// Global request queue

let requestQueue = Promise.resolve();

// Delay helper

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// Create a structured API error

const createAPIError = (
    message,
    status,
    retryAfterMs = null
) => {
    const error = new Error(message);

    error.status = status;
    error.retryAfterMs = retryAfterMs;

    return error;
};

// Normalize API URLs for consistent cache keys

const normalizeURL = (input) => {
    const url = new URL(input);

    if (
        url.protocol !== "https:" ||
        url.hostname !== "api.coingecko.com" ||
        url.port ||
        url.username ||
        url.password ||
        !url.pathname.startsWith("/api/v3/")
    ) {
        throw new Error("Invalid CoinGecko API URL.");
    }

    // Remove URL fragments

    url.hash = "";

    // Normalize cryptocurrency ID ordering

    const ids = url.searchParams.get("ids");

    if (ids) {
        const normalizedIds = [
            ...new Set(
                ids.split(",")
                    .map((id) => id.trim())
                    .filter(Boolean)
            ),
        ].sort();

        url.searchParams.set(
            "ids",
            normalizedIds.join(",")
        );
    }

    // Ensure equivalent URLs have the same cache key

    url.searchParams.sort();

    return url.toString();
};

// Retrieve fresh cached data

const getCachedData = (key, cacheDuration) => {
    const cached = marketCache.get(key);

    if (!cached) return null;

    if (
        Date.now() - cached.fetchedAt <
        cacheDuration
    ) {
        return cached;
    }

    return null;
};

// Save API responses in the cache

const saveCachedData = (key, data) => {
    marketCache.delete(key);

    marketCache.set(key, {
        data,
        fetchedAt: Date.now(),
    });

    // Prevent unlimited cache growth

    while (marketCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey =
            marketCache.keys().next().value;

        marketCache.delete(oldestKey);
    }
};

// Handle CoinGecko HTTP 429 responses

const handleRateLimit = (response) => {
    const retryAfter =
        response.headers.get("retry-after");

    let cooldown = RATE_LIMIT_COOLDOWN;

    if (retryAfter) {
        const seconds = Number(retryAfter);

        if (
            Number.isFinite(seconds) &&
            seconds >= 0
        ) {
            cooldown = Math.max(
                cooldown,
                seconds * 1000
            );
        } else {
            const retryDate = Date.parse(retryAfter);

            if (Number.isFinite(retryDate)) {
                cooldown = Math.max(
                    cooldown,
                    retryDate - Date.now()
                );
            }
        }
    }

    rateLimitedUntil = Math.max(
        rateLimitedUntil,
        Date.now() + cooldown
    );

    console.warn(
        "CoinGecko rate limit reached. Cooldown:",
        Math.ceil(cooldown / 1000),
        "seconds"
    );
};

// Check shared rate-limit cooldown

const checkRateLimit = () => {
    const remaining =
        rateLimitedUntil - Date.now();

    if (remaining > 0) {
        throw createAPIError(
            "CoinGecko rate limit reached. Please try again later.",
            429,
            remaining
        );
    }
};

// Process API requests sequentially

const queueRequest = (task) => {
    const request = requestQueue.then(async () => {
        checkRateLimit();

        const delay = Math.max(
            0,
            nextRequestTime - Date.now()
        );

        if (delay > 0) {
            await sleep(delay);
        }

        checkRateLimit();

        try {
            return await task();
        } finally {
            nextRequestTime =
                Date.now() + REQUEST_SPACING;
        }
    });

    requestQueue = request.catch(() => {});

    return request;
};

// Execute an external CoinGecko request

const fetchCoinGecko = async (url) => {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(
            REQUEST_TIMEOUT
        ),
    });

    // Handle shared API rate limiting

    if (response.status === 429) {
        handleRateLimit(response);

        throw createAPIError(
            "CoinGecko API rate limit reached.",
            429,
            Math.max(
                0,
                rateLimitedUntil - Date.now()
            )
        );
    }

    if (!response.ok) {
        throw createAPIError(
            `CoinGecko returned status ${response.status}`,
            response.status
        );
    }

    const data = await response.json();

    return data;
};

// Main shared CoinGecko request function

const requestCoinGecko = async (
    input,
    options = {}
) => {
    const key = normalizeURL(input);

    const cacheDuration =
        options.cacheDuration ??
        DEFAULT_CACHE_DURATION;

    if (
        !Number.isFinite(cacheDuration) ||
        cacheDuration < 0
    ) {
        throw new Error("Invalid cache duration.");
    }

    // Return fresh cached data

    const cached = getCachedData(
        key,
        cacheDuration
    );

    if (cached) {
        console.log(
            "CoinGecko cache hit:",
            new URL(key).pathname
        );

        return cached.data;
    }

    // Reuse an existing identical request

    if (pendingRequests.has(key)) {
        return pendingRequests.get(key);
    }

    // Prevent requests during rate-limit cooldown

    checkRateLimit();

    // Add new request to the shared queue

    const request = queueRequest(async () => {
        const cachedAgain = getCachedData(
            key,
            cacheDuration
        );

        if (cachedAgain) {
            return cachedAgain.data;
        }

        console.log(
            "CoinGecko API request:",
            new URL(key).pathname
        );

        const data = await fetchCoinGecko(key);

        saveCachedData(key, data);

        return data;
    });

    pendingRequests.set(key, request);

    try {
        return await request;
    } finally {
        pendingRequests.delete(key);
    }
};

// Retrieve cache information for debugging

const getCacheStatus = () => {
    return {
        cachedRequests: marketCache.size,

        pendingRequests: pendingRequests.size,

        rateLimited:
            Date.now() < rateLimitedUntil,

        cooldownRemainingSeconds:
            Math.max(
                0,
                Math.ceil(
                    (
                        rateLimitedUntil -
                        Date.now()
                    ) / 1000
                )
            ),
    };
};

module.exports = {
    requestCoinGecko,
    getCacheStatus,
};
