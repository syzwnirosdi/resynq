import { useCallback, useEffect, useRef } from "react";

/*
 * RESYNQ: AINS-confirmed record synchronizer
 *
 * Only consumes a completed-record queue created by the Browser Companion
 * AFTER the companion detects an actual AINS success screen.
 * This component never marks a record completed based on autofill alone.
 *
 * Browser Companion's existing message contract is retained unchanged.
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const WEB_SOURCE = "RESYNQ_WEB_APP";
const COMPANION_SOURCE = "RESYNQ_COMPANION";

const TYPE = {
  ping: "RESYNQ_COMPANION_PING",
  pong: "RESYNQ_COMPANION_PONG",
  setUser: "RESYNQ_SET_USER",
  userUpdated: "RESYNQ_USER_UPDATED",
  requestQueue: "RESYNQ_GET_PENDING_COMPLETED",
  pendingQueue: "RESYNQ_PENDING_COMPLETED",
  acknowledge: "RESYNQ_ACK_COMPLETED",
  acknowledged: "RESYNQ_COMPLETED_ACK",
};

function safeJSON(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getToken() {
  return (
    sessionStorage.getItem("resynqToken") ||
    localStorage.getItem("resynqToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
}

function getEmail() {
  const user = safeJSON(localStorage.getItem("resynqUser")) || {};
  const registration =
    safeJSON(localStorage.getItem("resynqRegistration")) || {};

  // Prioritize the current login identity over older shortcut keys.
  return String(
    user.email ||
      user.delima_email ||
      localStorage.getItem("resynqUserEmail") ||
      localStorage.getItem("email") ||
      registration.email ||
      ""
  )
    .trim()
    .toLowerCase();
}

function postToBridge(payload) {
  window.postMessage({ source: WEB_SOURCE, ...payload }, window.location.origin);
}

export default function CompletedRecordSync() {
  const syncingRef = useRef(new Set());
  const lastIdentityRef = useRef("");
  const lastQueueCountRef = useRef(null);

  const syncIdentity = useCallback(() => {
    if (!getToken()) {
      lastIdentityRef.current = "";
      return false;
    }

    const email = getEmail();
    if (!email) {
      console.warn("[RESYNQ Sync] Login email not available. Queue sync paused.");
      return false;
    }

    if (email !== lastIdentityRef.current) {
      postToBridge({ type: TYPE.setUser, email });
      lastIdentityRef.current = email;
      console.info("[RESYNQ Sync] Identity sent to Browser Companion.");
    }
    return true;
  }, []);

  const requestQueue = useCallback(() => {
    if (!getToken() || !getEmail()) return;
    postToBridge({ type: TYPE.requestQueue });
  }, []);

  const syncOne = useCallback(async (item) => {
    if (!item?.id || !item?.record || typeof item.record !== "object") return;
    if (syncingRef.current.has(item.id)) return;

    const token = getToken();
    const currentEmail = getEmail();
    const queueEmail = String(item.accountEmail || "").trim().toLowerCase();

    if (!token || !currentEmail) return;

    // Defense in depth: bridge already filters queue by email, but verify again.
    if (!queueEmail || queueEmail !== currentEmail) {
      console.warn("[RESYNQ Sync] Completed item belongs to another/unverified account. Not synced.");
      return;
    }

    if (!item.record.title || !item.record.author) {
      console.warn("[RESYNQ Sync] Queued completion is missing title or author. Kept in queue.");
      return;
    }

    syncingRef.current.add(item.id);

    try {
      console.info("[RESYNQ Sync] Sending confirmed completed record to backend.");
      const response = await fetch(`${API_BASE_URL}/api/records/sync-completed`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          queueId: item.id,
          accountEmail: queueEmail,
          submittedAt: item.submittedAt,
          confirmedAt: item.confirmedAt,
          source: "AINS",
          ...item.record,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) {
        throw new Error(
          `HTTP ${response.status}: ${result.message || "Completed sync not confirmed"}`
        );
      }

      // The server must confirm the record is actually COMPLETE before ACK.
      if (String(result.record?.status || "").toUpperCase() !== "COMPLETED") {
        throw new Error("Backend did not return a COMPLETED record. Queue retained.");
      }

      console.info(
        `[RESYNQ Sync] ✅ Backend saved COMPLETED (${result.action || "synced"}).`
      );

      postToBridge({ type: TYPE.acknowledge, queueId: item.id });

      // Dashboard and MyRecords listen for this event and reload actual DB data.
      window.dispatchEvent(
        new CustomEvent("resynq:records-updated", {
          detail: { action: result.action || "synced", record: result.record },
        })
      );
    } catch (error) {
      // Never ACK on error. Extension retains it for another attempt.
      console.error("[RESYNQ Sync] Sync failed; completion remains queued:", error);
    } finally {
      syncingRef.current.delete(item.id);
    }
  }, []);

  const processQueue = useCallback(async (records) => {
    const items = Array.isArray(records) ? records : [];
    if (lastQueueCountRef.current !== items.length) {
      console.info(`[RESYNQ Sync] Pending AINS completed items: ${items.length}`);
      lastQueueCountRef.current = items.length;
    }

    for (const item of items) {
      await syncOne(item);
    }
  }, [syncOne]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const message = event.data;
      if (!message || message.source !== COMPANION_SOURCE) return;

      switch (message.type) {
        case TYPE.pong:
          // Companion loaded/reloaded. Re-request its queue.
          syncIdentity();
          requestQueue();
          break;
        case TYPE.userUpdated:
          if (message.success) requestQueue();
          break;
        case TYPE.pendingQueue:
          void processQueue(message.records);
          break;
        case TYPE.acknowledged:
          if (message.success) console.info("[RESYNQ Sync] Companion acknowledged queue item.");
          break;
        default:
          break;
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [processQueue, requestQueue, syncIdentity]);

  useEffect(() => {
    const tick = () => {
      if (syncIdentity()) requestQueue();
    };

    // Extension may initialize after React, so probe and retry.
    postToBridge({ type: TYPE.ping });
    tick();
    const startupRetry = window.setTimeout(tick, 1200);
    const interval = window.setInterval(tick, 10000);
    const onFocus = () => tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(startupRetry);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [requestQueue, syncIdentity]);

  return null;
}
