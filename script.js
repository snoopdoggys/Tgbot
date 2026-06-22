(() => {
  const $ = (selector) => document.querySelector(selector);

  const setText = (selector, value) => {
    const element = $(selector);
    if (element) {
      element.textContent = value;
    }
  };

  const setMessage = (selector, value, state = "") => {
    const element = $(selector);
    if (!element) {
      return;
    }
    element.textContent = value;
    element.className = `message ${state}`.trim();
  };

  const canvas = $("#space-canvas");
  const context = canvas.getContext("2d");
  const pointer = { x: 0, y: 0 };
  let stars = [];
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  const resizeCanvas = () => {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const starCount = Math.max(80, Math.floor((width * height) / 11500));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * 1.8 + 0.25,
      size: Math.random() * 1.9 + 0.45,
      speed: Math.random() * 0.45 + 0.12,
    }));
  };

  const drawBackground = () => {
    context.clearRect(0, 0, width, height);

    const gradient = context.createRadialGradient(
      width * 0.5 + pointer.x * 32,
      height * 0.32 + pointer.y * 32,
      0,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    gradient.addColorStop(0, "rgba(34, 211, 238, 0.12)");
    gradient.addColorStop(0.38, "rgba(10, 10, 26, 0.16)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    stars.forEach((star, index) => {
      star.y += star.speed * star.z;
      star.x += Math.sin((Date.now() / 1800) + index) * 0.08 * star.z;

      if (star.y > height + 10) {
        star.y = -10;
        star.x = Math.random() * width;
      }

      const projectedX = star.x + pointer.x * 16 * star.z;
      const projectedY = star.y + pointer.y * 16 * star.z;
      context.beginPath();
      context.arc(projectedX, projectedY, star.size * star.z, 0, Math.PI * 2);
      context.fillStyle = `rgba(165, 243, 252, ${0.18 + star.z * 0.16})`;
      context.fill();

      for (let neighborIndex = index + 1; neighborIndex < stars.length; neighborIndex += 1) {
        const neighbor = stars[neighborIndex];
        const dx = projectedX - (neighbor.x + pointer.x * 16 * neighbor.z);
        const dy = projectedY - (neighbor.y + pointer.y * 16 * neighbor.z);
        const distance = Math.hypot(dx, dy);
        if (distance < 120) {
          context.beginPath();
          context.moveTo(projectedX, projectedY);
          context.lineTo(neighbor.x + pointer.x * 16 * neighbor.z, neighbor.y + pointer.y * 16 * neighbor.z);
          context.strokeStyle = `rgba(45, 212, 191, ${0.12 * (1 - distance / 120)})`;
          context.lineWidth = 1;
          context.stroke();
        }
      }
    });

    requestAnimationFrame(drawBackground);
  };

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pointermove", (event) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  });

  resizeCanvas();
  drawBackground();

  const cardBrands = [
    { name: "Visa", pattern: /^4/, lengths: [13, 16, 19] },
    { name: "Mastercard", pattern: /^(5[1-5]|2[2-7])/, lengths: [16] },
    { name: "American Express", pattern: /^3[47]/, lengths: [15] },
    { name: "Discover", pattern: /^(6011|65|64[4-9]|622)/, lengths: [16, 19] },
    { name: "Diners Club", pattern: /^3(0[0-5]|[68])/, lengths: [14, 16, 19] },
    { name: "JCB", pattern: /^35/, lengths: [16, 17, 18, 19] },
    { name: "UnionPay", pattern: /^62/, lengths: [16, 17, 18, 19] },
  ];

  const normalizeDigits = (value) => value.replace(/\D/g, "");

  const luhnCheck = (digits) => {
    let sum = 0;
    let shouldDouble = false;

    for (let index = digits.length - 1; index >= 0; index -= 1) {
      let digit = Number(digits[index]);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }

    return sum > 0 && sum % 10 === 0;
  };

  const detectBrand = (digits) => {
    return cardBrands.find((brand) => brand.pattern.test(digits)) || {
      name: "Unknown",
      lengths: [12, 13, 14, 15, 16, 17, 18, 19],
    };
  };

  const maskDigits = (digits) => {
    if (digits.length <= 4) {
      return digits;
    }
    return `${"*".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
  };

  const validateCard = () => {
    const input = $("#card-number");
    const digits = normalizeDigits(input.value);
    const brand = detectBrand(digits);
    const lengthMatches = brand.lengths.includes(digits.length);
    const luhnPasses = luhnCheck(digits);
    const possibleLength = digits.length >= 12 && digits.length <= 19;

    setText("#card-brand", brand.name);
    setText("#card-length", `${digits.length} digit${digits.length === 1 ? "" : "s"}`);
    setText("#card-luhn", digits.length ? (luhnPasses ? "Pass" : "Fail") : "Waiting");

    if (!digits.length) {
      setText("#card-status", "Ready");
      setMessage("#card-message", "Enter sample digits to run a local structure check.");
      return;
    }

    if (lengthMatches && luhnPasses) {
      setText("#card-status", "Format valid");
      setMessage(
        "#card-message",
        `${brand.name} pattern detected for ${maskDigits(digits)}. This is only a local format check.`,
        "good",
      );
      return;
    }

    if (!possibleLength) {
      setText("#card-status", "Length issue");
      setMessage("#card-message", "Card-like numbers usually contain 12 to 19 digits.", "warn");
      return;
    }

    if (!lengthMatches) {
      setText("#card-status", "Brand length issue");
      setMessage("#card-message", `${brand.name} numbers usually use length(s): ${brand.lengths.join(", ")}.`, "warn");
      return;
    }

    setText("#card-status", "Checksum fail");
    setMessage("#card-message", "The number does not pass the Luhn checksum.", "bad");
  };

  $("#validate-card").addEventListener("click", validateCard);
  $("#card-number").addEventListener("input", (event) => {
    const digits = normalizeDigits(event.target.value).slice(0, 19);
    event.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
    validateCard();
  });

  let latestValidProxies = [];

  const isIpv4 = (host) => {
    const parts = host.split(".");
    return parts.length === 4 && parts.every((part) => {
      if (!/^\d{1,3}$/.test(part)) {
        return false;
      }
      const number = Number(part);
      return number >= 0 && number <= 255 && String(number) === String(Number(part));
    });
  };

  const isHostname = (host) => {
    if (host.length > 253 || host.includes("..")) {
      return false;
    }
    return host.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
  };

  const parseProxyLine = (line) => {
    const original = line.trim();
    if (!original) {
      return { status: "empty", original };
    }

    const withoutScheme = original.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
    const match = withoutScheme.match(/^(?:(?<auth>[^@\s]+)@)?(?<host>\[[^\]]+\]|[^:\s]+):(?<port>\d{1,5})$/);
    if (!match || !match.groups) {
      return { status: "invalid", original, reason: "Expected host:port or user:pass@host:port." };
    }

    const host = match.groups.host.replace(/^\[|\]$/g, "");
    const port = Number(match.groups.port);
    const auth = match.groups.auth || "";
    const looksLikeIpv6 = match.groups.host.startsWith("[") && match.groups.host.endsWith("]");
    const validHost = looksLikeIpv6 || isIpv4(host) || isHostname(host);

    if (!validHost) {
      return { status: "invalid", original, reason: "Host is not a valid IPv4, bracketed IPv6, or hostname." };
    }

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { status: "invalid", original, reason: "Port must be between 1 and 65535." };
    }

    if (auth && !/^[^\s:]+:[^\s:]+$/.test(auth)) {
      return { status: "invalid", original, reason: "Auth must look like user:pass." };
    }

    const normalizedHost = looksLikeIpv6 ? `[${host.toLowerCase()}]` : host.toLowerCase();
    const normalized = `${auth ? `${auth}@` : ""}${normalizedHost}:${port}`;
    return { status: "valid", original, normalized };
  };

  const checkProxies = () => {
    const input = $("#proxy-input").value;
    const lines = input.split(/\r?\n/);
    const seen = new Set();
    const valid = [];
    const invalid = [];
    let duplicateCount = 0;

    lines.forEach((line, index) => {
      const result = parseProxyLine(line);
      if (result.status === "empty") {
        return;
      }

      if (result.status === "invalid") {
        invalid.push(`Line ${index + 1}: ${result.reason} (${result.original})`);
        return;
      }

      if (seen.has(result.normalized)) {
        duplicateCount += 1;
        invalid.push(`Line ${index + 1}: Duplicate (${result.original})`);
        return;
      }

      seen.add(result.normalized);
      valid.push(result.normalized);
    });

    latestValidProxies = valid;
    setText("#proxy-valid-count", String(valid.length));
    setText("#proxy-invalid-count", String(invalid.filter((item) => !item.includes("Duplicate")).length));
    setText("#proxy-duplicate-count", String(duplicateCount));
    setText("#valid-proxies", valid.length ? valid.join("\n") : "No valid proxies found.");
    setText("#invalid-proxies", invalid.length ? invalid.join("\n") : "No issues found.");
  };

  $("#check-proxies").addEventListener("click", checkProxies);
  $("#clear-proxies").addEventListener("click", () => {
    $("#proxy-input").value = "";
    latestValidProxies = [];
    setText("#proxy-valid-count", "0");
    setText("#proxy-invalid-count", "0");
    setText("#proxy-duplicate-count", "0");
    setText("#valid-proxies", "No valid proxies yet.");
    setText("#invalid-proxies", "No issues yet.");
  });
  $("#copy-proxies").addEventListener("click", async () => {
    if (!latestValidProxies.length) {
      checkProxies();
    }

    if (!latestValidProxies.length) {
      setText("#valid-proxies", "No valid proxies to copy.");
      return;
    }

    try {
      await navigator.clipboard.writeText(latestValidProxies.join("\n"));
      setText("#valid-proxies", `${latestValidProxies.join("\n")}\n\nCopied to clipboard.`);
    } catch {
      setText("#valid-proxies", `${latestValidProxies.join("\n")}\n\nClipboard access was blocked by the browser.`);
    }
  });

  const randomInt = (max) => {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] % max;
  };

  $("#generate-password").addEventListener("click", () => {
    const length = Math.min(64, Math.max(8, Number($("#password-length").value) || 20));
    $("#password-length").value = String(length);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*()-_=+[]{}";
    const password = Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
    setText("#password-output", password);
  });

  $("#hash-text").addEventListener("click", async () => {
    const value = $("#hash-input").value;
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    setText("#hash-output", hash);
  });

  const toBase64 = (value) => {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  };

  const fromBase64 = (value) => {
    const binary = atob(value.trim());
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };

  $("#encode-base64").addEventListener("click", () => {
    setText("#base64-output", toBase64($("#base64-input").value));
  });

  $("#decode-base64").addEventListener("click", () => {
    try {
      setText("#base64-output", fromBase64($("#base64-input").value));
    } catch {
      setText("#base64-output", "Invalid Base64 input.");
    }
  });

  $("#format-json").addEventListener("click", () => {
    try {
      const parsed = JSON.parse($("#json-input").value);
      setText("#json-output", JSON.stringify(parsed, null, 2));
    } catch (error) {
      setText("#json-output", `Invalid JSON: ${error.message}`);
    }
  });

  $("#generate-uuid").addEventListener("click", () => {
    const uuid = crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
      const value = randomInt(16);
      const nibble = char === "x" ? value : (value & 0x3) | 0x8;
      return nibble.toString(16);
    });
    setText("#uuid-output", uuid);
  });

  $("#convert-timestamp").addEventListener("click", () => {
    const raw = $("#timestamp-input").value.trim();
    const value = Number(raw);
    if (!raw || !Number.isFinite(value)) {
      setText("#timestamp-output", "Enter a valid Unix timestamp.");
      return;
    }

    const milliseconds = raw.length > 10 ? value : value * 1000;
    const date = new Date(milliseconds);
    if (Number.isNaN(date.getTime())) {
      setText("#timestamp-output", "Timestamp is outside the supported range.");
      return;
    }

    setText(
      "#timestamp-output",
      `UTC: ${date.toISOString()}\nLocal: ${date.toLocaleString()}`,
    );
  });
})();
