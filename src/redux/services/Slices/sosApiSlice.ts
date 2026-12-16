// redux/services/Slices/sosApiSlice.ts
import { api } from "../apiSlice";

const sosApiConfig = api.enhanceEndpoints({
  addTagTypes: ["SOS"],
});

const sosApi = sosApiConfig.injectEndpoints({
  endpoints: (builder) => ({
    // ─────────────────────────────────────────────────────────────
    // GET /v1/admin/sos — list alerts (active first, then newest)
    // ─────────────────────────────────────────────────────────────
    getAllSOS: builder.query({
      query: ({ status, page = 1, limit = 20 }: any = {}) => {
        const params = { status, page, limit };
        console.log(
          "[getAllSOS] 🚀 GET /v1/admin/sos — params:",
          JSON.stringify(params, null, 2),
        );
        return {
          url: `/v1/admin/sos`,
          method: "GET",
          params,
        };
      },
      providesTags: ["SOS"],
      // Fires whenever the query resolves OR rejects
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[getAllSOS] 📤 Request args:",
          JSON.stringify(arg, null, 2),
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getAllSOS] ✅ Full response:",
            JSON.stringify(data, null, 2),
          );
          const list = data?.result?.data ?? data?.data ?? [];
          const meta = data?.result?.meta ?? data?.meta;
          console.log("[getAllSOS] 📦 List count:", list?.length ?? 0);
          console.log(
            "[getAllSOS] 📄 Pagination meta:",
            JSON.stringify(meta, null, 2),
          );
          if (list?.length) {
            console.log(
              "[getAllSOS] 🧾 First alert:",
              JSON.stringify(list[0], null, 2),
            );
            console.log(
              "[getAllSOS] 📊 Statuses in this page:",
              list.map((a: any) => a?.status),
            );
          }
        } catch (err: any) {
          console.error(
            "[getAllSOS] ❌ Failed:",
            err?.error?.status,
            JSON.stringify(err?.error?.data ?? err, null, 2),
          );
        }
      },
    }),

    // ─────────────────────────────────────────────────────────────
    // GET /v1/admin/sos/:id — single alert with map link + trip
    // ─────────────────────────────────────────────────────────────
    getSingleSOS: builder.query({
      query: (id: string) => {
        console.log("[getSingleSOS] 🚀 GET /v1/admin/sos/" + id);
        return {
          url: `/v1/admin/sos/${id}`,
          method: "GET",
        };
      },
      providesTags: (result, error, id) => [{ type: "SOS", id }],
      async onQueryStarted(id, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[getSingleSOS] ✅ Full response:",
            JSON.stringify(data, null, 2),
          );
          const payload = data?.result ?? data?.data ?? data;
          console.log(
            "[getSingleSOS] 🧾 Payload:",
            JSON.stringify(payload, null, 2),
          );
          console.log("[getSingleSOS] 📍 Coordinates:", {
            latitude: payload?.latitude,
            longitude: payload?.longitude,
          });
          console.log(
            "[getSingleSOS] 🕒 Created/raised at:",
            payload?.createdAt ?? payload?.raisedAt,
          );
        } catch (err: any) {
          console.error(
            "[getSingleSOS] ❌ Failed:",
            err?.error?.status,
            JSON.stringify(err?.error?.data ?? err, null, 2),
          );
        }
      },
    }),

    // ─────────────────────────────────────────────────────────────
    // PATCH /v1/admin/sos/:id/acknowledge — "We're on it"
    // ─────────────────────────────────────────────────────────────
    acknowledgeSOS: builder.mutation({
      query: (id: string) => {
        console.log("[acknowledgeSOS] 🚀 PATCH /v1/admin/sos/" + id + "/acknowledge");
        return {
          url: `/v1/admin/sos/${id}/acknowledge`,
          method: "PATCH",
        };
      },
      invalidatesTags: (result, error, id) => ["SOS", { type: "SOS", id }],
      async onQueryStarted(id, { queryFulfilled }) {
        console.log("[acknowledgeSOS] 📤 Request id:", id);
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[acknowledgeSOS] ✅ Full response:",
            JSON.stringify(data, null, 2),
          );
          console.log(
            "[acknowledgeSOS] 📌 New status:",
            data?.result?.status ?? data?.data?.status ?? data?.status,
          );
        } catch (err: any) {
          console.error(
            "[acknowledgeSOS] ❌ Failed:",
            err?.error?.status,
            JSON.stringify(err?.error?.data ?? err, null, 2),
          );
        }
      },
    }),

    // ─────────────────────────────────────────────────────────────
    // PATCH /v1/admin/sos/:id/resolve — close it with optional note
    // ─────────────────────────────────────────────────────────────
    resolveSOS: builder.mutation({
      query: ({ id, note }: { id: string; note?: string }) => {
        const body = note ? { note } : {};
        console.log(
          "[resolveSOS] 🚀 PATCH /v1/admin/sos/" + id + "/resolve",
        );
        console.log(
          "[resolveSOS] 📤 Body:",
          JSON.stringify(body, null, 2),
        );
        return {
          url: `/v1/admin/sos/${id}/resolve`,
          method: "PATCH",
          body,
        };
      },
      invalidatesTags: (result, error, { id }) => ["SOS", { type: "SOS", id }],
      async onQueryStarted(arg, { queryFulfilled }) {
        console.log(
          "[resolveSOS] 📤 Request args:",
          JSON.stringify(arg, null, 2),
        );
        try {
          const { data } = await queryFulfilled;
          console.log(
            "[resolveSOS] ✅ Full response:",
            JSON.stringify(data, null, 2),
          );
          console.log(
            "[resolveSOS] 📌 New status:",
            data?.result?.status ?? data?.data?.status ?? data?.status,
          );
        } catch (err: any) {
          console.error(
            "[resolveSOS] ❌ Failed:",
            err?.error?.status,
            JSON.stringify(err?.error?.data ?? err, null, 2),
          );
        }
      },
    }),
  }),
});

export const {
  useGetAllSOSQuery,
  useGetSingleSOSQuery,
  useAcknowledgeSOSMutation,
  useResolveSOSMutation,
} = sosApi;