(function () {
  "use strict";

  if (window.__goTransferWhatsappConversionTracking) return;
  window.__goTransferWhatsappConversionTracking = true;

  const conversionDestination = "AW-18353045092/iyFCCL_p8N4cEOT8tK9E";
  const whatsappHosts = new Set([
    "wa.me",
    "www.wa.me",
    "api.whatsapp.com",
    "web.whatsapp.com",
    "www.whatsapp.com",
  ]);

  function isWhatsappLink(element) {
    const rawUrl = element.getAttribute("href") || element.getAttribute("formaction");
    if (!rawUrl) return false;
    if (rawUrl.toLowerCase().startsWith("whatsapp:")) return true;

    try {
      return whatsappHosts.has(new URL(rawUrl, window.location.href).hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  window.gtag_report_conversion = function (url) {
    const callback = function () {
      if (typeof url !== "undefined") window.location = url;
    };

    if (typeof window.gtag === "function") {
      window.gtag("event", "conversion", {
        send_to: conversionDestination,
        event_callback: callback,
      });
    }

    return false;
  };

  document.addEventListener(
    "click",
    function (event) {
      if (!event.isTrusted || !(event.target instanceof Element)) return;

      const linkOrButton = event.target.closest("a, button");
      if (!linkOrButton || !isWhatsappLink(linkOrButton)) return;

      window.gtag_report_conversion();
    },
    true,
  );
})();
