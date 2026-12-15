#pragma once
#include "runtime_compat.h"
#include <StreamString.h>
#include <esp_wifi.h>

// HTTPClient decodes chunked responses into this bounded sink. Cloud proxies
// may omit Content-Length; a successful reply must still be consumed.
class BoundedBackendReply : public StreamString {
public:
  static constexpr size_t LIMIT = 20000;
  size_t write(const uint8_t *data, size_t size) override {
    if (size > LIMIT - length()) return 0;
    return StreamString::write(data, size);
  }
  size_t write(uint8_t data) override { return write(&data, 1); }
};
constexpr EventBits_t PORTAL_ACTIVE  = 1 << 0;
constexpr EventBits_t PORTAL_REQUEST = 1 << 1;
constexpr EventBits_t SAFE_RESTART   = 1 << 2;
constexpr EventBits_t RUNTIME_REFRESH = 1 << 3;
constexpr EventBits_t WIFI_SCAN_REQ  = 1 << 4;
constexpr EventBits_t WIFI_APPLY_REQ = 1 << 5;

bool wifiPortalActive() { return networkEvents && (xEventGroupGetBits(networkEvents) & PORTAL_ACTIVE); }
void requestWifiSetup() { if (networkEvents) xEventGroupSetBits(networkEvents, PORTAL_REQUEST); }
void requestWifiScan() { if (networkEvents) xEventGroupSetBits(networkEvents, WIFI_SCAN_REQ); }
void requestWifiReconnect() { if (networkEvents) xEventGroupSetBits(networkEvents, WIFI_APPLY_REQ); }

void ensureBackendDns() {
  // Some hotspot leases leave DNS unset. Preserve a supplied resolver, otherwise
  // use public resolvers. The hotspot gateway need not be a DNS proxy. Keep DHCP.
  if (WiFi.status() != WL_CONNECTED || WiFi.dnsIP() != IPAddress(0, 0, 0, 0)) return;
  IPAddress primary = WiFi.dnsIP(1);
  if (primary == IPAddress(0, 0, 0, 0)) primary = IPAddress(1, 1, 1, 1);
  bool saved = WiFi.setDNS(primary, IPAddress(8, 8, 8, 8));
  Serial.printf("NETWORK missing DNS fallback=%s configured=%d\n", primary.toString().c_str(), saved);
}

void diagnoseBackendTransport() {
  static uint32_t lastProbe = 0;
  if (lastProbe && millis() - lastProbe < 30000) return;
  lastProbe = millis();
  int end = apiBase.indexOf('/', 8);
  String host = apiBase.substring(8, end < 0 ? apiBase.length() : end);
  IPAddress address;
  int resolved = WiFi.hostByName(host.c_str(), address);
  Serial.printf("NETWORK route gateway=%s dns=%s host=%s resolved=%d address=%s\n",
    WiFi.gatewayIP().toString().c_str(), WiFi.dnsIP().toString().c_str(),
    host.c_str(), resolved, address.toString().c_str());
  if (resolved) {
    NetworkClient probe;
    int connected = probe.connect(address, 443, 3000);
    int socketError = errno;
    probe.stop();
    Serial.printf("NETWORK TCP443=%d socket_errno=%d\n", connected, socketError);
  }
}

