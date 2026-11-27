import { useCallback, useEffect, useState } from 'react';
import { WellnessState } from './types';
import { gameAudio } from './audio';

const STORAGE_KEY = 'pakistan_open_world_wellness_v1';

export const REMINDER_SECONDS = 40 * 60; // 40 minutes
export const PAUSE_SECONDS = 45 * 60;    // 45 minutes
export const REST_SECONDS = 15 * 60;     // 15 minutes

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function loadInitialWellness(): WellnessState {
  const today = getTodayKey();
  const defaults: WellnessState = {
    sessionSeconds: 0,
    dailyUsedSeconds: 0,
    dailyLimitMinutes: 90,
    reminderShownForCycle: false,
    isResting: false,
    restRemainingSeconds: 0,
    lastUpdatedTimestamp: Date.now(),
    lastDateKey: today,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as WellnessState;

    // Reset daily usage on a new calendar day, but preserve any active rest cooldown
    const elapsedOffline = Math.max(
      0,
      Math.floor((Date.now() - (parsed.lastUpdatedTimestamp || Date.now())) / 1000),
    );

    let isResting = Boolean(parsed.isResting);
    let restRemainingSeconds = Math.max(0, (parsed.restRemainingSeconds || 0) - elapsedOffline);
    if (isResting && restRemainingSeconds <= 0) {
      isResting = false;
      restRemainingSeconds = 0;
    }

    const isNewDay = parsed.lastDateKey !== today;

    return {
      sessionSeconds: isResting ? PAUSE_SECONDS : isNewDay ? 0 : parsed.sessionSeconds || 0,
      dailyUsedSeconds: isNewDay ? 0 : parsed.dailyUsedSeconds || 0,
      dailyLimitMinutes: parsed.dailyLimitMinutes || 90,
      reminderShownForCycle: isNewDay ? false : Boolean(parsed.reminderShownForCycle),
      isResting,
      restRemainingSeconds,
      lastUpdatedTimestamp: Date.now(),
      lastDateKey: today,
    };
  } catch {
    return defaults;
  }
}

export function useWellness(isActiveGameplay: boolean) {
  const [wellness, setWellness] = useState<WellnessState>(loadInitialWellness);
  const [showReminderBanner, setShowReminderBanner] = useState(false);

  const dailyLimitReached =
    wellness.dailyUsedSeconds >= wellness.dailyLimitMinutes * 60;

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...wellness, lastUpdatedTimestamp: Date.now() }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [wellness]);

  // 1-second tick for both active play & mandatory 15-minute rest countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setWellness((prev) => {
        const today = getTodayKey();
        if (prev.lastDateKey !== today) {
          return {
            ...prev,
            dailyUsedSeconds: 0,
            sessionSeconds: 0,
            reminderShownForCycle: false,
            lastDateKey: today,
            lastUpdatedTimestamp: Date.now(),
          };
        }

        // Countdown mandatory 15-minute rest
        if (prev.isResting) {
          const nextRest = Math.max(0, prev.restRemainingSeconds - 1);
          if (nextRest === 0) {
            gameAudio.playDiscoveryChord();
            return {
              ...prev,
              isResting: false,
              restRemainingSeconds: 0,
              sessionSeconds: 0,
              reminderShownForCycle: false,
              lastUpdatedTimestamp: Date.now(),
            };
          }
          return {
            ...prev,
            restRemainingSeconds: nextRest,
            lastUpdatedTimestamp: Date.now(),
          };
        }

        // Pause counting if in lobby or daily limit reached
        if (!isActiveGameplay || prev.dailyUsedSeconds >= prev.dailyLimitMinutes * 60) {
          return prev;
        }

        const nextSession = prev.sessionSeconds + 1;
        const nextDaily = prev.dailyUsedSeconds + 1;
        let reminderShown = prev.reminderShownForCycle;

        // 40-minute reminder trigger
        if (nextSession >= REMINDER_SECONDS && !reminderShown) {
          reminderShown = true;
          setShowReminderBanner(true);
          gameAudio.playWellnessBell();
        }

        // 45-minute automatic pause -> 15-minute mandatory rest
        if (nextSession >= PAUSE_SECONDS) {
          setShowReminderBanner(false);
          gameAudio.playWellnessBell();
          return {
            ...prev,
            sessionSeconds: nextSession,
            dailyUsedSeconds: nextDaily,
            reminderShownForCycle: true,
            isResting: true,
            restRemainingSeconds: REST_SECONDS,
            lastUpdatedTimestamp: Date.now(),
          };
        }

        return {
          ...prev,
          sessionSeconds: nextSession,
          dailyUsedSeconds: nextDaily,
          reminderShownForCycle: reminderShown,
          lastUpdatedTimestamp: Date.now(),
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActiveGameplay]);

  const setDailyLimitMinutes = useCallback((minutes: number) => {
    setWellness((prev) => ({
      ...prev,
      dailyLimitMinutes: minutes,
      lastUpdatedTimestamp: Date.now(),
    }));
  }, []);

  const takeBreakNow = useCallback(() => {
    setShowReminderBanner(false);
    gameAudio.playWellnessBell();
    setWellness((prev) => ({
      ...prev,
      isResting: true,
      restRemainingSeconds: REST_SECONDS,
      lastUpdatedTimestamp: Date.now(),
    }));
  }, []);

  const dismissReminder = useCallback(() => {
    setShowReminderBanner(false);
  }, []);

  // Preview helpers for verifying Healthy Gaming System immediately
  const preview40MinReminder = useCallback(() => {
    setShowReminderBanner(true);
    gameAudio.playWellnessBell();
    setWellness((prev) => ({
      ...prev,
      sessionSeconds: REMINDER_SECONDS,
      reminderShownForCycle: true,
    }));
  }, []);

  const preview45MinPause = useCallback(() => {
    setShowReminderBanner(false);
    gameAudio.playWellnessBell();
    setWellness((prev) => ({
      ...prev,
      sessionSeconds: PAUSE_SECONDS,
      isResting: true,
      restRemainingSeconds: REST_SECONDS,
    }));
  }, []);

  const completeRestForTest = useCallback(() => {
    setWellness((prev) => ({
      ...prev,
      isResting: false,
      restRemainingSeconds: 0,
      sessionSeconds: 0,
      reminderShownForCycle: false,
    }));
  }, []);

  return {
    wellness,
    dailyLimitReached,
    showReminderBanner,
    setDailyLimitMinutes,
    takeBreakNow,
    dismissReminder,
    preview40MinReminder,
    preview45MinPause,
    completeRestForTest,
  };
}
