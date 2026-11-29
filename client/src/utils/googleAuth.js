let loadPromise = null;

export const loadGoogleIdentityServices = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Sign-In is only available in the browser."));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-google-identity-services]");
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentityServices = "true";

    const timeout = setTimeout(() => {
      loadPromise = null;
      reject(
        new Error("Google Sign-In took too long to load. Check your internet connection.")
      );
    }, 15000);

    script.onload = () => {
      clearTimeout(timeout);
      if (window.google?.accounts?.id) {
        resolve();
      } else {
        loadPromise = null;
        reject(new Error("Google Sign-In did not initialise."));
      }
    };

    script.onerror = () => {
      clearTimeout(timeout);
      loadPromise = null;
      reject(new Error("Could not load Google Sign-In. Check your internet connection."));
    };

    document.body.appendChild(script);
  });

  return loadPromise;
};