String backendRequest(const String &path, const String *body, int &code) {
  NetworkClientSecure client; client.setCACert(ROOT_CA); client.setHandshakeTimeout(15);
  HTTPClient http; http.setConnectTimeout(10000); http.setTimeout(15000);
  code = -100;
  if (WiFi.status() != WL_CONNECTED || time(nullptr) < 1700000000 || !deviceSecret.length()) return "";
  ensureBackendDns();
  if (!http.begin(client, apiBase + path)) return "";
  http.addHeader("Authorization", "Bearer " + deviceSecret);
  http.addHeader("Content-Type", "application/json");
  code = body ? http.POST(*body) : http.GET();
  if (code < 0) {
    char detail[160]=""; lastTLSError=client.lastError(detail,sizeof(detail));
    Serial.printf("NETWORK transport HTTP=%d TLS=%d %s\n",code,(int)lastTLSError,detail);
    diagnoseBackendTransport();
  } else lastTLSError=0;
  String reply;
  if (code == 200) {
    int declared = http.getSize();
    BoundedBackendReply buffer;
    if (declared > (int)BoundedBackendReply::LIMIT) code = HTTPC_ERROR_STREAM_WRITE;
    else if (!buffer.reserve(declared >= 0 ? declared + 1 : 2048)) code = HTTPC_ERROR_TOO_LESS_RAM;
    else {
      int consumed = http.writeToStream(&buffer);
      if (consumed >= 0 && (size_t)consumed == buffer.length()) reply = buffer;
      else code = consumed < 0 ? consumed : HTTPC_ERROR_STREAM_WRITE;
    }
    if (code < 0) Serial.printf("NETWORK response body incomplete or too large status=%d\n", code);
  }
  http.end(); return reply;
}

static void configureRadioForEastAfrica() {
  // East Africa (ITU Region 1) routers such as Canalbox use 2.4 GHz channels 1..13.
  wifi_country_t country = {"UG", 1, 13, 20, WIFI_COUNTRY_POLICY_MANUAL};
  esp_wifi_set_country(&country);
  WiFi.setTxPower(WIFI_POWER_15dBm);
}

static void startStationConnect(const String &prefSsid, const String &prefPass) {
  String target = prefSsid.length() ? prefSsid : WiFi.SSID();
  if (!target.length()) return;
  // Stop any in-progress STA attempt first so ESP-IDF never rejects esp_wifi_set_config
  // with "wifi:sta is connecting, cannot set config".
  WiFi.setAutoReconnect(false);
  WiFi.disconnect(false, false);
  vTaskDelay(pdMS_TO_TICKS(150));
  WiFi.mode(WIFI_STA);
  configureRadioForEastAfrica();
  WiFi.setSleep(false);
  WiFi.setScanMethod(WIFI_ALL_CHANNEL_SCAN);
  WiFi.setSortMethod(WIFI_CONNECT_AP_BY_SIGNAL);
  WiFi.setMinSecurity(WIFI_AUTH_OPEN);
  WiFi.setAutoReconnect(true);
  if (prefSsid.length()) {
    WiFi.begin(prefSsid.c_str(), prefPass.length() ? prefPass.c_str() : nullptr);
  } else {
    WiFi.begin();
  }
}

