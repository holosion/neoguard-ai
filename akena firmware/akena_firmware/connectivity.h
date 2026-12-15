#pragma once
#if NEOGUARD_ENABLE_NETWORK
#include "offline_sync.h"
bool wifiOnline() { return WiFi.status() == WL_CONNECTED; }
String wifiAddress() { return WiFi.localIP().toString(); }
void printConnectivityStatus() {
  Serial.printf("NETWORK clock_ready=%d RSSI=%ld runtime_http=%d heartbeat_http=%d sync_http=%d accepted=%lu rejected=%lu queue_cursor=%lu queue_damaged=%d TLS_error=%d\n",
    time(nullptr) >= 1700000000, (long)(wifiOnline() ? WiFi.RSSI() : 0),
    (int)lastRuntimeHTTP, (int)lastHeartbeatHTTP, (int)lastSyncHTTP,
    (unsigned long)totalAcceptedReadings, (unsigned long)totalRejectedReadings,
    (unsigned long)uploadCursor, queueDamaged, (int)lastTLSError);
}
void printNetworkConfigInfo() {
  String ssid = savedWifiSsid.length() ? savedWifiSsid : WiFi.SSID();
  Serial.printf("CONFIG wifi_ssid='%s' wifi_status=%d IP=%s gateway=%s dns=%s device_code='%s' secret_set=%d api='%s' session=%lu\n",
    ssid.c_str(), (int)WiFi.status(), wifiAddress().c_str(),
    WiFi.gatewayIP().toString().c_str(), WiFi.dnsIP().toString().c_str(),
    deviceCode.c_str(), deviceSecret.length() > 0, apiBase.c_str(), (unsigned long)assignedSession);
}
void applySerialWifiConfig(const char *payload) {
  String raw(payload);
  int sep = raw.indexOf('|');
  String ssid = sep >= 0 ? raw.substring(0, sep) : raw;
  String pass = sep >= 0 ? raw.substring(sep + 1) : "";
  ssid.trim();
  if (!ssid.length() || ssid.length() > 32 || (pass.length() > 0 && pass.length() < 8) || pass.length() > 64) {
    Serial.println("WIFI ERROR: use WIFI SET <ssid>|<password> (WPA password 8-64 chars, or WIFI SET <open_ssid>| for open Wi-Fi).");
    return;
  }
  Preferences config; config.begin("neoguard", false);
  config.putString("wifi_ssid", ssid);
  config.putString("wifi_pass", pass);
  config.end();
  Serial.printf("WIFI SET: saved SSID '%s'; connecting now...\n", ssid.c_str());
  requestWifiReconnect();
}
void applySerialDeviceConfig(const char *payload) {
  String raw(payload);
  int p1 = raw.indexOf('|');
  if (p1 < 0) {
    Serial.println("DEVICE ERROR: use DEVICE SET <device_code>|<device_secret> (optional |<https_api_url>).");
    return;
  }
  int p2 = raw.indexOf('|', p1 + 1);
  String code = raw.substring(0, p1);
  String secret = p2 >= 0 ? raw.substring(p1 + 1, p2) : raw.substring(p1 + 1);
  String api = p2 >= 0 ? raw.substring(p2 + 1) : apiBase;
  code.trim(); secret.trim(); api.trim();
  while (api.endsWith("/")) api.remove(api.length() - 1);
  bool validCode = code.length() >= 3 && code.length() <= 30;
  for (unsigned i = 0; i < code.length(); ++i) validCode = validCode && (isalnum((unsigned char)code[i]) || code[i] == '_' || code[i] == '-');
  if (!validCode || !api.startsWith("https://") || api.indexOf('@') >= 0) {
    Serial.println("DEVICE ERROR: invalid device_code or HTTPS API URL.");
    return;
  }
  Preferences config; config.begin("neoguard", false);
  if (code != deviceCode) {
    config.putUInt("session", 0); config.putUInt("started", 0);
  }
  config.putString("code", code); config.putString("api", api);
  if (secret.length()) config.putString("secret", secret);
  config.end();
  Serial.printf("DEVICE SET: saved code='%s' api='%s'; restarting after storage sync...\n", code.c_str(), api.c_str());
  if (networkEvents) xEventGroupSetBits(networkEvents, SAFE_RESTART);
}
#else
// No WiFi/HTTP/provisioning headers or tasks are compiled into this validation.
// Existing network credentials and queued uploads are neither read nor changed.
String deviceCode, deviceSecret, setupNetwork, setupPassword;
uint32_t assignedSession = 0;
unsigned ramSize = 0, droppedReadings = 0;
bool queueDamaged = false;
const char *syncState = "OFFLINE / LOCAL SD";
bool wifiOnline() { return false; }
String wifiAddress() { return "0.0.0.0"; }
bool wifiPortalActive() { return false; }
void beginOfflineSync() {}
void serviceOfflineSync() {}
void queueOfflineReading() {}
void requestWifiSetup() { Serial.println("WiFi disabled in this offline validation build."); }
void requestWifiScan() { Serial.println("WiFi disabled in this offline validation build."); }
void requestWifiReconnect() { Serial.println("WiFi disabled in this offline validation build."); }
void printNetworkConfigInfo() { Serial.println("NETWORK disabled"); }
void applySerialWifiConfig(const char *) { Serial.println("WiFi disabled in this offline validation build."); }
void applySerialDeviceConfig(const char *) { Serial.println("WiFi disabled in this offline validation build."); }
void printConnectivityStatus() { Serial.println("NETWORK disabled"); }
#endif
