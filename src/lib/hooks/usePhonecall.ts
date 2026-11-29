"use client";

import axios from "axios";
import { useRef } from "react";
import { useAppDispatch, useAppSelector } from "./redux";
import {
  selectOngoingCall,
  setIsInit,
  setLoading,
  setOngoingCall,
} from "../features/ongoingCall/ongoingCallSlice";
import {
  LiveCall,
  ServerLiveCall,
  mergeLiveCall,
  sameLiveCall,
} from "@/lib/utils/liveCall";
import { Logger } from "../../logger";

let inflight: Promise<ServerLiveCall | null> | null = null;

async function fetchServerCall(): Promise<ServerLiveCall | null> {
  if (!inflight) {
    inflight = axios
      .get<{ ongoingCall: ServerLiveCall | null }>("/api/ongoing-call/latest", {
        headers: { "Cache-Control": "no-store" },
        params: { t: Date.now() },
      })
      .then(response => response.data?.ongoingCall ?? null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export default function usePhonecall() {
  const dispatch = useAppDispatch();
  const { ongoingCall, loading } = useAppSelector(selectOngoingCall);
  const callRef = useRef<LiveCall | undefined>(ongoingCall);
  callRef.current = ongoingCall;

  function apply(next: LiveCall | undefined) {
    if (!sameLiveCall(callRef.current, next)) {
      callRef.current = next;
      dispatch(setOngoingCall(next));
    }
  }

  /**
   * Fetch the current call from the server and update the banner.
   * Returns the active call, or the recently ended one (for follow-ups).
   */
  async function getLatestOngoingCall(): Promise<LiveCall | undefined> {
    try {
      const server = await fetchServerCall();
      const next = mergeLiveCall(callRef.current, server);
      apply(next);
      return next;
    } catch (error) {
      Logger.error("Error getting latest ongoing call", { data: { error } });
      return callRef.current;
    } finally {
      dispatch(setIsInit(true));
    }
  }

  async function clearLatestOngoingCall() {
    if (loading) return;
    const current = callRef.current;
    try {
      dispatch(setLoading(true));
      if (current && !current.ended) {
        await axios.delete("/api/ongoing-call");
      }
      callRef.current = undefined;
      dispatch(setOngoingCall(undefined));
    } catch (error) {
      Logger.error("Error clearing latest ongoing call", { data: { error } });
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  }

  async function sendWhatsapp(phoneNumber: string, body: string) {
    try {
      let formattedNumber = phoneNumber.replace(/\D/g, "");
      if (formattedNumber.startsWith("0")) {
        formattedNumber = `+972${formattedNumber.slice(1)}`;
      }
      const encodedMessage = encodeURIComponent(body);
      const url = `whatsapp://send?phone=${formattedNumber}&text=${encodedMessage}`;
      window.open(url, "_blank");
    } catch (error) {
      console.error("Error sending whatsapp", error);
      throw error;
    }
  }

  function updateOngoingCall(call: LiveCall | undefined) {
    apply(call);
  }

  return {
    loading,
    ongoingCall,
    getLatestOngoingCall,
    updateOngoingCall,
    sendWhatsapp,
    clearLatestOngoingCall,
  };
}
