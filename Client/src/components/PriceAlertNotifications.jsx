
import { useEffect } from "react";
import { toast } from "react-toastify";
import { getAlerts } from "../services/alertsService";

const CHECK_INTERVAL = 15000;

export default function PriceAlertNotifications() {
    useEffect(() => {
        let active = true;
        let checking = false;
        let initialized = false;

        const notifiedAlerts = new Set();

        const checkAlerts = async () => {
            if (checking) return;

            checking = true;

            try {
                const alerts = await getAlerts();

                if (!active) return;

                const triggeredAlerts = alerts.filter(
                    (alert) => alert.isTriggered
                );

                // Identify each individual triggering event
                const getAlertKey = (alert) =>
                    `${alert.id}-${alert.triggeredAt || ""}`;

                // Avoid showing old notifications on login
                if (!initialized) {
                    triggeredAlerts.forEach((alert) => {
                        notifiedAlerts.add(getAlertKey(alert));
                    });

                    initialized = true;
                    return;
                }

                // Notify newly triggered alerts
                for (const alert of triggeredAlerts) {
                    const alertKey = getAlertKey(alert);

                    if (notifiedAlerts.has(alertKey)) {
                        continue;
                    }

                    notifiedAlerts.add(alertKey);

                    toast.success(
                        `Price Alert Triggered! ${alert.coinName} (${alert.symbol}) has reached your target price.`,
                        {
                            position: "top-right",
                            autoClose: 8000,
                            hideProgressBar: false,
                            closeOnClick: true,
                            pauseOnHover: true,
                            draggable: true,
                            toastId: alertKey,
                        }
                    );
                }

            } catch (error) {
                if (active) {
                    console.error(
                        "Price alert notification error:",
                        error
                    );
                }
            } finally {
                checking = false;
            }
        };

        // Check immediately
        checkAlerts();

        // Check for newly triggered alerts every 15 seconds
        const interval = setInterval(
            checkAlerts,
            CHECK_INTERVAL
        );

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    return null;
}
