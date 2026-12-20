import axios, { CancelTokenSource } from "axios";
import {
  CallsStatistics,
  MessagesSentStatisticsResponse,
} from "@/lib/utils/statisticsUtils";
import type { ScubacloudStatisticsResponse } from "@/lib/scubacloud/types";
import { Logger } from "@/logger";

let messagesCancelTokenSource: CancelTokenSource | null = null;
let callsCancelTokenSource: CancelTokenSource | null = null;
let scubacloudCancelTokenSource: CancelTokenSource | null = null;

export default function useStatistics() {
  const getMessagesSentStatistics = async (from: string, to: string) => {
    // Cancel the previous messages request if it exists
    if (messagesCancelTokenSource) {
      messagesCancelTokenSource.cancel(
        "Cancelled previous messages request for new data.",
      );
    }

    // Create a new cancellation token for the messages request
    messagesCancelTokenSource = axios.CancelToken.source();

    try {
      const stats = await axios.get<MessagesSentStatisticsResponse>(
        `/api/statistics/messages-sent?from=${from}&to=${to}`,
        {
          cancelToken: messagesCancelTokenSource.token,
          headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
        },
      );
      // Clear the messages cancel token after the request completes
      messagesCancelTokenSource = null;
      return stats.data;
    } catch (error) {
      // Handle only non-cancellation errors
      if (!axios.isCancel(error)) {
        Logger.error("Error fetching messages sent statistics", {
          data: { error },
        });
      }
      throw error;
    }
  };

  const getCallsStatistics = async (
    from: string,
    to: string,
  ): Promise<CallsStatistics> => {
    // Cancel the previous calls request if it exists
    if (callsCancelTokenSource) {
      callsCancelTokenSource.cancel(
        "Cancelled previous calls request for new data.",
      );
    }

    // Create a new cancellation token for the calls request
    callsCancelTokenSource = axios.CancelToken.source();

    try {
      const stats = await axios.get<CallsStatistics>(
        `/api/statistics/calls?from=${from}&to=${to}`,
        {
          cancelToken: callsCancelTokenSource.token,
          headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
        },
      );
      // Clear the calls cancel token after the request completes
      callsCancelTokenSource = null;
      return stats.data;
    } catch (error) {
      // Handle only non-cancellation errors
      if (!axios.isCancel(error)) {
        Logger.error("Error fetching call statistics", { data: { error } });
      }
      throw error;
    }
  };

  const getScubacloudStatistics = async (
    from: string,
    to: string,
  ): Promise<ScubacloudStatisticsResponse> => {
    if (scubacloudCancelTokenSource) {
      scubacloudCancelTokenSource.cancel(
        "Cancelled previous SCUBACLOUD request for new data.",
      );
    }
    scubacloudCancelTokenSource = axios.CancelToken.source();
    try {
      const stats = await axios.get<ScubacloudStatisticsResponse>(
        `/api/statistics/scubacloud?from=${from}&to=${to}&_ts=${Date.now()}`,
        {
          cancelToken: scubacloudCancelTokenSource.token,
          headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
        },
      );
      scubacloudCancelTokenSource = null;
      return stats.data;
    } catch (error) {
      if (!axios.isCancel(error)) {
        Logger.error("Error fetching SCUBACLOUD statistics", { data: { error } });
      }
      throw error;
    }
  };

  const markCallsHandled = async (ids: string[]) => {
    try {
      await axios.post("/api/statistics/calls/handled", { ids });
    } catch (error) {
      if (!axios.isCancel(error)) {
        Logger.error("Error marking calls handled", { data: { error } });
      }
      throw error;
    }
  };

  return {
    getMessagesSentStatistics,
    getCallsStatistics,
    getScubacloudStatistics,
    markCallsHandled,
  };
}
