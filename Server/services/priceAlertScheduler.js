
const { checkPriceAlerts } = require("./priceAlertService");

let schedulerInterval = null;
let isChecking = false;

const startPriceAlertScheduler = () => {
    if (schedulerInterval) {
        console.log("Price Alert Scheduler is already running");
        return;
    }

    console.log("Price Alert Scheduler started (60-second interval)");

    const runCheck = async () => {
        if (isChecking) {
            console.log("Previous price check still running. Skipping.");
            return;
        }

        isChecking = true;

        try {
            const result = await checkPriceAlerts();

            console.log("Price Alert Check:", result);
        } catch (error) {
            console.error("Scheduled Price Alert Check Failed:", error);
        } finally {
            isChecking = false;
        }
    };

    // Run the first check immediately
    runCheck();

    // Repeat every 60 seconds
    schedulerInterval = setInterval(runCheck, 60 * 1000);
};

const stopPriceAlertScheduler = () => {
    if (schedulerInterval) {
        clearInterval(schedulerInterval);
        schedulerInterval = null;
        console.log("Price Alert Scheduler stopped");
    }
};

module.exports = {
    startPriceAlertScheduler,
    stopPriceAlertScheduler,
};
