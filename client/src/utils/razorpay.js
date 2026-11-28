let loadPromise = null;

/**
 * Loads the Razorpay Checkout script once and reuses it.
 * The script is hosted by Razorpay, so it is loaded only when needed.
 */
export const loadRazorpay = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout is only available in the browser."));
  }

  if (window.Razorpay) {
    return Promise.resolve();
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-razorpay-checkout]");
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";

    const timeout = setTimeout(() => {
      loadPromise = null;
      reject(new Error("Razorpay Checkout took too long to load. Check your internet connection."));
    }, 15000);

    script.onload = () => {
      clearTimeout(timeout);
      if (window.Razorpay) {
        resolve();
      } else {
        loadPromise = null;
        reject(new Error("Razorpay Checkout did not initialise."));
      }
    };

    script.onerror = () => {
      clearTimeout(timeout);
      loadPromise = null;
      reject(new Error("Could not load Razorpay Checkout. Check your internet connection."));
    };

    document.body.appendChild(script);
  });

  return loadPromise;
};
