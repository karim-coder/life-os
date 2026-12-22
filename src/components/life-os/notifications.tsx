"use client";

import { useEffect } from "react";
import { useStats } from "@/lib/hooks";

export function NotificationManager() {
  const { data: stats } = useStats();

  useEffect(() => {
    if (!stats) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const overdue = stats.tasksOverdue || 0;
    const dueToday = stats.tasksToday || 0;
    const inbox = stats.inboxCount || 0;

    // Only notify once per session per condition
    const notified = sessionStorage.getItem("lifeos-notified");
    if (notified) return;

    if (overdue > 0) {
      sendNotification("Overdue tasks", `You have ${overdue} overdue task${overdue > 1 ? "s" : ""}.`);
      sessionStorage.setItem("lifeos-notified", "1");
    } else if (dueToday > 0) {
      sendNotification("Tasks due today", `You have ${dueToday} task${dueToday > 1 ? "s" : ""} due today.`);
      sessionStorage.setItem("lifeos-notified", "1");
    }
  }, [stats]);

  return null;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function sendNotification(title: string, body: string) {
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/icon-192.png" });
    } catch {
      // Android only allows notifications from a service worker
    }
  }
}