void networkWorker(void *) {
  WiFi.persistent(true);
  WiFi.onEvent([](WiFiEvent_t event, WiFiEventInfo_t info) {
    if (event == ARDUINO_EVENT_WIFI_STA_DISCONNECTED) {
      static uint32_t lastLog = 0;
      if (millis() - lastLog >= 4000) {
        lastLog = millis();
        Serial.printf("WIFI EVENT: disconnected reason=%u (201=NO_AP_FOUND, 202/15=WRONG_PASSWORD, 2/3=AUTH_LEAVE)\n",
          (unsigned)info.wifi_sta_disconnected.reason);
      }
    }
  });
  WiFi.mode(WIFI_STA);
  configureRadioForEastAfrica();
  WiFi.setSleep(false);
  WiFi.setScanMethod(WIFI_ALL_CHANNEL_SCAN);
  WiFi.setSortMethod(WIFI_CONNECT_AP_BY_SIGNAL);

  WiFiManager manager;
  manager.setDebugOutput(false); // Library debug logging can expose configuration.
  manager.setConfigPortalBlocking(false);
  manager.setConfigPortalTimeout(180);
  manager.setConnectTimeout(20); manager.setSaveConnectTimeout(20);
  manager.setShowPassword(false); manager.setShowInfoErase(false); manager.setShowInfoUpdate(false);
  manager.setClass("invert");
  WiFiManagerParameter codeField("device_code", "Dashboard device code", deviceCode.c_str(), 30);
  WiFiManagerParameter secretField("device_secret", "Device secret (blank keeps saved secret)", "", 128, "type='password' autocomplete='new-password'");
  WiFiManagerParameter apiField("api", "Backend API URL", apiBase.c_str(), 200);
  manager.addParameter(&codeField); manager.addParameter(&secretField); manager.addParameter(&apiField);
  bool configChanged = false;
  manager.setSaveConfigCallback([&]() {
    // Clear any serial override if Wi-Fi was updated through the phone portal.
    Preferences config; config.begin("neoguard", false);
    config.remove("wifi_ssid"); config.remove("wifi_pass");
    config.end();
    savedWifiSsid = ""; savedWifiPass = "";
  });
  manager.setSaveParamsCallback([&]() {
    String code = codeField.getValue(), secret = secretField.getValue(), api = apiField.getValue();
    code.trim(); api.trim(); while (api.endsWith("/")) api.remove(api.length() - 1);
    if (!code.length() && !secret.length()) {
      Serial.println("SETUP: no device credentials supplied; Wi-Fi setup continues.");
      return;
    }
    bool validCode = code.length() >= 3 && code.length() <= 30;
    for (unsigned i = 0; i < code.length(); ++i) validCode = validCode && (isalnum((unsigned char)code[i]) || code[i] == '_' || code[i] == '-');
    if (!validCode || !api.startsWith("https://") || api.indexOf('@') >= 0) {
      Serial.println("SETUP: invalid device code or HTTPS API URL; device settings not saved."); return;
    }
    Preferences config; config.begin("neoguard", false);
    if (code != deviceCode) {
      config.putUInt("session", 0); config.putUInt("started", 0);
      config.remove("hr_low"); config.remove("hr_high"); config.remove("temp_low"); config.remove("spo2_low");
      if (!secret.length()) config.remove("secret");
    }
    config.putString("code", code); config.putString("api", api);
    if (secret.length()) config.putString("secret", secret);
    config.end(); configChanged = true;
  });
  manager.setAPCallback([](WiFiManager *) { xEventGroupSetBits(networkEvents, PORTAL_ACTIVE); });

  WiFi.mode(WIFI_STA);
  String targetSsid = savedWifiSsid.length() ? savedWifiSsid : WiFi.SSID();
  if (targetSsid.length()) {
    Serial.printf("WIFI: connecting to saved network '%s'...\n", targetSsid.c_str());
    startStationConnect(savedWifiSsid, savedWifiPass);
    uint32_t waitStart = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - waitStart < 18000) {
      vTaskDelay(pdMS_TO_TICKS(250));
    }
    if (WiFi.status() == WL_CONNECTED) {
      Serial.printf("WIFI: connected SSID='%s' IP=%s RSSI=%ld gateway=%s dns=%s\n",
        WiFi.SSID().c_str(), WiFi.localIP().toString().c_str(), (long)WiFi.RSSI(),
        WiFi.gatewayIP().toString().c_str(), WiFi.dnsIP().toString().c_str());
    } else {
      Serial.printf("WIFI: '%s' not yet reachable (status=%d); retrying every 15s in background. Send WIFI SCAN, WIFI SET <ssid>|<pass>, or WIFI SETUP.\n",
        targetSsid.c_str(), (int)WiFi.status());
    }
  } else {
    Serial.println("WIFI: no saved SSID; opening phone setup portal for 180s (or send WIFI SET <ssid>|<pass>).");
    manager.startConfigPortal(setupNetwork.c_str(), setupPassword.c_str());
  }

  ensureBackendDns();
  configTime(0, 0, "pool.ntp.org", "time.google.com");
  uint32_t lastRuntime = millis() - 15000, lastReconnectAttempt = millis(), lastPost = 0;
  bool wasConnected = (WiFi.status() == WL_CONNECTED);
  RuntimeContext cached; cached.limits = alarmLimits;

  for (;;) {
    manager.process();
    if (manager.getConfigPortalActive()) xEventGroupSetBits(networkEvents, PORTAL_ACTIVE);
    else xEventGroupClearBits(networkEvents, PORTAL_ACTIVE);

    if (configChanged && !manager.getConfigPortalActive() && WiFi.status() == WL_CONNECTED) {
      // The main loop owns SD files and restarts only after its current write closes.
      xEventGroupSetBits(networkEvents, SAFE_RESTART);
      vTaskDelay(pdMS_TO_TICKS(20)); continue;
    }

    EventBits_t flags = xEventGroupGetBits(networkEvents);

    if (flags & WIFI_SCAN_REQ) {
      xEventGroupClearBits(networkEvents, WIFI_SCAN_REQ);
      bool wasOnline = (WiFi.status() == WL_CONNECTED);
      if (!wasOnline) {
        WiFi.setAutoReconnect(false);
        WiFi.disconnect(false, false);
        vTaskDelay(pdMS_TO_TICKS(250));
      }
      configureRadioForEastAfrica();
      Serial.println("WIFI SCAN: scanning 2.4 GHz channels 1-13...");
      int n = WiFi.scanNetworks(false, true);
      if (n <= 0) Serial.printf("WIFI SCAN: %d networks found (ensure 2.4 GHz Wi-Fi / hotspot is enabled).\n", n);
      for (int i = 0; i < n; ++i) {
        Serial.printf("WIFI SCAN [%d]: SSID='%s' RSSI=%lddBm ch=%ld auth=%s\n",
          i + 1, WiFi.SSID(i).c_str(), (long)WiFi.RSSI(i), (long)WiFi.channel(i),
          WiFi.encryptionType(i) == WIFI_AUTH_OPEN ? "OPEN" : "SECURED");
      }
      WiFi.scanDelete();
      if (!wasOnline) {
        lastReconnectAttempt = millis() - 15000;
      }
    }

    if (flags & WIFI_APPLY_REQ) {
      xEventGroupClearBits(networkEvents, WIFI_APPLY_REQ);
      if (manager.getConfigPortalActive()) {
        manager.stopConfigPortal();
        xEventGroupClearBits(networkEvents, PORTAL_ACTIVE);
      }
      Preferences config; config.begin("neoguard", true);
      savedWifiSsid = config.getString("wifi_ssid", "");
      savedWifiPass = config.getString("wifi_pass", "");
      config.end();
      String ssidToUse = savedWifiSsid.length() ? savedWifiSsid : WiFi.SSID();
      Serial.printf("WIFI: applying connection to '%s'...\n", ssidToUse.c_str());
      WiFi.disconnect(false, false);
      vTaskDelay(pdMS_TO_TICKS(150));
      startStationConnect(savedWifiSsid, savedWifiPass);
      lastReconnectAttempt = millis();
    }

    if (flags & PORTAL_REQUEST) {
      xEventGroupClearBits(networkEvents, PORTAL_REQUEST);
      if (!manager.getConfigPortalActive()) {
        Serial.printf("WIFI SETUP: portal '%s' active for 180s at http://192.168.4.1\n", setupNetwork.c_str());
        manager.startConfigPortal(setupNetwork.c_str(), setupPassword.c_str());
      }
    }

    bool connectedNow = (WiFi.status() == WL_CONNECTED);
    if (connectedNow && !wasConnected) {
      ensureBackendDns();
      configTime(0, 0, "pool.ntp.org", "time.google.com");
      Serial.printf("WIFI: connected SSID='%s' IP=%s RSSI=%ld gateway=%s dns=%s\n",
        WiFi.SSID().c_str(), WiFi.localIP().toString().c_str(), (long)WiFi.RSSI(),
        WiFi.gatewayIP().toString().c_str(), WiFi.dnsIP().toString().c_str());
      lastRuntime = millis() - 15000; // Immediately refresh backend runtime context on connect!
    } else if (!connectedNow && wasConnected) {
      Serial.printf("WIFI: connection lost (status=%d); will auto-reconnect.\n", (int)WiFi.status());
      lastReconnectAttempt = millis() - 12000;
    }
    wasConnected = connectedNow;

    if (!connectedNow && !manager.getConfigPortalActive() && millis() - lastReconnectAttempt >= 15000) {
      lastReconnectAttempt = millis();
      String ssidToUse = savedWifiSsid.length() ? savedWifiSsid : WiFi.SSID();
      if (ssidToUse.length()) {
        startStationConnect(savedWifiSsid, savedWifiPass);
      }
    }

    // Leave the portal responsive while someone is actively connected to the softAP.
    bool canUseBackend = !(manager.getConfigPortalActive() && WiFi.softAPgetStationNum() > 0);
    bool forceRuntime = (flags & RUNTIME_REFRESH) != 0;
    if (forceRuntime) xEventGroupClearBits(networkEvents, RUNTIME_REFRESH);

    if (canUseBackend && connectedNow && deviceCode.length() >= 3 && deviceSecret.length() &&
        (forceRuntime || millis() - lastRuntime >= 15000)) {
      lastRuntime = millis(); int code;
      String body = backendRequest("/devices/runtime", nullptr, code);
      bool fallback = useLegacyContext(code);
      if (fallback) body = backendRequest("/devices/current-session", nullptr, code);
      lastRuntimeHTTP = code;
      if (code == 401 || code == 403) {
        RuntimeContext denied; denied.denied = true; xQueueOverwrite(runtimeResults, &denied);
      } else if (code == 200) {
        JsonDocument context;
        auto parseError = deserializeJson(context, body);
        if (!parseError && context["device_code"].as<String>() != deviceCode) {
          RuntimeContext denied; denied.denied = true; xQueueOverwrite(runtimeResults, &denied);
        } else if (!parseError) {
          RuntimeContext next = cached;
          next.session = context["session_id"] | 0U; next.started = context["session_started_unix"] | 0U;
          next.serverTime = context["server_time_unix"] | (uint32_t)time(nullptr);
          next.fallback = fallback; next.denied = false;
          if (!fallback) {
            next.limits.hrLow = context["thresholds"]["hr_low"] | cached.limits.hrLow;
            next.limits.hrHigh = context["thresholds"]["hr_high"] | cached.limits.hrHigh;
            // This MLX bench monitor measures surfaces. Do not replace its
            // requested 32 C limit with the server's clinical core-temp default.
            next.limits.tempLow = SURFACE_TEMP_LOW_C;
            next.limits.spo2Low = context["thresholds"]["spo2_low"] | cached.limits.spo2Low;
          }
          if (isfinite(next.limits.hrLow) && isfinite(next.limits.hrHigh) && next.limits.hrLow < next.limits.hrHigh &&
              isfinite(next.limits.tempLow) && isfinite(next.limits.spo2Low)) {
            cached = next; xQueueOverwrite(runtimeResults, &next);
          }
        }
      }
      // Only send an empty heartbeat when no readings are queued, so heartbeats never starve reading uploads.
      if ((!lastPost || millis() - lastPost >= 25000) && uxQueueMessagesWaiting(uploadRequests) == 0 && ramSize == 0) {
        time_t now = time(nullptr); tm utc; gmtime_r(&now, &utc);
        char stamp[32]; strftime(stamp, sizeof(stamp), "%Y-%m-%dT%H:%M:%SZ", &utc);
        JsonDocument heartbeat;
        heartbeat["device_code"] = deviceCode; heartbeat["firmware_version"] = "akena-st7789-7";
        heartbeat["readings"].to<JsonArray>();
        heartbeat["telemetry"]["reported_at"] = stamp;
        heartbeat["telemetry"]["wifi_rssi_dbm"] = WiFi.RSSI();
        heartbeat["telemetry"]["uptime_seconds"] = millis() / 1000;
        String payload; serializeJson(heartbeat, payload);
        int heartbeatCode; backendRequest("/devices/sync", &payload, heartbeatCode);
        lastHeartbeatHTTP = heartbeatCode; lastPost = millis();
      }
    }

    UploadJob *job = nullptr;
    if (xQueueReceive(uploadRequests, &job, pdMS_TO_TICKS(20)) == pdTRUE) {
      job->code = -100;
      if (canUseBackend && WiFi.status() == WL_CONNECTED) {
        uint32_t sinceLast = lastPost ? (millis() - lastPost) : 6000;
        if (sinceLast < 5500) vTaskDelay(pdMS_TO_TICKS(5500 - sinceLast));
        if (WiFi.status() == WL_CONNECTED) {
          job->reply = backendRequest("/devices/sync", &job->body, job->code);
          lastPost = millis();
          if (job->code == 429) {
            vTaskDelay(pdMS_TO_TICKS(5500));
            if (WiFi.status() == WL_CONNECTED) {
              job->reply = backendRequest("/devices/sync", &job->body, job->code);
              lastPost = millis();
            }
          }
        }
      }
      lastSyncHTTP = job->code;
      xQueueSend(uploadResults, &job, portMAX_DELAY);
    }
  }
}

