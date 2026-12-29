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
        return {
          url: `/v1/admin/sos`,
          method: "GET",
          params,
        };
      },
      providesTags: ["SOS"],
    }),

    // ─────────────────────────────────────────────────────────────
    // GET /v1/admin/sos/:id — single alert with map link + trip
    // ─────────────────────────────────────────────────────────────
    getSingleSOS: builder.query({
      query: (id: string) => {
        return {
          url: `/v1/admin/sos/${id}`,
          method: "GET",
        };
      },
      providesTags: (result, error, id) => [{ type: "SOS", id }],
    }),

    // ─────────────────────────────────────────────────────────────
    // PATCH /v1/admin/sos/:id/acknowledge — "We're on it"
    // ─────────────────────────────────────────────────────────────
    acknowledgeSOS: builder.mutation({
      query: (id: string) => {
        return {
          url: `/v1/admin/sos/${id}/acknowledge`,
          method: "PATCH",
        };
      },
      invalidatesTags: (result, error, id) => ["SOS", { type: "SOS", id }],
    }),

    // ─────────────────────────────────────────────────────────────
    // PATCH /v1/admin/sos/:id/resolve — close it with optional note
    // ─────────────────────────────────────────────────────────────
    resolveSOS: builder.mutation({
      query: ({ id, note }: { id: string; note?: string }) => {
        const body = note ? { note } : {};
        return {
          url: `/v1/admin/sos/${id}/resolve`,
          method: "PATCH",
          body,
        };
      },
      invalidatesTags: (result, error, { id }) => ["SOS", { type: "SOS", id }],
    }),
  }),
});

export const {
  useGetAllSOSQuery,
  useGetSingleSOSQuery,
  useAcknowledgeSOSMutation,
  useResolveSOSMutation,
} = sosApi;