void applyRuntimeContext() {
  RuntimeContext current;
  if (xQueueReceive(runtimeResults, &current, 0) != pdTRUE) return;
  if (current.denied) {
    if (assignedSession) {
      measurement.reset(); thresholdAlarm.reset();
      Preferences config; config.begin("neoguard", false); config.putUInt("session", 0); config.putUInt("started", 0); config.end();
    }
    assignedSession = 0; syncState = "DEVICE AUTH ERROR"; return;
  }
  if (current.serverTime > 1700000000) {
    time_t sysNow = time(nullptr);
    if (labs((long)(sysNow - (time_t)current.serverTime)) > 5) {
      timeval tv = { (time_t)current.serverTime, 0 };
      settimeofday(&tv, nullptr);
    }
    if (!rtcOK || labs((long)(rtc.GetDateTime().TotalSeconds() + 946684800UL - 10800UL - current.serverTime)) > 5) {
      rtc.SetIsWriteProtected(false); rtc.SetDateTime(RtcDateTime(current.serverTime + 10800UL - 946684800UL));
      rtc.SetIsRunning(true); refreshClock();
      Serial.println(current.fallback ? "RTC: synchronized to network time (Nairobi)." : "RTC: synchronized to authenticated backend time (Nairobi).");
    }
  }
  bool changed = assignedSession != current.session;
  bool limitsChanged = alarmLimits.hrLow != current.limits.hrLow || alarmLimits.hrHigh != current.limits.hrHigh ||
    alarmLimits.tempLow != current.limits.tempLow || alarmLimits.spo2Low != current.limits.spo2Low;
  if (changed) { measurement.reset(); thresholdAlarm.reset(); }
  if (limitsChanged) thresholdAlarm.reset();
  assignedSession = current.session; sessionStartedUnix = current.started; alarmLimits = current.limits;
  if (changed || limitsChanged) {
    Preferences config; config.begin("neoguard", false);
    config.putString("context_code", deviceCode);
    config.putUInt("session", assignedSession); config.putUInt("started", sessionStartedUnix);
    config.putFloat("hr_low", alarmLimits.hrLow); config.putFloat("hr_high", alarmLimits.hrHigh);
    config.putFloat("temp_low", alarmLimits.tempLow); config.putFloat("spo2_low", alarmLimits.spo2Low); config.end();
  }
  syncState = !assignedSession ? "NO ACTIVE SESSION" : current.fallback ? "LOCAL LIMITS / ONLINE" : "SESSION CONNECTED";
}
